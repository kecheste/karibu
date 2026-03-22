-- Chart of Accounts
CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    type TEXT NOT NULL, -- ASSET, LIABILITY, EQUITY, INCOME, EXPENSE
    parent_id INTEGER REFERENCES accounts(id)
);

-- Journals (ledgers representing specific types of transactions)
CREATE TABLE IF NOT EXISTS journals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL -- Sales, Purchase, Cash, Bank, General
);

-- Journal Entries (The transaction header)
CREATE TABLE IF NOT EXISTS journal_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    journal_id INTEGER NOT NULL REFERENCES journals(id),
    date TEXT NOT NULL, -- Stored as ISO YYYY-MM-DD
    reference TEXT, -- e.g., Invoice Number or POS Receipt ID
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Journal Items (The strict double-entry lines)
CREATE TABLE IF NOT EXISTS journal_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    journal_entry_id INTEGER NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
    account_id INTEGER NOT NULL REFERENCES accounts(id),
    debit REAL NOT NULL DEFAULT 0.0,
    credit REAL NOT NULL DEFAULT 0.0
);
