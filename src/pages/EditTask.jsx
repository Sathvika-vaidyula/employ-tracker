
import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useTasks } from "../context/TaskContext";

const API_URL = import.meta.env.VITE_API_URL;

function EditTask() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { tasks, employees, updateTask } = useTasks();

  const existingTask = tasks.find(
    (task) => Number(task.id) === Number(id)
  );

  const [formData, setFormData] = useState(null);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const today = new Date().toISOString().split("T")[0];

  // Authentication headers
  const getHeaders = () => {
    const token = sessionStorage.getItem("authToken");

    if (!token) {
      throw new Error("Please log in again.");
    }

    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    };
  };

  // Load task details
  useEffect(() => {
    let active = true;

    const loadTask = async () => {
      try {
        let task = existingTask;

        if (!task) {
          const response = await fetch(
            `${API_URL}/api/tasks/${id}`,
            {
              headers: getHeaders()
            }
          );

          if (response.status === 404) {
            if (active) setNotFound(true);
            return;
          }

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || "Failed to fetch task.");
          }

          task = data.task;
        }

        if (active && task) {
          setFormData({
            title: task.title,
            description: task.description || "",
            employee_id: String(
              task.employee_id ??
              employees.find(
                (employee) => employee.name === task.employee
              )?.id ??
              ""
            ),
            dueDate: task.due_date || task.dueDate || "",
            priority: task.priority,
            status: task.status
          });
        }

      } catch (error) {
        console.error("Error loading task:", error);

        if (active) {
          setError(error.message || "Unable to load task.");
        }

      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    loadTask();

    return () => {
      active = false;
    };
  }, [id, existingTask, employees]);

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prevData) => ({
      ...prevData,
      [name]: value
    }));

    setError("");
  };

  // Submit updated task
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      setError("Please enter a task title.");
      return;
    }

    if (!formData.description.trim()) {
      setError("Please enter a task description.");
      return;
    }

    if (!formData.employee_id) {
      setError("Please select an employee.");
      return;
    }

    if (!formData.dueDate) {
      setError("Please select a due date.");
      return;
    }

    if (formData.dueDate < today) {
      setError("Due date cannot be in the past.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const updatedData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        employee_id: Number(formData.employee_id),
        due_date: formData.dueDate,
        priority: formData.priority,
        status: formData.status
      };

      const response = await fetch(
        `${API_URL}/api/tasks/${id}`,
        {
          method: "PUT",
          headers: getHeaders(),
          body: JSON.stringify(updatedData)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update task.");
      }

      updateTask({
        ...data.task,
        dueDate: data.task.due_date
      });

      navigate("/tasks", {
        state: {
          successMessage: "Task updated successfully!"
        }
      });

    } catch (error) {
      console.error("Error updating task:", error);
      setError(error.message || "Something went wrong.");

    } finally {
      setIsSubmitting(false);
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="create-task-page">
        <h2>Loading task...</h2>
      </div>
    );
  }

  // Task not found
  if (notFound || !formData) {
    return (
      <div className="create-task-page">
        <h2>{error || "Task not found."}</h2>

        <button
          className="back-btn"
          onClick={() => navigate("/tasks")}
        >
          <ArrowLeft size={18} />
          Back to Tasks
        </button>
      </div>
    );
  }

  return (
    <div className="create-task-page">
      <div className="form-heading">
        <button
          type="button"
          className="back-btn"
          onClick={() => navigate("/tasks")}
        >
          <ArrowLeft size={18} />
          Back to Tasks
        </button>

        <h1>Edit Task</h1>
        <p>Update task details and assignment.</p>
      </div>

      <form className="task-form" onSubmit={handleSubmit}>
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <div className="form-group">
          <label>Task Title *</label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Description *</label>
          <textarea
            name="description"
            rows="4"
            value={formData.description}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Assign Employee *</label>

            <select
              name="employee_id"
              value={formData.employee_id}
              onChange={handleChange}
              required
            >
              <option value="">Select Employee</option>

              {employees.map((employee) => (
                <option
                  key={employee.id}
                  value={employee.id}
                >
                  {employee.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Due Date *</label>

            <input
              type="date"
              name="dueDate"
              min={today}
              value={formData.dueDate}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Priority</label>

            <select
              name="priority"
              value={formData.priority}
              onChange={handleChange}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>

          <div className="form-group">
            <label>Status</label>

            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
            >
              <option value="To Do">To Do</option>
              <option value="In Progress">In Progress</option>
              <option value="Review">Review</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="form-actions">
          <button
            type="button"
            className="cancel-btn"
            onClick={() => navigate("/tasks")}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="submit-btn"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default EditTask;
