require("dotenv").config();

const Database = require("better-sqlite3");
const path = require("path");
const { createClient } = require("@libsql/client");

const localDB = new Database(
  path.join(__dirname, "database", "tracker.db"),
  { readonly: true }
);

const cloudDB = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN
});

async function migrateData() {
  try {
    const employees = localDB
      .prepare("SELECT * FROM employees ORDER BY id")
      .all();

    const tasks = localDB
      .prepare("SELECT * FROM tasks ORDER BY id")
      .all();

    console.log(`Local employees: ${employees.length}`);
    console.log(`Local tasks: ${tasks.length}`);

    const cloudEmployees = await cloudDB.execute(
      "SELECT COUNT(*) AS count FROM employees"
    );

    const cloudTasks = await cloudDB.execute(
      "SELECT COUNT(*) AS count FROM tasks"
    );

    console.log("Cloud employees:", cloudEmployees.rows[0].count);
    console.log("Cloud tasks:", cloudTasks.rows[0].count);

    if (
      Number(cloudEmployees.rows[0].count) !== 4 ||
      Number(cloudTasks.rows[0].count) !== 0
    ) {
      throw new Error(
        "Cloud database counts changed. Migration stopped to prevent duplicates."
      );
    }

    // Remove the four sample employees before importing original data.
    await cloudDB.execute("DELETE FROM tasks");
    await cloudDB.execute("DELETE FROM employees");

    for (const employee of employees) {
      await cloudDB.execute({
        sql: `INSERT INTO employees
          (id, name, email, role, created_at)
          VALUES (?, ?, ?, ?, ?)`,
        args: [
          employee.id,
          employee.name,
          employee.email,
          employee.role,
          employee.created_at
        ]
      });
    }

    for (const task of tasks) {
      await cloudDB.execute({
        sql: `INSERT INTO tasks
          (id, title, description, employee_id, due_date,
           priority, status, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          task.id,
          task.title,
          task.description,
          task.employee_id,
          task.due_date,
          task.priority,
          task.status,
          task.created_at,
          task.updated_at
        ]
      });
    }

    console.log("Migration completed successfully!");
  } catch (error) {
    console.error("Migration failed:", error);
  } finally {
    localDB.close();
    await cloudDB.close();
  }
}

migrateData();