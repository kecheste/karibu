-- POS Sales Tables
CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_number TEXT NOT NULL UNIQUE,
    total_amount REAL NOT NULL,
    tax_amount REAL NOT NULL,
    discount_amount REAL DEFAULT 0,
    payment_method TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'COMPLETED', -- COMPLETED, VOIDED
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- POS Sale Items
CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL REFERENCES sales(id),
    pos_menu_id INTEGER NOT NULL REFERENCES pos_menu(id),
    inventory_item_id INTEGER NOT NULL REFERENCES inventory(id),
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    total_price REAL NOT NULL
);

-- Note: We intentionally DROP the old weak trigger, moving logic strictly into explicitly atomic TS/SQL transactions.
DROP TRIGGER IF EXISTS log_pos_sale_in_ledger;
