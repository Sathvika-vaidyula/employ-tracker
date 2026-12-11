
const express = require("express");
const bcrypt = require("bcrypt");
const { db } = require("../database/db");

const router = express.Router();

// Employee registration
router.post("/register", async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    if (!name?.trim() || !email?.trim() || !phone || !password) {
      return res.status(400).json({
        message: "All fields are required."
      });
    }

    if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
      return res.status(400).json({
        message: "Invalid phone number."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check whether email already exists
    const existingEmployee = await db.execute({
      sql: "SELECT id FROM employees WHERE email = ?",
      args: [normalizedEmail]
    });

    if (existingEmployee.rows.length > 0) {
      return res.status(409).json({
        message: "Email is already registered."
      });
    }

    // Check whether phone is already registered
    const existingPhone = await db.execute({
      sql: "SELECT id FROM user_accounts WHERE phone = ?",
      args: [phone]
    });

    if (existingPhone.rows.length > 0) {
      return res.status(409).json({
        message: "Phone number is already registered."
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create employee record and account together
    const result = await db.batch([
      {
        sql: `
          INSERT INTO employees (name, email, role)
          VALUES (?, ?, ?)
        `,
        args: [name.trim(), normalizedEmail, "Employee"]
      },
      {
        sql: `
          INSERT INTO user_accounts
            (employee_id, phone, password_hash, account_role)
          VALUES (
            (SELECT id FROM employees WHERE email = ?),
            ?, ?, 'EMPLOYEE'
          )
        `,
        args: [normalizedEmail, phone, passwordHash]
      }
    ], "write");

    return res.status(201).json({
      message: "Employee account created successfully.",
      role: "EMPLOYEE"
    });

  } catch (error) {
    console.error("Registration error:", error.message);

    return res.status(500).json({
      message: "Unable to create account."
    });
  }
});

module.exports = router;
