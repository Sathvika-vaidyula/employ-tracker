
require("dotenv").config();

const { createClient } = require("@libsql/client");

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN
});

async function initializeDatabase() {
  await db.execute("PRAGMA foreign_keys = ON");

  await db.execute(`
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL DEFAULT 'Employee',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      employee_id INTEGER NOT NULL,
      due_date TEXT NOT NULL,
      priority TEXT NOT NULL
        CHECK(priority IN ('Low', 'Medium', 'High')),
      status TEXT NOT NULL DEFAULT 'To Do'
        CHECK(status IN ('To Do', 'In Progress', 'Review', 'Completed')),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (employee_id)
        REFERENCES employees(id)
        ON DELETE RESTRICT
    )
  `);

  const employees = [
    ["Rahul Sharma", "rahul@example.com", "Frontend Developer"],
    ["Priya Reddy", "priya@example.com", "Backend Developer"],
    ["Arjun Kumar", "arjun@example.com", "QA Engineer"],
    ["Sneha Rao", "sneha@example.com", "DevOps Engineer"]
  ];

  for (const employee of employees) {
    await db.execute({
      sql: `
        INSERT OR IGNORE INTO employees (name, email, role)
        VALUES (?, ?, ?)
      `,
      args: employee
    });
  }

  console.log("Turso database initialized successfully!");
}

module.exports = {
  db,
  initializeDatabase
};
