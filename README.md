
# Employee Task and Issue Tracker

A full-stack web application to manage employee tasks, track progress, and monitor deadlines.

## Features

- Create, view, update, and delete tasks
- Assign tasks to employees
- Set task priority: Low, Medium, High
- Track task status: To Do, In Progress, Review, Completed
- Search tasks by title
- Filter tasks by status and priority
- Sort tasks by due date
- Dashboard with task statistics
- Employee management
- Form validation and error handling
- Responsive design for desktop and mobile
- Persistent data storage using SQLite

## Tech Stack

### Frontend
- React.js
- Vite
- React Router
- CSS
- Lucide React

### Backend
- Node.js
- Express.js

### Database
- SQLite
- better-sqlite3

### Tools
- Git and GitHub
- Postman
- VS Code

## Project Structure

```text
employee-task-tracker/
├── backend/
│   ├── database/
│   │   └── db.js
│   ├── server.js
│   └── package.json
├── src/
│   ├── components/
│   ├── context/
│   ├── layouts/
│   ├── pages/
│   ├── App.jsx
│   └── main.jsx
├── .gitignore
├── package.json
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Sathvika-vaidyula/employ-tracker.git
```

### 2. Navigate to the project

```bash
cd employ-tracker
```

### 3. Install frontend dependencies

```bash
npm install
```

### 4. Install backend dependencies

```bash
cd backend
npm install
```

### 5. Start the backend

```bash
npm run dev
```

The backend runs at:

http://localhost:5000

The SQLite database and tables are initialized automatically when the backend starts.

### 6. Start the frontend

Open another terminal from the project root:

```bash
npm run dev
```

The frontend runs at:

http://localhost:5173

## API Endpoints

### Tasks

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/tasks | Get all tasks |
| GET | /api/tasks/:id | Get task by ID |
| POST | /api/tasks | Create a task |
| PUT | /api/tasks/:id | Update a task |
| DELETE | /api/tasks/:id | Delete a task |

### Employees

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/employees | Get all employees |
| GET | /api/employees/:id | Get employee by ID |
| POST | /api/employees | Create an employee |
| PUT | /api/employees/:id | Update an employee |
| DELETE | /api/employees/:id | Delete an employee |

## Author

Sathvika Vaidyula
