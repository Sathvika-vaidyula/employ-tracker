
import {
  createContext,
  useContext,
  useState,
  useEffect
} from "react";

const API_URL = import.meta.env.VITE_API_URL;

// 1. Create context
const TaskContext = createContext();

// 2. Create provider
export function TaskProvider({ children }) {

  // State management
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);

  // Loading states
  const [tasksLoading, setTasksLoading] = useState(true);
  const [employeesLoading, setEmployeesLoading] = useState(true);

  // Error states
  const [tasksError, setTasksError] = useState("");
  const [employeesError, setEmployeesError] = useState("");

  // 3. Fetch tasks from backend
  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/tasks`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch tasks");
        }

        const data = await response.json();

        const formattedTasks = data.tasks.map((task) => ({
          ...task,
          dueDate: task.due_date
        }));

        setTasks(formattedTasks);

        console.log("Tasks fetched successfully!");

      } catch (error) {
        console.error("Error fetching tasks:", error);

        setTasksError(
          "Unable to load tasks. Please check your connection and try again."
        );

      } finally {
        setTasksLoading(false);
      }
    };

    fetchTasks();
  }, []);

  // 4. Fetch employees from backend
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/employees`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch employees");
        }

        const data = await response.json();

        setEmployees(data);

        console.log("Employees fetched successfully!");

      } catch (error) {
        console.error("Error fetching employees:", error);

        setEmployeesError(
          "Unable to load employees. Please check your connection and try again."
        );

      } finally {
        setEmployeesLoading(false);
      }
    };

    fetchEmployees();
  }, []);

  // 5. Add task
  const addTask = (newTask) => {
    setTasks((prevTasks) => [
      ...prevTasks,
      {
        ...newTask,
        id: newTask.id ?? Date.now()
      }
    ]);
  };

  // 6. Update task
  const updateTask = (updatedTask) => {
    setTasks((prevTasks) =>
      prevTasks.map((task) =>
        task.id === updatedTask.id
          ? updatedTask
          : task
      )
    );
  };

  // 7. Delete task from backend
  const deleteTask = async (id) => {
    try {
      const response = await fetch(
        `${API_URL}/api/tasks/${id}`,
        {
          method: "DELETE"
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to delete task"
        );
      }

      setTasks((prevTasks) =>
        prevTasks.filter((task) => task.id !== id)
      );

      console.log("Task deleted successfully!");

      return true;

    } catch (error) {
      console.error("Error deleting task:", error);

      alert(error.message);

      return false;
    }
  };

  // 8. Add employee
  const addEmployee = (newEmployee) => {
    setEmployees((prevEmployees) => [
      ...prevEmployees,
      newEmployee
    ]);
  };

  // 9. Share data, loading states and errors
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

// 10. Custom hook
export function useTasks() {
  return useContext(TaskContext);
}
