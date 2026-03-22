-- Departments Table
CREATE TABLE IF NOT EXISTS departments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
);

-- Employees Table
CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_code TEXT UNIQUE NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    position TEXT NOT NULL,
    department_id INTEGER,
    hire_date TEXT NOT NULL,
    salary_base REAL NOT NULL,
    payment_type TEXT DEFAULT 'MONTHLY', -- MONTHLY, DAILY
    status TEXT DEFAULT 'ACTIVE', -- ACTIVE, INACTIVE
    FOREIGN KEY (department_id) REFERENCES departments(id)
);

-- Shifts Table
CREATE TABLE IF NOT EXISTS shifts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL, -- Morning, Night
    start_time TEXT NOT NULL, -- HH:MM
    end_time TEXT NOT NULL -- HH:MM
);

-- Employee Shift Assignments
CREATE TABLE IF NOT EXISTS employee_shifts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    shift_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    FOREIGN KEY (employee_id) REFERENCES employees(id),
    FOREIGN KEY (shift_id) REFERENCES shifts(id),
    UNIQUE(employee_id, date)
);

-- Attendance Tracking
CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    check_in_time TEXT,
    check_out_time TEXT,
    status TEXT DEFAULT 'PRESENT', -- PRESENT, ABSENT, LATE
    FOREIGN KEY (employee_id) REFERENCES employees(id),
    UNIQUE(employee_id, date)
);

-- Time Off Requests
CREATE TABLE IF NOT EXISTS time_off_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    type TEXT NOT NULL, -- ANNUAL, SICK, UNPAID
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    status TEXT DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED
    FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- Payroll Ledger
CREATE TABLE IF NOT EXISTS payroll (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    period_start TEXT NOT NULL,
    period_end TEXT NOT NULL,
    base_salary REAL NOT NULL,
    deductions REAL DEFAULT 0,
    bonuses REAL DEFAULT 0,
    net_salary REAL NOT NULL,
    status TEXT DEFAULT 'DRAFT', -- DRAFT, PAID
    FOREIGN KEY (employee_id) REFERENCES employees(id)
);
