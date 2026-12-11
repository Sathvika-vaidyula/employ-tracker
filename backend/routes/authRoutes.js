
const express = require("express");
const bcrypt = require("bcrypt");
const crypto = require("crypto");

const { db } = require("../database/db");
const {
  encryptEmbedding,
  decryptEmbedding
} = require("../utils/faceEncryption");
const { createToken } = require("../middleware/authMiddleware");

const router = express.Router();

const validPhone = (phone) =>
  /^\+[1-9]\d{7,14}$/.test(phone || "");

const validEmbedding = (embedding) =>
  Array.isArray(embedding) &&
  embedding.length > 0 &&
  embedding.length <= 2048 &&
  embedding.every(
    (value) => typeof value === "number" && Number.isFinite(value)
  );

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

function tokensMatch(receivedToken, storedHash) {
  if (!receivedToken || !storedHash) return false;

  const receivedHash = Buffer.from(hashToken(receivedToken), "hex");
  const savedHash = Buffer.from(storedHash, "hex");

  return (
    receivedHash.length === savedHash.length &&
    crypto.timingSafeEqual(receivedHash, savedHash)
  );
}

// VERIFY REGISTRATION OTP TOKEN
async function consumeVerification(tx, phone, verificationToken) {
  const result = await tx.execute({
    sql: `
      SELECT token_hash, expires_at
      FROM phone_verifications
      WHERE phone = ?
    `,
    args: [phone]
  });

  const verification = result.rows[0];

  if (!verification) {
    throw new Error("Please verify your mobile number again.");
  }

  if (new Date(verification.expires_at).getTime() < Date.now()) {
    throw new Error("Your verification has expired. Please verify again.");
  }

  if (!tokensMatch(verificationToken, verification.token_hash)) {
    throw new Error("Invalid verification. Please verify your mobile number again.");
  }

  await tx.execute({
    sql: "DELETE FROM phone_verifications WHERE phone = ?",
    args: [phone]
  });
}

// CREATE EMPLOYEE OR MANAGER ACCOUNT
async function createAccount({
  name,
  email,
  phone,
  password,
  verificationToken,
  faceEmbedding,
  accountRole
}) {
  if (!name?.trim() || !email?.trim() || !phone || !password) {
    throw new Error("All fields are required.");
  }

  if (!validPhone(phone)) {
    throw new Error("Invalid phone number.");
  }

  if (password.length < 8) {
    throw new Error("Password must contain at least 8 characters.");
  }

  if (!verificationToken) {
    throw new Error("Please verify your mobile number first.");
  }

  if (!validEmbedding(faceEmbedding)) {
    throw new Error("Please complete face enrollment before registration.");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedName = name.trim();
  const passwordHash = await bcrypt.hash(password, 12);

  // Encrypt face embedding before storing it.
  const encryptedFace = encryptEmbedding(faceEmbedding);

  const tx = await db.transaction("write");

  try {
    await consumeVerification(tx, phone, verificationToken);

    const employeeResult = await tx.execute({
      sql: "SELECT id FROM employees WHERE email = ?",
      args: [normalizedEmail]
    });

    let employeeId;

    if (employeeResult.rows.length > 0) {
      employeeId = employeeResult.rows[0].id;

      const existingAccount = await tx.execute({
        sql: "SELECT id FROM user_accounts WHERE employee_id = ?",
        args: [employeeId]
      });

      if (existingAccount.rows.length > 0) {
        throw new Error("This email already has a login account.");
      }
    } else {
      const insertEmployee = await tx.execute({
        sql: `
          INSERT INTO employees (name, email, role)
          VALUES (?, ?, ?)
          RETURNING id
        `,
        args: [
          normalizedName,
          normalizedEmail,
          accountRole === "MANAGER" ? "Manager" : "Employee"
        ]
      });

      employeeId = insertEmployee.rows[0].id;
    }

    const accountResult = await tx.execute({
      sql: `
        INSERT INTO user_accounts (
          employee_id,
          phone,
          password_hash,
          account_role,
          phone_verified_at
        )
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
        RETURNING id
      `,
      args: [employeeId, phone, passwordHash, accountRole]
    });

    const accountId = accountResult.rows[0].id;

    await tx.execute({
      sql: `
        INSERT INTO face_enrollments (
          user_account_id,
          encrypted_embedding,
          encryption_iv,
          encryption_tag
        )
        VALUES (?, ?, ?, ?)
      `,
      args: [
        accountId,
        encryptedFace.encrypted_embedding,
        encryptedFace.encryption_iv,
        encryptedFace.encryption_tag
      ]
    });

    await tx.commit();

    return true;
  } catch (error) {
    await tx.rollback();
    throw error;
  } finally {
    tx.close();
  }
}

// EMPLOYEE REGISTRATION
router.post("/register", async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      verificationToken,
      faceEmbedding
    } = req.body;

    await createAccount({
      name,
      email,
      phone,
      password,
      verificationToken,
      faceEmbedding,
      accountRole: "EMPLOYEE"
    });

    return res.status(201).json({
      message: "Employee account created successfully.",
      role: "EMPLOYEE"
    });
  } catch (error) {
    console.error("Employee registration error:", error);

    return res.status(400).json({
      message: error.message || "Unable to create employee account."
    });
  }
});

// MANAGER REGISTRATION
router.post("/register/manager", async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      verificationToken,
      inviteCode,
      faceEmbedding
    } = req.body;

    const expectedCode = process.env.MANAGER_INVITE_CODE;

    if (!expectedCode || !inviteCode || inviteCode !== expectedCode) {
      return res.status(403).json({
        message: "Invalid manager invitation code."
      });
    }

    await createAccount({
      name,
      email,
      phone,
      password,
      verificationToken,
      faceEmbedding,
      accountRole: "MANAGER"
    });

    return res.status(201).json({
      message: "Manager account created successfully.",
      role: "MANAGER"
    });
  } catch (error) {
    console.error("Manager registration error:", error);

    return res.status(400).json({
      message: error.message || "Unable to create manager account."
    });
  }
});

// LOGIN - PASSWORD + FACE OR OTP
router.post("/login", async (req, res) => {
  try {
    const {
      email,
      password,
      role,
      verificationMethod,
      faceEmbedding
    } = req.body;

    if (!email?.trim() || !password || !role) {
      return res.status(400).json({
        message: "Email, password and account type are required."
      });
    }

    if (!["EMPLOYEE", "MANAGER"].includes(role)) {
      return res.status(400).json({
        message: "Invalid account type."
      });
    }

    if (!["FACE", "OTP"].includes(verificationMethod)) {
      return res.status(400).json({
        message: "Choose Face or OTP verification."
      });
    }

    if (
      verificationMethod === "FACE" &&
      !validEmbedding(faceEmbedding)
    ) {
      return res.status(400).json({
        message: "Please complete face verification."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Find account
    const result = await db.execute({
      sql: `
        SELECT
          ua.id,
          ua.employee_id,
          ua.phone,
          ua.password_hash,
          ua.account_role,
          e.name,
          e.email
        FROM user_accounts ua
        JOIN employees e ON e.id = ua.employee_id
        WHERE e.email = ?
          AND ua.account_role = ?
      `,
      args: [normalizedEmail, role]
    });

    const account = result.rows[0];

    if (!account) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    // Verify password
    const passwordMatches = await bcrypt.compare(
      password,
      account.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    // OTP method: return registered phone.
    // OTP verification and JWT creation happen in otpRoutes.js.
    if (verificationMethod === "OTP") {
      return res.status(200).json({
        message: "Password verified. OTP required.",
        phone: account.phone
      });
    }

    // FACE method: retrieve stored enrollment.
    const faceResult = await db.execute({
      sql: `
        SELECT encrypted_embedding, encryption_iv, encryption_tag
        FROM face_enrollments
        WHERE user_account_id = ?
      `,
      args: [account.id]
    });

    if (faceResult.rows.length === 0) {
      return res.status(401).json({
        message: "Face enrollment not found. Please enroll your face."
      });
    }

    const savedEmbedding = decryptEmbedding(faceResult.rows[0]);

    if (
      savedEmbedding.length !== faceEmbedding.length
    ) {
      return res.status(400).json({
        message: "Face data format mismatch. Please enroll again."
      });
    }

    // Cosine similarity
    const dotProduct = faceEmbedding.reduce(
      (sum, value, index) =>
        sum + value * savedEmbedding[index],
      0
    );

    const norm1 = Math.sqrt(
      faceEmbedding.reduce(
        (sum, value) => sum + value * value,
        0
      )
    );

    const norm2 = Math.sqrt(
      savedEmbedding.reduce(
        (sum, value) => sum + value * value,
        0
      )
    );

    const similarity = dotProduct / (norm1 * norm2);

    // Provisional threshold. Requires proper calibration.
    if (!Number.isFinite(similarity) || similarity < 0.363) {
      return res.status(401).json({
        message: "Face verification failed. Please try again."
      });
    }

    // Face verified: create JWT directly.
    const user = {
      id: account.id,
      employee_id: account.employee_id,
      account_role: account.account_role,
      name: account.name,
      email: account.email
    };

    const token = createToken(user);

    return res.status(200).json({
      message: "Face login successful.",
      token,
      user: {
        id: user.id,
        employeeId: user.employee_id,
        name: user.name,
        email: user.email,
        role: user.account_role
      }
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Unable to log in. Please try again."
    });
  }
});

// FORGOT PASSWORD - RESET SPECIFIC ACCOUNT
router.post("/forgot-password/reset", async (req, res) => {
  const {
    phone,
    email,
    role,
    newPassword,
    verificationToken
  } = req.body;

  if (
    !validPhone(phone) ||
    !email?.trim() ||
    !["EMPLOYEE", "MANAGER"].includes(role) ||
    !newPassword ||
    !verificationToken
  ) {
    return res.status(400).json({
      message: "All fields are required."
    });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({
      message: "Password must contain at least 8 characters."
    });
  }

  const tx = await db.transaction("write");

  try {
    await consumeVerification(tx, phone, verificationToken);

    const account = await tx.execute({
      sql: `
        SELECT ua.id
        FROM user_accounts ua
        JOIN employees e ON e.id = ua.employee_id
        WHERE ua.phone = ?
          AND e.email = ?
          AND ua.account_role = ?
      `,
      args: [
        phone,
        email.trim().toLowerCase(),
        role
      ]
    });

    if (account.rows.length === 0) {
      throw new Error("No matching account found.");
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    await tx.execute({
      sql: `
        UPDATE user_accounts
        SET password_hash = ?
        WHERE id = ?
      `,
      args: [passwordHash, account.rows[0].id]
    });

    await tx.commit();

    return res.status(200).json({
      message: "Password reset successfully."
    });

  } catch (error) {
    await tx.rollback();

    console.error("Password reset error:", error);

    return res.status(400).json({
      message: error.message || "Password reset failed."
    });
  } finally {
    tx.close();
  }
});

module.exports = router;
