-- Daily Closing & Cash Reconciliation
CREATE TABLE IF NOT EXISTS daily_closings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL UNIQUE, -- YYYY-MM-DD
    opening_balance REAL NOT NULL DEFAULT 0.0,
    total_sales REAL NOT NULL DEFAULT 0.0,
    expected_cash REAL NOT NULL DEFAULT 0.0,
    actual_cash REAL NOT NULL DEFAULT 0.0,
    difference REAL NOT NULL DEFAULT 0.0,
    status TEXT NOT NULL DEFAULT 'OPEN', -- OPEN, CLOSED
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
