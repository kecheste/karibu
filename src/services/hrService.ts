import { getDb } from "../lib/db";
import { getAccounts, getJournals, createJournalEntry } from "./accountingService";

export interface Department { id: number; name: string; }
export interface Employee {
  id: number; employee_code: string; first_name: string; last_name: string;
  position: string; department_id: number; hire_date: string; salary_base: number;
  payment_type: string; status: string;
}
export interface Shift { id: number; name: string; start_time: string; end_time: string; }
export interface Attendance {
  id: number; employee_id: number; date: string; check_in_time: string;
  check_out_time: string; status: string;
}
export interface TimeOffRequest {
  id: number; employee_id: number; type: string; start_date: string;
  end_date: string; status: string;
}
export interface Payroll {
  id: number; employee_id: number; period_start: string; period_end: string;
  base_salary: number; deductions: number; bonuses: number; net_salary: number;
  status: string;
}

export const getDepartments = async (): Promise<Department[]> => {
  const db = await getDb();
  return db.select<Department[]>("SELECT * FROM departments");
};

export const createDepartment = async (name: string) => {
  const db = await getDb();
  await db.execute("INSERT INTO departments (name) VALUES (?)", [name]);
};

export const getEmployees = async (): Promise<Employee[]> => {
  const db = await getDb();
  return db.select<Employee[]>("SELECT * FROM employees ORDER BY first_name");
};

export const createEmployee = async (emp: Omit<Employee, "id" | "status" | "payment_type">) => {
  const db = await getDb();
  await db.execute(
    "INSERT INTO employees (employee_code, first_name, last_name, position, department_id, hire_date, salary_base) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [emp.employee_code, emp.first_name, emp.last_name, emp.position, emp.department_id, emp.hire_date, emp.salary_base]
  );
};

export const getShifts = async (): Promise<Shift[]> => {
  const db = await getDb();
  return db.select<Shift[]>("SELECT * FROM shifts");
};

export const checkIn = async (employee_id: number, date: string, time: string, shift_start: string) => {
  const db = await getDb();
  // Basic late logic: if time > shift_start -> LATE else PRESENT
  const status = time > shift_start ? 'LATE' : 'PRESENT';
  
  await db.execute(
    "INSERT INTO attendance (employee_id, date, check_in_time, status) VALUES (?, ?, ?, ?)",
    [employee_id, date, time, status]
  );
};

export const checkOut = async (employee_id: number, date: string, time: string) => {
  const db = await getDb();
  await db.execute(
    "UPDATE attendance SET check_out_time = ? WHERE employee_id = ? AND date = ?",
    [time, employee_id, date]
  );
};

export const getAttendanceReport = async (): Promise<(Attendance & {first_name: string, last_name: string})[]> => {
  const db = await getDb();
  return db.select(`
    SELECT a.*, e.first_name, e.last_name 
    FROM attendance a 
    JOIN employees e ON a.employee_id = e.id 
    ORDER BY a.date DESC
  `);
};

export const getTimeOffRequests = async (): Promise<(TimeOffRequest & {first_name: string, last_name: string})[]> => {
  const db = await getDb();
  return db.select(`
    SELECT t.*, e.first_name, e.last_name 
    FROM time_off_requests t 
    JOIN employees e ON t.employee_id = e.id 
    ORDER BY t.start_date DESC
  `);
};

export const approveTimeOff = async (id: number, status: 'APPROVED' | 'REJECTED') => {
  const db = await getDb();
  await db.execute("UPDATE time_off_requests SET status = ? WHERE id = ?", [status, id]);
};

export const processPayroll = async (period_start: string, period_end: string) => {
  const db = await getDb();
  const employees = await getEmployees();
  
  // Pre-fetch accounting framework targets (5002 Operating Exp vs 1001 Cash)
  const accounts = await getAccounts();
  const journals = await getJournals();
  const expAccount = accounts.find(a => a.code === '5002')?.id; // Op Expense
  const cashAccount = accounts.find(a => a.code === '1001')?.id; // Cash
  const generalJournal = journals.find(j => j.type === 'General')?.id;

  if (!expAccount || !cashAccount || !generalJournal) {
    throw new Error("Missing accounting mappings (5002 Exp or 1001 Cash).");
  }

  for (const emp of employees) {
    if (emp.status !== 'ACTIVE') continue;

    // Check existing
    const existing = await db.select<Payroll[]>(
      "SELECT id FROM payroll WHERE employee_id = ? AND period_start = ? AND period_end = ?",
      [emp.id, period_start, period_end]
    );
    if (existing.length > 0) continue; // Already processed

    // Calculate Unpaid Leave deductions
    const unpaids = await db.select<{days: number}[]>(`
      SELECT COUNT(*) as days FROM time_off_requests 
      WHERE employee_id = ? AND status = 'APPROVED' AND type = 'UNPAID'
      AND start_date >= ? AND end_date <= ?
    `, [emp.id, period_start, period_end]);
    
    // Naively assume 30 days a month for ETB monthly salary base deduction rule
    const dailyRate = emp.salary_base / 30;
    const deductions = (unpaids[0]?.days || 0) * dailyRate;
    const net_salary = emp.salary_base - deductions;

    // Insert payroll record
    await db.execute(
      "INSERT INTO payroll (employee_id, period_start, period_end, base_salary, deductions, bonuses, net_salary, status) VALUES (?, ?, ?, ?, ?, 0, ?, 'PAID')",
      [emp.id, period_start, period_end, emp.salary_base, deductions, net_salary]
    );

    // CRITICAL ACCOUNTING: Post Double Entry automatically
    const ref = `Payroll-${emp.employee_code}-${period_start}`;
    await createJournalEntry(
      generalJournal,
      ref,
      `Payroll for ${emp.first_name} ${emp.last_name}`,
      [
        { account_id: expAccount, debit: net_salary, credit: 0 }, // Expense
        { account_id: cashAccount, debit: 0, credit: net_salary } // Cash Payout
      ]
    );
  }
};

export const getPayrollHistory = async (): Promise<(Payroll & {first_name: string, last_name: string, employee_code: string, position: string, department_name: string})[]> => {
  const db = await getDb();
  return db.select(`
    SELECT p.*, e.first_name, e.last_name, e.employee_code, e.position, d.name as department_name
    FROM payroll p
    JOIN employees e ON p.employee_id = e.id
    JOIN departments d ON e.department_id = d.id
    ORDER BY p.period_end DESC
  `);
};
