-- Room Types Table
CREATE TABLE IF NOT EXISTS room_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    base_price REAL NOT NULL,
    max_occupancy INTEGER NOT NULL,
    amenities TEXT -- Store as JSON string or comma-separated
);

-- Refactor Rooms (SQLite doesn't support easy ALTER TABLE for foreign keys, so we'll adjust the logic)
-- Actually, we can add the column and just use it.
ALTER TABLE rooms ADD COLUMN room_type_id INTEGER REFERENCES room_types(id);

-- Inventory Table
CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_name TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL, -- F&B, Housekeeping, etc.
    quantity_on_hand INTEGER NOT NULL DEFAULT 0,
    reorder_level INTEGER NOT NULL DEFAULT 5
);

-- POS Menu Items
CREATE TABLE IF NOT EXISTS pos_menu (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    price REAL NOT NULL,
    inventory_item_id INTEGER REFERENCES inventory(id)
);

-- Trigger: Decrement Inventory on sale
-- Note: We link this to the transactions table where category = 'Restaurant'
CREATE TRIGGER IF NOT EXISTS decrement_stock_on_sale
AFTER INSERT ON transactions
FOR EACH ROW
WHEN NEW.category = 'Restaurant' AND EXISTS (SELECT 1 FROM pos_menu WHERE name = NEW.description AND inventory_item_id IS NOT NULL)
BEGIN
    UPDATE inventory 
    SET quantity_on_hand = quantity_on_hand - 1
    WHERE id = (SELECT inventory_item_id FROM pos_menu WHERE name = NEW.description);
END;
