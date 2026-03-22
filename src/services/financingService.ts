import { getDb } from "../lib/db";
import { createJournalEntry } from "./accountingService";

// ---- Interfaces ----

export interface Invoice {
  id: number;
  type: "CUSTOMER" | "SUPPLIER";
  contact_id: number | null;
  reference: string;
  issue_date: string;
  due_date: string;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  paid_amount: number;
  status: "DRAFT" | "POSTED" | "PAID" | "OVERDUE" | "CANCELLED";
  journal_entry_id: number | null;
  notes: string;
}

export interface InvoiceLine {
  id?: number;
  invoice_id?: number;
  description: string;
  quantity: number;
  unit_price: number;
  tax_rate: number;
  line_total: number;
}

export interface Payment {
  id: number;
  invoice_id: number;
  amount: number;
  payment_date: string;
  method: string;
  account_id: number;
  journal_entry_id: number | null;
  notes: string;
}

export interface FinancialPeriod {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  status: "OPEN" | "CLOSED";
  closed_at: string | null;
}

export interface AgingBucket {
  contact_name: string;
  reference: string;
  total_amount: number;
  paid_amount: number;
  balance: number;
  due_date: string;
  days_overdue: number;
  bucket: string;
}

// ---- COA Account IDs (from seeded Ethiopian COA) ----
// These must match the seeded accounts in App.tsx seedAllData
const ACCOUNTS = {
  CASH: 1,           // 1001 Cash on Hand
  BANK: 2,           // 1002 Bank Account
  RECEIVABLE: 3,     // 1100 Accounts Receivable
  PAYABLE: 5,        // 2001 Accounts Payable
  VAT_PAYABLE: 6,    // 2100 VAT Payable
  ROOM_REVENUE: 8,   // 4001 Room Revenue
  FB_REVENUE: 9,     // 4002 F&B Revenue
  COGS: 10,          // 5001 Cost of Goods Sold
};

// ---- Invoice CRUD ----

export const createInvoice = async (
  type: "CUSTOMER" | "SUPPLIER",
  contact_id: number | null,
  lines: InvoiceLine[],
  due_date: string,
  notes?: string
): Promise<number> => {
  const db = await getDb();

  // Compute totals
  const subtotal = lines.reduce((s, l) => s + l.quantity * l.unit_price, 0);
  const tax_amount = lines.reduce((s, l) => s + l.quantity * l.unit_price * l.tax_rate, 0);
  const total_amount = subtotal + tax_amount;
  const issue_date = new Date().toISOString().split("T")[0];
  const reference = `${type === "CUSTOMER" ? "INV" : "BILL"}-${Date.now()}`;

  const r = await db.execute(
    `INSERT INTO invoices (type, contact_id, reference, issue_date, due_date, subtotal, tax_amount, total_amount, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [type, contact_id, reference, issue_date, due_date, subtotal, tax_amount, total_amount, notes || ""]
  );
  const idRes = await db.select<{ id: number }[]>("SELECT last_insert_rowid() AS id");
  const invoiceId = idRes[0].id;

  for (const line of lines) {
    const lineTotal = line.quantity * line.unit_price * (1 + line.tax_rate);
    await db.execute(
      `INSERT INTO invoice_lines (invoice_id, description, quantity, unit_price, tax_rate, line_total)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [invoiceId, line.description, line.quantity, line.unit_price, line.tax_rate, lineTotal]
    );
  }

  return invoiceId;
};

export const postInvoice = async (invoice_id: number): Promise<void> => {
  const db = await getDb();
  const invs = await db.select<Invoice[]>("SELECT * FROM invoices WHERE id = ?", [invoice_id]);
  if (!invs[0]) throw new Error("Invoice not found");
  const inv = invs[0];
  if (inv.status !== "DRAFT") throw new Error("Only DRAFT invoices can be posted");

  // Build journal lines based on type
  let journalLines;
  if (inv.type === "CUSTOMER") {
    // Dr Accounts Receivable, Cr Revenue + Cr VAT Payable
    journalLines = [
      { account_id: ACCOUNTS.RECEIVABLE, debit: inv.total_amount, credit: 0 },
      { account_id: ACCOUNTS.ROOM_REVENUE, debit: 0, credit: inv.subtotal },
      { account_id: ACCOUNTS.VAT_PAYABLE, debit: 0, credit: inv.tax_amount },
    ];
  } else {
    // Dr COGS/Expense + Dr VAT Input, Cr Accounts Payable
    journalLines = [
      { account_id: ACCOUNTS.COGS, debit: inv.subtotal, credit: 0 },
      { account_id: ACCOUNTS.VAT_PAYABLE, debit: inv.tax_amount, credit: 0 },
      { account_id: ACCOUNTS.PAYABLE, debit: 0, credit: inv.total_amount },
    ];
  }

  const journalId = inv.type === "CUSTOMER" ? 1 : 2; // Sales or Purchase journal
  const entryId = await createJournalEntry(journalId, inv.reference, `Invoice posting: ${inv.reference}`, journalLines);

  await db.execute(
    "UPDATE invoices SET status = 'POSTED', journal_entry_id = ? WHERE id = ?",
    [entryId, invoice_id]
  );
};

export const payInvoice = async (
  invoice_id: number,
  amount: number,
  method: string,
  account_id: number,
  notes?: string
): Promise<void> => {
  const db = await getDb();
  const invs = await db.select<Invoice[]>("SELECT * FROM invoices WHERE id = ?", [invoice_id]);
  if (!invs[0]) throw new Error("Invoice not found");
  const inv = invs[0];
  if (inv.status === "DRAFT") throw new Error("Post the invoice before recording a payment");
  if (inv.status === "CANCELLED") throw new Error("Cannot pay a cancelled invoice");

  const payment_date = new Date().toISOString().split("T")[0];

  // Build GL entries for payment
  let journalLines;
  if (inv.type === "CUSTOMER") {
    // Dr Cash/Bank, Cr Accounts Receivable
    journalLines = [
      { account_id, debit: amount, credit: 0 },
      { account_id: ACCOUNTS.RECEIVABLE, debit: 0, credit: amount },
    ];
  } else {
    // Dr Accounts Payable, Cr Cash/Bank
    journalLines = [
      { account_id: ACCOUNTS.PAYABLE, debit: amount, credit: 0 },
      { account_id, debit: 0, credit: amount },
    ];
  }

  const journalId = 3; // Cash journal
  const entryId = await createJournalEntry(journalId, `PAY-${Date.now()}`, `Payment for ${inv.reference}`, journalLines);

  await db.execute(
    `INSERT INTO payments (invoice_id, amount, payment_date, method, account_id, journal_entry_id, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [invoice_id, amount, payment_date, method, account_id, entryId, notes || ""]
  );

  const newPaid = inv.paid_amount + amount;
  const newStatus = newPaid >= inv.total_amount - 0.01 ? "PAID" : inv.status;
  await db.execute(
    "UPDATE invoices SET paid_amount = ?, status = ? WHERE id = ?",
    [newPaid, newStatus, invoice_id]
  );
};

export const getInvoices = async (type?: string, status?: string): Promise<Invoice[]> => {
  const db = await getDb();
  let query = "SELECT i.*, (c.first_name || ' ' || c.last_name) as contact_name FROM invoices i LEFT JOIN contacts c ON i.contact_id = c.id WHERE 1=1";
  const params: any[] = [];
  if (type) { query += " AND i.type = ?"; params.push(type); }
  if (status) { query += " AND i.status = ?"; params.push(status); }
  query += " ORDER BY i.issue_date DESC";
  return db.select<Invoice[]>(query, params);
};

export const getInvoiceById = async (id: number): Promise<{ invoice: Invoice; lines: InvoiceLine[] }> => {
  const db = await getDb();
  const invs = await db.select<Invoice[]>("SELECT * FROM invoices WHERE id = ?", [id]);
  if (!invs[0]) throw new Error("Invoice not found");
  const lines = await db.select<InvoiceLine[]>("SELECT * FROM invoice_lines WHERE invoice_id = ?", [id]);
  return { invoice: invs[0], lines };
};

// ---- Reports ----

export const getGeneralLedger = async (
  account_id?: number,
  from?: string,
  to?: string
): Promise<any[]> => {
  const db = await getDb();
  let query = `
    SELECT 
      je.date, je.reference, je.description,
      a.code as account_code, a.name as account_name, a.type as account_type,
      ji.debit, ji.credit,
      (ji.debit - ji.credit) as net
    FROM journal_items ji
    JOIN journal_entries je ON ji.journal_entry_id = je.id
    JOIN accounts a ON ji.account_id = a.id
    WHERE 1=1
  `;
  const params: any[] = [];
  if (account_id) { query += " AND ji.account_id = ?"; params.push(account_id); }
  if (from) { query += " AND je.date >= ?"; params.push(from); }
  if (to) { query += " AND je.date <= ?"; params.push(to); }
  query += " ORDER BY je.date ASC, je.id ASC";
  return db.select<any[]>(query, params);
};

export const getBalanceSheet = async (): Promise<{ assets: any[]; liabilities: any[]; equity: any[] }> => {
  const db = await getDb();
  const query = `
    SELECT 
      a.code, a.name, a.type,
      COALESCE(SUM(ji.debit) - SUM(ji.credit), 0) as balance
    FROM accounts a
    LEFT JOIN journal_items ji ON a.id = ji.account_id
    WHERE a.type IN ('ASSET', 'LIABILITY', 'EQUITY')
    GROUP BY a.id, a.code, a.name, a.type
    ORDER BY a.code
  `;
  const rows = await db.select<any[]>(query);
  return {
    assets: rows.filter(r => r.type === "ASSET"),
    liabilities: rows.filter(r => r.type === "LIABILITY"),
    equity: rows.filter(r => r.type === "EQUITY"),
  };
};

export const getCashFlowStatement = async (from: string, to: string): Promise<{
  operating: number;
  investing: number;
  financing: number;
  net: number;
}> => {
  const db = await getDb();
  // Operating: Revenue - Expense cash movements
  const opQuery = `
    SELECT COALESCE(SUM(ji.credit - ji.debit), 0) as total
    FROM journal_items ji
    JOIN accounts a ON ji.account_id = a.id
    JOIN journal_entries je ON ji.journal_entry_id = je.id
    WHERE a.type IN ('INCOME', 'EXPENSE')
    AND je.date BETWEEN ? AND ?
  `;
  const opRes = await db.select<{ total: number }[]>(opQuery, [from, to]);

  // Cash In/Out from cash accounts
  const cashQuery = `
    SELECT COALESCE(SUM(ji.debit - ji.credit), 0) as total
    FROM journal_items ji
    JOIN accounts a ON ji.account_id = a.id
    JOIN journal_entries je ON ji.journal_entry_id = je.id
    WHERE a.code IN ('1001', '1002')
    AND je.date BETWEEN ? AND ?
  `;
  const cashRes = await db.select<{ total: number }[]>(cashQuery, [from, to]);

  const operating = opRes[0]?.total || 0;
  const net = cashRes[0]?.total || 0;

  return {
    operating,
    investing: 0, // No investing activities yet (future: asset purchases)
    financing: net - operating,
    net,
  };
};

export const getVATReport = async (from: string, to: string): Promise<{
  outputVAT: number;
  inputVAT: number;
  netVAT: number;
  rows: any[];
}> => {
  const db = await getDb();

  // Output VAT: credit side of VAT Payable from customer invoices
  const outputQuery = `
    SELECT COALESCE(SUM(tax_amount), 0) as total
    FROM invoices
    WHERE type = 'CUSTOMER' AND status IN ('POSTED', 'PAID')
    AND issue_date BETWEEN ? AND ?
  `;
  const inputQuery = `
    SELECT COALESCE(SUM(tax_amount), 0) as total
    FROM invoices
    WHERE type = 'SUPPLIER' AND status IN ('POSTED', 'PAID')
    AND issue_date BETWEEN ? AND ?
  `;
  const rowQuery = `
    SELECT reference, type, issue_date, subtotal, tax_amount, total_amount, status
    FROM invoices
    WHERE status IN ('POSTED', 'PAID')
    AND issue_date BETWEEN ? AND ?
    ORDER BY issue_date ASC
  `;

  const [outRes, inRes, rows] = await Promise.all([
    db.select<{ total: number }[]>(outputQuery, [from, to]),
    db.select<{ total: number }[]>(inputQuery, [from, to]),
    db.select<any[]>(rowQuery, [from, to]),
  ]);

  const outputVAT = outRes[0]?.total || 0;
  const inputVAT = inRes[0]?.total || 0;

  return { outputVAT, inputVAT, netVAT: outputVAT - inputVAT, rows };
};

export const getAgingReport = async (type: "CUSTOMER" | "SUPPLIER"): Promise<AgingBucket[]> => {
  const db = await getDb();
  const today = new Date().toISOString().split("T")[0];
  const rows = await db.select<any[]>(
    `SELECT i.*, (c.first_name || ' ' || c.last_name) as contact_name
     FROM invoices i LEFT JOIN contacts c ON i.contact_id = c.id
     WHERE i.type = ? AND i.status IN ('POSTED', 'OVERDUE')
     ORDER BY i.due_date ASC`,
    [type]
  );

  return rows.map(r => {
    const balance = r.total_amount - r.paid_amount;
    const daysOverdue = Math.max(0, Math.floor(
      (new Date(today).getTime() - new Date(r.due_date).getTime()) / 86400000
    ));
    let bucket = "Current";
    if (daysOverdue > 90) bucket = "90+ Days";
    else if (daysOverdue > 60) bucket = "61-90 Days";
    else if (daysOverdue > 30) bucket = "31-60 Days";
    else if (daysOverdue > 0) bucket = "1-30 Days";
    return { ...r, balance, days_overdue: daysOverdue, bucket };
  });
};

// ---- Financial Periods ----

export const getFinancialPeriods = async (): Promise<FinancialPeriod[]> => {
  const db = await getDb();
  return db.select<FinancialPeriod[]>("SELECT * FROM financial_periods ORDER BY start_date DESC");
};

export const createFinancialPeriod = async (name: string, start_date: string, end_date: string): Promise<void> => {
  const db = await getDb();
  await db.execute(
    "INSERT INTO financial_periods (name, start_date, end_date) VALUES (?, ?, ?)",
    [name, start_date, end_date]
  );
};

export const closeFinancialPeriod = async (period_id: number, notes?: string): Promise<void> => {
  const db = await getDb();
  const periods = await db.select<FinancialPeriod[]>("SELECT * FROM financial_periods WHERE id = ?", [period_id]);
  if (!periods[0]) throw new Error("Period not found");
  if (periods[0].status === "CLOSED") throw new Error("Period is already closed");
  await db.execute(
    "UPDATE financial_periods SET status = 'CLOSED', closed_at = CURRENT_TIMESTAMP, closing_notes = ? WHERE id = ?",
    [notes || "", period_id]
  );
};
