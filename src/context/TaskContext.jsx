
import {
  createContext,
  useContext,
  useState,
  useEffect
} from "react";

const API_URL = import.meta.env.VITE_API_URL;

const TaskContext = createContext();

function getAuthDetails() {
  const token = sessionStorage.getItem("authToken");
  const storedUser = sessionStorage.getItem("user");

  let user = null;

  try {
    user = storedUser ? JSON.parse(storedUser) : null;
  } catch {
    user = null;
  }

  return { token, user };
}

function getAuthHeaders(token) {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };
}

export function TaskProvider({ children }) {
  const [auth, setAuth] = useState(getAuthDetails);

  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [tasksLoading, setTasksLoading] = useState(false);
  const [employeesLoading, setEmployeesLoading] = useState(false);

  const [tasksError, setTasksError] = useState("");
  const [employeesError, setEmployeesError] = useState("");

  // Listen for login and logout changes
  useEffect(() => {
    const handleAuthChange = () => {
      setAuth(getAuthDetails());
    };

    window.addEventListener("auth-changed", handleAuthChange);

    return () => {
      window.removeEventListener("auth-changed", handleAuthChange);
    };
  }, []);

  // Fetch tasks after authentication
  useEffect(() => {
    const token = auth.token;

    if (!token) {
      setTasks([]);
      setTasksLoading(false);
      setTasksError("");
      return;
    }

    const controller = new AbortController();

    const fetchTasks = async () => {
      setTasksLoading(true);
      setTasksError("");

      try {
        const response = await fetch(`${API_URL}/api/tasks`, {
          headers: getAuthHeaders(token),
          signal: controller.signal
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch tasks");
        }

        const formattedTasks = (data.tasks || []).map((task) => ({
          ...task,
          dueDate: task.due_date
        }));

        setTasks(formattedTasks);

        console.log("Tasks fetched successfully!");
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Error fetching tasks:", error);
          setTasksError(
            "Unable to load tasks. Please check your connection and try again."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setTasksLoading(false);
        }
      }
    };

    fetchTasks();

    return () => controller.abort();
  }, [auth.token]);

  // Fetch employees for Managers only
  useEffect(() => {
    const token = auth.token;
    const role = auth.user?.role;

    if (!token || role !== "MANAGER") {
      setEmployees([]);
      setEmployeesLoading(false);
      setEmployeesError("");
      return;
    }

    const controller = new AbortController();

    const fetchEmployees = async () => {
      setEmployeesLoading(true);
      setEmployeesError("");

      try {
        const response = await fetch(`${API_URL}/api/employees`, {
          headers: getAuthHeaders(token),
          signal: controller.signal
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch employees");
        }

        setEmployees(Array.isArray(data) ? data : data.employees || []);

        console.log("Employees fetched successfully!");
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Error fetching employees:", error);
          setEmployeesError(
            "Unable to load employees. Please check your connection and try again."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setEmployeesLoading(false);
        }
      }
    };

    fetchEmployees();

    return () => controller.abort();
  }, [auth.token, auth.user?.role]);

  // ADD TASK
  const addTask = (newTask) => {
    setTasks((prevTasks) => [
      ...prevTasks,
      {
        ...newTask,
        id: newTask.id ?? Date.now()
      }
    ]);
  };

  // UPDATE TASK
  const updateTask = (updatedTask) => {
    setTasks((prevTasks) =>
      prevTasks.map((task) =>
        task.id === updatedTask.id ? updatedTask : task
      )
    );
  };

  // DELETE TASK
  const deleteTask = async (id) => {
    const token = auth.token;

    if (!token) {
      alert("Please log in again.");
      return false;
    }

    try {
      const response = await fetch(`${API_URL}/api/tasks/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(token)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete task");
      }

      setTasks((prevTasks) =>
        prevTasks.filter((task) => task.id !== id)
      );

      return true;
    } catch (error) {
      console.error("Error deleting task:", error);
      alert(error.message);
      return false;
    }
  };

  // ADD EMPLOYEE
  const addEmployee = (newEmployee) => {
    setEmployees((prevEmployees) => [
      ...prevEmployees,
      newEmployee
    ]);
  };

  return (
    <TaskContext.Provider
      value={{
        tasks,
        employees,
        tasksLoading,
        employeesLoading,
        tasksError,
        employeesError,
        addTask,
        updateTask,
        deleteTask,
        addEmployee
      }}
    >
      {children}
    </TaskContext.Provider>
  );
}

export function useTasks() {
  return useContext(TaskContext);
}
