
const Database = require("better-sqlite3");
const path = require("path");

// Create or connect to SQLite database
const db = new Database(
  path.join(__dirname, "tracker.db")
);

// Enable foreign key constraints
db.pragma("foreign_keys = ON");

// Create database tables
db.exec(`

  CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL DEFAULT 'Employee',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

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
  );

`);

console.log("SQLite database and tables created successfully!");

// Insert initial employee records
const insertEmployee = db.prepare(`
  INSERT OR IGNORE INTO employees (name, email, role)
  VALUES (?, ?, ?)
`);

const employees = [
  ["Rahul Sharma", "rahul@example.com", "Frontend Developer"],
  ["Priya Reddy", "priya@example.com", "Backend Developer"],
  ["Arjun Kumar", "arjun@example.com", "QA Engineer"],
  ["Sneha Rao", "sneha@example.com", "DevOps Engineer"]
];

// Insert employees into database
for (const employee of employees) {
  insertEmployee.run(...employee);
}

console.log("Initial employees inserted successfully!");


module.exports = db;
