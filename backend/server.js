
const express = require("express");
const cors = require("cors");

// Import database connection
const db = require("./database/db");

// Create Express application
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Server port
const PORT = 5000;

// Home route
app.get("/", (req, res) => {
  res.send("Employee Task Tracker Backend is running!");
});

// GET all employees
app.get("/api/employees", (req, res) => {
  try {
    const employees = db.prepare(
      "SELECT * FROM employees"
    ).all();

    res.status(200).json(employees);

  } catch (error) {
    console.error("Error fetching employees:", error);

    res.status(500).json({
      message: "Failed to retrieve employees"
    });
  }
});

// POST - Add a new employee
app.post("/api/employees", (req, res) => {
  try {
    const { name, email, role } = req.body;

    // Validate required fields
    if (!name || !email) {
      return res.status(400).json({
        message: "Name and email are required"
      });
    }

    // Insert employee into database
    const result = db.prepare(`
      INSERT INTO employees (name, email, role)
      VALUES (?, ?, ?)
    `).run(
      name.trim(),
      email.trim(),
      role?.trim() || "Employee"
    );

    // Return newly created employee
    const newEmployee = db.prepare(
      "SELECT * FROM employees WHERE id = ?"
    ).get(result.lastInsertRowid);

    res.status(201).json({
      message: "Employee created successfully",
      employee: newEmployee
    });

  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({
        message: "Employee email already exists"
      });
    }

    console.error("Error creating employee:", error);

    res.status(500).json({
      message: "Failed to create employee"
    });
  }
});

// GET employee by ID
app.get("/api/employees/:id", (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid employee ID"
      });
    }

    const employee = db.prepare(
      "SELECT * FROM employees WHERE id = ?"
    ).get(id);

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found"
      });
    }

    res.status(200).json(employee);

  } catch (error) {
    console.error("Error fetching employee:", error);

    res.status(500).json({
      message: "Failed to retrieve employee"
    });
  }
});

 // PUT - Update employee
app.put("/api/employees/:id", (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, email, role } = req.body;

    // Validate employee ID
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid employee ID"
      });
    }

    // Validate required fields
    if (!name || !email) {
      return res.status(400).json({
        message: "Name and email are required"
      });
    }

    // Check whether employee exists
    const existingEmployee = db.prepare(
      "SELECT * FROM employees WHERE id = ?"
    ).get(id);

    if (!existingEmployee) {
      return res.status(404).json({
        message: "Employee not found"
      });
    }

    // Update employee
    db.prepare(`
      UPDATE employees
      SET name = ?, email = ?, role = ?
      WHERE id = ?
    `).run(
      name.trim(),
      email.trim(),
      role?.trim() || "Employee",
      id
    );

    // Get updated employee
    const updatedEmployee = db.prepare(
      "SELECT * FROM employees WHERE id = ?"
    ).get(id);

    res.status(200).json({
      message: "Employee updated successfully",
      employee: updatedEmployee
    });

  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({
        message: "Employee email already exists"
      });
    }

    console.error("Error updating employee:", error);

    res.status(500).json({
      message: "Failed to update employee"
    });
  }
});

 // DELETE - Remove employee
app.delete("/api/employees/:id", (req, res) => {
  try {
    const id = Number(req.params.id);

    // Validate employee ID
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid employee ID"
      });
    }

    // Check whether employee exists
    const employee = db.prepare(
      "SELECT * FROM employees WHERE id = ?"
    ).get(id);

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found"
      });
    }

    // Delete employee
    db.prepare(
      "DELETE FROM employees WHERE id = ?"
    ).run(id);

    res.status(200).json({
      message: "Employee deleted successfully",
      employee
    });

  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_FOREIGNKEY") {
      return res.status(409).json({
        message: "Cannot delete employee because tasks are assigned to them"
      });
    }

    console.error("Error deleting employee:", error);

    res.status(500).json({
      message: "Failed to delete employee"
    });
  }
});

 // POST - Create a new task
app.post("/api/tasks", (req, res) => {
  try {
    const {
      title,
      description,
      employee_id,
      due_date,
      priority,
      status
    } = req.body;

    // Validate required fields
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

    // Validate employee ID
    const employeeId = Number(employee_id);

    if (!Number.isInteger(employeeId) || employeeId <= 0) {
      return res.status(400).json({
        message: "Invalid employee ID"
      });
    }

    // Validate priority
    const validPriorities = ["Low", "Medium", "High"];

    if (priority && !validPriorities.includes(priority)) {
      return res.status(400).json({
        message: "Invalid priority"
      });
    }

    // Validate status
    const validStatuses = [
      "To Do",
      "In Progress",
      "Review",
      "Completed"
    ];

    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid task status"
      });
    }

    // Check whether employee exists
    const employee = db.prepare(
      "SELECT id FROM employees WHERE id = ?"
    ).get(employeeId);

    if (!employee) {
      return res.status(404).json({
        message: "Assigned employee not found"
      });
    }

    // Insert task into database
    const result = db.prepare(`
      INSERT INTO tasks (
        title,
        description,
        employee_id,
        due_date,
        priority,
        status
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      title.trim(),
      description.trim(),
      employeeId,
      due_date,
      priority || "Medium",
      status || "To Do"
    );

    // Retrieve newly created task
    const newTask = db.prepare(`
      SELECT
        tasks.*,
        employees.name AS employee
      FROM tasks
      JOIN employees
        ON tasks.employee_id = employees.id
      WHERE tasks.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({
      message: "Task created successfully",
      task: newTask
    });

  } catch (error) {
    console.error("Error creating task:", error);

    res.status(500).json({
      message: "Failed to create task"
    });
  }
});


// GET - Fetch all tasks
app.get("/api/tasks", (req, res) => {
  try {
    const tasks = db.prepare(`
      SELECT
        tasks.*,
        employees.name AS employee
      FROM tasks
      JOIN employees
        ON tasks.employee_id = employees.id
      ORDER BY tasks.id DESC
    `).all();

    res.status(200).json({
      message: "Tasks fetched successfully",
      tasks: tasks
    });

  } catch (error) {
    console.error("Error fetching tasks:", error);

    res.status(500).json({
      message: "Failed to fetch tasks"
    });
  }
});

 // GET - Fetch a single task by ID
app.get("/api/tasks/:id", (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid task ID"
      });
    }

    const task = db.prepare(`
      SELECT
        tasks.*,
        employees.name AS employee
      FROM tasks
      JOIN employees
        ON tasks.employee_id = employees.id
      WHERE tasks.id = ?
    `).get(id);

    if (!task) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    res.status(200).json({
      message: "Task fetched successfully",
      task: task
    });

  } catch (error) {
    console.error("Error fetching task:", error);

    res.status(500).json({
      message: "Failed to fetch task"
    });
  }
});

// PUT - Update an existing task
app.put("/api/tasks/:id", (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid task ID"
      });
    }

    const {
      title,
      description,
      employee_id,
      due_date,
      priority,
      status
    } = req.body;

    // Check whether the task exists
    const existingTask = db.prepare(
      "SELECT id FROM tasks WHERE id = ?"
    ).get(id);

    if (!existingTask) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    // Validate required fields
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

    const employeeId = Number(employee_id);

    if (!Number.isInteger(employeeId) || employeeId <= 0) {
      return res.status(400).json({
        message: "Invalid employee ID"
      });
    }

    const validPriorities = ["Low", "Medium", "High"];

    if (!validPriorities.includes(priority)) {
      return res.status(400).json({
        message: "Invalid priority"
      });
    }

    const validStatuses = [
      "To Do",
      "In Progress",
      "Review",
      "Completed"
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid task status"
      });
    }

    // Check whether the assigned employee exists
    const employee = db.prepare(
      "SELECT id FROM employees WHERE id = ?"
    ).get(employeeId);

    if (!employee) {
      return res.status(404).json({
        message: "Assigned employee not found"
      });
    }

    // Update task
    db.prepare(`
      UPDATE tasks
      SET
        title = ?,
        description = ?,
        employee_id = ?,
        due_date = ?,
        priority = ?,
        status = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      title.trim(),
      description.trim(),
      employeeId,
      due_date,
      priority,
      status,
      id
    );

    // Retrieve updated task
    const updatedTask = db.prepare(`
      SELECT
        tasks.*,
        employees.name AS employee
      FROM tasks
      JOIN employees
        ON tasks.employee_id = employees.id
      WHERE tasks.id = ?
    `).get(id);

    res.status(200).json({
      message: "Task updated successfully",
      task: updatedTask
    });

  } catch (error) {
    console.error("Error updating task:", error);

    res.status(500).json({
      message: "Failed to update task"
    });
  }
});

// DELETE - Delete a task
app.delete("/api/tasks/:id", (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid task ID"
      });
    }

    const existingTask = db.prepare(
      "SELECT id FROM tasks WHERE id = ?"
    ).get(id);

    if (!existingTask) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    db.prepare(
      "DELETE FROM tasks WHERE id = ?"
    ).run(id);

    res.status(200).json({
      message: "Task deleted successfully"
    });

  } catch (error) {
    console.error("Error deleting task:", error);

    res.status(500).json({
      message: "Failed to delete task"
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
