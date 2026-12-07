
import { useState } from "react";
import { Plus, Search, Mail, ClipboardList } from "lucide-react";
import { useTasks } from "../context/TaskContext";

function Employees() {

  const {
    employees,
    tasks,
    addEmployee,
    employeesLoading,
    employeesError
  } = useTasks();

  const [search, setSearch] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  // Loading state
  if (employeesLoading) {
    return (
      <div className="loading-container">
        <h3>Loading employees...</h3>
        <p>Please wait while we fetch employee records.</p>
      </div>
    );
  }

  // Error state
  if (employeesError) {
    return (
      <div className="error-container">
        <h3>Something went wrong!</h3>
        <p>{employeesError}</p>
      </div>
    );
  }

  // Search employees
  const filteredEmployees = employees.filter((employee) =>
    employee.name.toLowerCase().includes(search.toLowerCase())
  );

  // Add employee
  const handleAddEmployee = async () => {

    const name = prompt("Enter employee name:");

    if (!name || !name.trim()) return;

    const email = prompt("Enter employee email:");

    if (!email || !email.trim()) return;

    // Email validation
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email.trim())) {
      alert("Please enter a valid email address.");
      return;
    }

    // Check duplicate email
    const emailExists = employees.some(
      (employee) =>
        employee.email.toLowerCase() === email.trim().toLowerCase()
    );

    if (emailExists) {
      alert("This email address already exists.");
      return;
    }

    const newEmployee = {
      name: name.trim(),
      email: email.trim(),
      role: "Employee"
    };

    try {
      setIsAdding(true);

      const response = await fetch(
        "http://localhost:5000/api/employees",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(newEmployee)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to add employee"
        );
      }

      const createdEmployee = data.employee || data;

      addEmployee(createdEmployee);

      alert("Employee added successfully!");

    } catch (error) {
      console.error("Error adding employee:", error);
      alert(error.message || "Something went wrong.");

    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="employees-page">

      {/* Page heading */}
      <div className="employees-heading">

        <div>
          <h1>Employees</h1>
          <p>Manage your team members and their workloads.</p>
        </div>

        <button
          className="create-task-btn"
          onClick={handleAddEmployee}
          disabled={isAdding}
        >
          <Plus size={18} />
          {isAdding ? "Adding..." : "Add Employee"}
        </button>

      </div>

      {/* Employee search */}
      <div className="employee-search">

        <Search size={18} />

        <input
          type="text"
          placeholder="Search employees..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

      </div>

      {/* Employee cards */}
      <div className="employees-grid">

        {filteredEmployees.length > 0 ? (

          filteredEmployees.map((employee) => {

            const assignedTasks = tasks.filter(
              (task) => task.employee === employee.name
            ).length;

            return (

              <div className="employee-card" key={employee.id}>

                <div className="employee-avatar">
                  {employee.name.charAt(0).toUpperCase()}
                </div>

                <h3>{employee.name}</h3>

                <p className="employee-role">
                  {employee.role}
                </p>

                <div className="employee-email">
                  <Mail size={15} />
                  {employee.email}
                </div>

                <div className="employee-task-count">
                  <ClipboardList size={17} />
                  <span>{assignedTasks} Assigned Tasks</span>
                </div>

              </div>

            );

          })

        ) : (

          <div className="empty-message">

            {employees.length === 0 ? (
              <>
                <h3>No employees added yet!</h3>
                <p>Add your first employee to start managing your team.</p>
              </>
            ) : (
              <>
                <h3>No matching employees found</h3>
                <p>Try searching with a different employee name.</p>
              </>
            )}

          </div>

        )}

      </div>

    </div>
  );
}

export default Employees;
