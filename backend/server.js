
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { db, initializeDatabase } = require("./database/db");

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = [
  "http://localhost:5173",
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

function getErrorMessage(error) {
  return String(error.message || "").toLowerCase();
}

function isUniqueError(error) {
  const message = getErrorMessage(error);
  return message.includes("unique constraint") ||
    message.includes("already exists");
}

function isForeignKeyError(error) {
  return getErrorMessage(error).includes("foreign key constraint");
}

function validId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function getEmployee(id) {
  const result = await db.execute({
    sql: "SELECT * FROM employees WHERE id = ?",
    args: [id]
  });
  return result.rows[0] || null;
}

async function getTask(id) {
  const result = await db.execute({
    sql: `SELECT tasks.*, employees.name AS employee
          FROM tasks
          JOIN employees ON tasks.employee_id = employees.id
          WHERE tasks.id = ?`,
    args: [id]
  });
  return result.rows[0] || null;
}

// Home
app.get("/", (req, res) => {
  res.send("Employee Task Tracker Backend is running!");
});

// EMPLOYEE ROUTES

app.get("/api/employees", async (req, res) => {
  try {
    const result = await db.execute("SELECT * FROM employees ORDER BY id");
    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Error fetching employees:", error);
    res.status(500).json({ message: "Failed to retrieve employees" });
  }
});

app.post("/api/employees", async (req, res) => {
  try {
    const { name, email, role } = req.body;

    if (!name?.trim() || !email?.trim()) {
      return res.status(400).json({
        message: "Name and email are required"
      });
    }

    const result = await db.execute({
      sql: `INSERT INTO employees (name, email, role)
            VALUES (?, ?, ?)`,
      args: [name.trim(), email.trim(), role?.trim() || "Employee"]
    });

    const employee = await getEmployee(Number(result.lastInsertRowid));

    res.status(201).json({
      message: "Employee created successfully",
      employee
    });
  } catch (error) {
    if (isUniqueError(error)) {
      return res.status(409).json({
        message: "Employee email already exists"
      });
    }
    console.error("Error creating employee:", error);
    res.status(500).json({ message: "Failed to create employee" });
  }
});

app.get("/api/employees/:id", async (req, res) => {
  try {
    const id = validId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "Invalid employee ID" });
    }

    const employee = await getEmployee(id);
    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    res.status(200).json(employee);
  } catch (error) {
    console.error("Error fetching employee:", error);
    res.status(500).json({ message: "Failed to retrieve employee" });
  }
});

app.put("/api/employees/:id", async (req, res) => {
  try {
    const id = validId(req.params.id);
    const { name, email, role } = req.body;

    if (!id) {
      return res.status(400).json({ message: "Invalid employee ID" });
    }
    if (!name?.trim() || !email?.trim()) {
      return res.status(400).json({
        message: "Name and email are required"
      });
    }

    if (!(await getEmployee(id))) {
      return res.status(404).json({ message: "Employee not found" });
    }

    await db.execute({
      sql: `UPDATE employees SET name = ?, email = ?, role = ?
            WHERE id = ?`,
      args: [name.trim(), email.trim(), role?.trim() || "Employee", id]
    });

    res.status(200).json({
      message: "Employee updated successfully",
      employee: await getEmployee(id)
    });
  } catch (error) {
    if (isUniqueError(error)) {
      return res.status(409).json({
        message: "Employee email already exists"
      });
    }
    console.error("Error updating employee:", error);
    res.status(500).json({ message: "Failed to update employee" });
  }
});

app.delete("/api/employees/:id", async (req, res) => {
  try {
    const id = validId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "Invalid employee ID" });
    }

    const employee = await getEmployee(id);
    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    await db.execute({
      sql: "DELETE FROM employees WHERE id = ?",
      args: [id]
    });

    res.status(200).json({
      message: "Employee deleted successfully",
      employee
    });
  } catch (error) {
    if (isForeignKeyError(error)) {
      return res.status(409).json({
        message: "Cannot delete employee because tasks are assigned to them"
      });
    }
    console.error("Error deleting employee:", error);
    res.status(500).json({ message: "Failed to delete employee" });
  }
});

// TASK ROUTES

app.post("/api/tasks", async (req, res) => {
  try {
    const {
      title, description, employee_id, due_date, priority, status
    } = req.body;

    if (
      !title?.trim() ||
      !description?.trim() ||
      !employee_id ||
      !due_date
    ) {
      return res.status(400).json({
        message: "Title, description, employee and due date are required"
      });
    }

    const employeeId = validId(employee_id);
    if (!employeeId) {
      return res.status(400).json({ message: "Invalid employee ID" });
    }

    const validPriorities = ["Low", "Medium", "High"];
    const validStatuses = ["To Do", "In Progress", "Review", "Completed"];

    if (priority && !validPriorities.includes(priority)) {
      return res.status(400).json({ message: "Invalid priority" });
    }
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid task status" });
    }

    if (!(await getEmployee(employeeId))) {
      return res.status(404).json({
        message: "Assigned employee not found"
      });
    }

    const result = await db.execute({
      sql: `INSERT INTO tasks
            (title, description, employee_id, due_date, priority, status)
            VALUES (?, ?, ?, ?, ?, ?)`,
      args: [
        title.trim(),
        description.trim(),
        employeeId,
        due_date,
        priority || "Medium",
        status || "To Do"
      ]
    });

    res.status(201).json({
      message: "Task created successfully",
      task: await getTask(Number(result.lastInsertRowid))
    });
  } catch (error) {
    console.error("Error creating task:", error);
    res.status(500).json({ message: "Failed to create task" });
  }
});

app.get("/api/tasks", async (req, res) => {
  try {
    const result = await db.execute(`
      SELECT tasks.*, employees.name AS employee
      FROM tasks
      JOIN employees ON tasks.employee_id = employees.id
      ORDER BY tasks.id DESC
    `);

    res.status(200).json({
      message: "Tasks fetched successfully",
      tasks: result.rows
    });
  } catch (error) {
    console.error("Error fetching tasks:", error);
    res.status(500).json({ message: "Failed to fetch tasks" });
  }
});

app.get("/api/tasks/:id", async (req, res) => {
  try {
    const id = validId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    const task = await getTask(id);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    res.status(200).json({
      message: "Task fetched successfully",
      task
    });
  } catch (error) {
    console.error("Error fetching task:", error);
    res.status(500).json({ message: "Failed to fetch task" });
  }
});

app.put("/api/tasks/:id", async (req, res) => {
  try {
    const id = validId(req.params.id);
    const {
      title, description, employee_id, due_date, priority, status
    } = req.body;

    if (!id) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    if (!(await getTask(id))) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (
      !title?.trim() ||
      !description?.trim() ||
      !employee_id ||
      !due_date
    ) {
      return res.status(400).json({
        message: "All task fields are required"
      });
    }

    const employeeId = validId(employee_id);
    if (!employeeId) {
      return res.status(400).json({ message: "Invalid employee ID" });
    }

    if (!["Low", "Medium", "High"].includes(priority)) {
      return res.status(400).json({ message: "Invalid priority" });
    }

    if (!["To Do", "In Progress", "Review", "Completed"].includes(status)) {
      return res.status(400).json({ message: "Invalid task status" });
    }

    if (!(await getEmployee(employeeId))) {
      return res.status(404).json({
        message: "Assigned employee not found"
      });
    }

    await db.execute({
      sql: `UPDATE tasks
            SET title = ?, description = ?, employee_id = ?,
                due_date = ?, priority = ?, status = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?`,
      args: [
        title.trim(),
        description.trim(),
        employeeId,
        due_date,
        priority,
        status,
        id
      ]
    });

    res.status(200).json({
      message: "Task updated successfully",
      task: await getTask(id)
    });
  } catch (error) {
    console.error("Error updating task:", error);
    res.status(500).json({ message: "Failed to update task" });
  }
});

app.delete("/api/tasks/:id", async (req, res) => {
  try {
    const id = validId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    const result = await db.execute({
      sql: "DELETE FROM tasks WHERE id = ?",
      args: [id]
    });

    if (Number(result.rowsAffected) === 0) {
      return res.status(404).json({ message: "Task not found" });
    }

    res.status(200).json({ message: "Task deleted successfully" });
  } catch (error) {
    console.error("Error deleting task:", error);
    res.status(500).json({ message: "Failed to delete task" });
  }
});

// Local development startup
if (require.main === module) {
  initializeDatabase()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
      });
    })
    .catch((error) => {
      console.error("Database initialization failed:", error);
      process.exit(1);
    });
}

module.exports = app;
