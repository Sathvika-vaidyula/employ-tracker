
require("dotenv").config();

const { createClient } = require("@libsql/client");

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN
});

async function initializeDatabase() {
  await db.execute("PRAGMA foreign_keys = ON");

  // Employees table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL DEFAULT 'Employee',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tasks table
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

  // User accounts table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS user_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      account_role TEXT NOT NULL DEFAULT 'EMPLOYEE'
        CHECK(account_role IN ('EMPLOYEE', 'MANAGER', 'ADMIN')),
      phone_verified_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (employee_id)
        REFERENCES employees(id)
        ON DELETE RESTRICT
    )
  `);

  // Migrate existing database if phone has a UNIQUE constraint.
  const indexes = await db.execute(
    "PRAGMA index_list('user_accounts')"
  );

  let phoneIsUnique = false;

  for (const index of indexes.rows) {
    if (Number(index.unique) !== 1) continue;

    const columns = await db.execute(
      `PRAGMA index_info('${index.name}')`
    );

    if (
      columns.rows.length === 1 &&
      columns.rows[0].name === "phone"
    ) {
      phoneIsUnique = true;
      break;
    }
  }

  if (phoneIsUnique) {
    console.log("Migrating user_accounts phone constraint...");

    await db.execute(`
      CREATE TABLE user_accounts_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        employee_id INTEGER NOT NULL UNIQUE,
        phone TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        account_role TEXT NOT NULL DEFAULT 'EMPLOYEE'
          CHECK(account_role IN ('EMPLOYEE', 'MANAGER', 'ADMIN')),
        phone_verified_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (employee_id)
          REFERENCES employees(id)
          ON DELETE RESTRICT
      )
    `);

    await db.execute(`
      INSERT INTO user_accounts_new (
        id, employee_id, phone, password_hash,
        account_role, phone_verified_at, created_at
      )
      SELECT
        id, employee_id, phone, password_hash,
        account_role, phone_verified_at, created_at
      FROM user_accounts
    `);

    await db.execute("DROP TABLE user_accounts");

    await db.execute(
      "ALTER TABLE user_accounts_new RENAME TO user_accounts"
    );

    console.log("Phone uniqueness constraint removed.");
  }

  // Face enrollment table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS face_enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_account_id INTEGER NOT NULL UNIQUE,
      encrypted_embedding TEXT NOT NULL,
      encryption_iv TEXT NOT NULL,
      encryption_tag TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_account_id)
        REFERENCES user_accounts(id)
        ON DELETE CASCADE
    )
  `);

  // Sample employees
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
