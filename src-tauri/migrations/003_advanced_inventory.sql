-- Suppliers
CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    contact TEXT,
    tin TEXT
);

-- Stores (locations)
CREATE TABLE IF NOT EXISTS stores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL -- 'Main', 'Kitchen', 'Bar', 'Housekeeping'
);

-- Goods Receipts (GRN)
CREATE TABLE IF NOT EXISTS goods_receipts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    grn_number TEXT NOT NULL UNIQUE,
    supplier_id INTEGER REFERENCES suppliers(id),
    date_received DATETIME DEFAULT CURRENT_TIMESTAMP,
    total_value REAL DEFAULT 0,
    status TEXT DEFAULT 'Completed'
);

-- Stock Balances (store-specific tracking)
CREATE TABLE IF NOT EXISTS stock_balances (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL REFERENCES inventory(id),
    store_id INTEGER NOT NULL REFERENCES stores(id),
    quantity INTEGER NOT NULL DEFAULT 0,
    UNIQUE(item_id, store_id)
);

-- Stock Transactions Ledger
CREATE TABLE IF NOT EXISTS stock_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL REFERENCES inventory(id),
    store_id INTEGER NOT NULL REFERENCES stores(id),
    type TEXT NOT NULL, -- 'IN', 'OUT', 'TRANSFER', 'ADJUSTMENT'
    quantity INTEGER NOT NULL, -- positive means added to store, negative means removed
    reference TEXT, -- GRN-number, POS-reference, Manual-Issue
    date_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    remarks TEXT
);

-- Master Trigger: Update store-specific balances and global view when ledger changes
CREATE TRIGGER IF NOT EXISTS update_balances_after_ledger
AFTER INSERT ON stock_transactions
BEGIN
    -- Update store-specific balance (UPSERT)
    INSERT INTO stock_balances (item_id, store_id, quantity)
    VALUES (NEW.item_id, NEW.store_id, NEW.quantity)
    ON CONFLICT(item_id, store_id) DO UPDATE SET quantity = quantity + NEW.quantity;

    -- Update global inventory balance (quantity_on_hand acts as global total view)
    UPDATE inventory SET quantity_on_hand = quantity_on_hand + NEW.quantity WHERE id = NEW.item_id;
END;

-- Safely drop old trigger if it exists
DROP TRIGGER IF EXISTS decrement_stock_on_sale;

-- Create ledger-first trigger for POS
CREATE TRIGGER IF NOT EXISTS log_pos_sale_in_ledger
AFTER INSERT ON transactions
FOR EACH ROW
WHEN NEW.category = 'Restaurant' AND EXISTS (SELECT 1 FROM pos_menu WHERE name = NEW.description AND inventory_item_id IS NOT NULL)
BEGIN
    INSERT INTO stock_transactions (item_id, store_id, type, quantity, reference, remarks)
    VALUES (
        (SELECT inventory_item_id FROM pos_menu WHERE name = NEW.description),
        COALESCE((SELECT id FROM stores WHERE type = 'Bar' LIMIT 1), (SELECT id FROM stores LIMIT 1)),
        'OUT',
        -1,
        'POS Sale',
        'Auto-deducted from POS'
    );
END;
