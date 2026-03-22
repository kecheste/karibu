-- ============================================================
-- FINANCE MODULE: AR/AP Invoicing, Payments, Financial Periods
-- ============================================================

-- Invoices: Both Customer (AR) and Supplier (AP)
CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL CHECK(type IN ('CUSTOMER', 'SUPPLIER')),
    contact_id INTEGER REFERENCES contacts(id),
    reference TEXT NOT NULL UNIQUE,
    issue_date TEXT NOT NULL,
    due_date TEXT NOT NULL,
    subtotal REAL NOT NULL DEFAULT 0,
    tax_amount REAL NOT NULL DEFAULT 0,
    total_amount REAL NOT NULL DEFAULT 0,
    paid_amount REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT', 'POSTED', 'PAID', 'OVERDUE', 'CANCELLED')),
    journal_entry_id INTEGER REFERENCES journal_entries(id),
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Invoice Line Items
CREATE TABLE IF NOT EXISTS invoice_lines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    quantity REAL NOT NULL DEFAULT 1,
    unit_price REAL NOT NULL,
    tax_rate REAL NOT NULL DEFAULT 0.15,
    line_total REAL NOT NULL
);

-- Payments linked to invoices
CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_id INTEGER NOT NULL REFERENCES invoices(id),
    amount REAL NOT NULL,
    payment_date TEXT NOT NULL,
    method TEXT NOT NULL DEFAULT 'CASH' CHECK(method IN ('CASH', 'BANK', 'CHEQUE', 'MOBILE')),
    account_id INTEGER REFERENCES accounts(id),
    journal_entry_id INTEGER REFERENCES journal_entries(id),
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Financial Periods (monthly/quarterly period closings)
CREATE TABLE IF NOT EXISTS financial_periods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN', 'CLOSED')),
    closed_at DATETIME,
    closing_notes TEXT
);
