
const express = require("express");
const twilio = require("twilio");
const crypto = require("crypto");
const { db } = require("../database/db");
const { createToken } = require("../middleware/authMiddleware");

const router = express.Router();

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID;

async function ensureVerificationTable() {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS phone_verifications (
      phone TEXT PRIMARY KEY,
      token_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

// SEND OTP
router.post("/send", async (req, res) => {
  try {
    const {
      phone,
      purpose = "registration",
      email,
      role
    } = req.body;

    if (!phone || !/^\+[1-9]\d{7,14}$/.test(phone)) {
      return res.status(400).json({
        message: "Enter a valid phone number with country code."
      });
    }

    if (!["registration", "login", "password_reset"].includes(purpose)) {
      return res.status(400).json({
        message: "Invalid OTP purpose."
      });
    }

    if (purpose === "login") {
      if (!email?.trim() || !["EMPLOYEE", "MANAGER"].includes(role)) {
        return res.status(400).json({
          message: "Email and account type are required."
        });
      }

      const account = await db.execute({
        sql: `
          SELECT ua.id
          FROM user_accounts ua
          JOIN employees e ON e.id = ua.employee_id
          WHERE e.email = ?
            AND ua.phone = ?
            AND ua.account_role = ?
        `,
        args: [email.trim().toLowerCase(), phone, role]
      });

      if (account.rows.length === 0) {
        return res.status(404).json({
          message: "Account not found for these login details."
        });
      }
    }

    if (purpose === "password_reset") {
      const account = await db.execute({
        sql: "SELECT id FROM user_accounts WHERE phone = ?",
        args: [phone]
      });

      if (account.rows.length === 0) {
        return res.status(404).json({
          message: "No account found for this mobile number."
        });
      }
    }

    const verification = await client.verify.v2
      .services(serviceSid)
      .verifications.create({
        to: phone,
        channel: "sms"
      });

    return res.status(200).json({
      message: "OTP sent successfully.",
      status: verification.status
    });
  } catch (error) {
    console.error("OTP send error:", error);

    return res.status(500).json({
      message: "Unable to send OTP. Please try again."
    });
  }
});

// VERIFY OTP
router.post("/verify", async (req, res) => {
  try {
    const {
      phone,
      code,
      purpose = "registration",
      email,
      role
    } = req.body;

    if (
      !phone ||
      !/^\+[1-9]\d{7,14}$/.test(phone) ||
      !/^\d{4,10}$/.test(code || "")
    ) {
      return res.status(400).json({
        message: "Enter a valid phone number and OTP."
      });
    }

    if (!["registration", "login", "password_reset"].includes(purpose)) {
      return res.status(400).json({
        message: "Invalid OTP purpose."
      });
    }

    if (
      purpose === "login" &&
      (!email?.trim() || !["EMPLOYEE", "MANAGER"].includes(role))
    ) {
      return res.status(400).json({
        message: "Email and account type are required."
      });
    }

    const verification = await client.verify.v2
      .services(serviceSid)
      .verificationChecks.create({
        to: phone,
        code
      });

    if (verification.status !== "approved") {
      return res.status(400).json({
        message: "Invalid or expired OTP."
      });
    }

    // LOGIN OTP VERIFICATION
    if (purpose === "login") {
      const result = await db.execute({
        sql: `
          SELECT
            ua.id,
            ua.employee_id,
            ua.account_role,
            e.name,
            e.email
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

      const user = result.rows[0];

      if (!user) {
        return res.status(404).json({
          message: "Account not found."
        });
      }

      const token = createToken(user);

      return res.status(200).json({
        message: "OTP login successful.",
        token,
        user: {
          id: user.id,
          employeeId: user.employee_id,
          name: user.name,
          email: user.email,
          role: user.account_role
        }
      });
    }

    // REGISTRATION AND PASSWORD RESET OTP
    await ensureVerificationTable();

    const verificationToken = crypto
      .randomBytes(32)
      .toString("hex");

    const tokenHash = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    const expiresAt = new Date(
      Date.now() + 10 * 60 * 1000
    ).toISOString();

    await db.execute({
      sql: `
        INSERT INTO phone_verifications (
          phone,
          token_hash,
          expires_at
        )
        VALUES (?, ?, ?)
        ON CONFLICT(phone) DO UPDATE SET
          token_hash = excluded.token_hash,
          expires_at = excluded.expires_at,
          created_at = CURRENT_TIMESTAMP
      `,
      args: [phone, tokenHash, expiresAt]
    });

    return res.status(200).json({
      message: purpose === "password_reset"
        ? "Phone verified. You can reset your password."
        : "Mobile number verified successfully.",
      verificationToken
    });

  } catch (error) {
    console.error("OTP verification error:", error);

    return res.status(400).json({
      message: "OTP verification failed. Please try again."
    });
  }
});

module.exports = router;
