-- Upgrade POS Menu and Sale Items for production readiness
-- 1. Enhance pos_menu with accounting and tax fields
ALTER TABLE pos_menu ADD COLUMN category TEXT CHECK(category IN ('Food', 'Beverage')) DEFAULT 'Food';
ALTER TABLE pos_menu ADD COLUMN tax_inclusive BOOLEAN DEFAULT 0;
ALTER TABLE pos_menu ADD COLUMN stock_account_id INTEGER REFERENCES accounts(id);
ALTER TABLE pos_menu ADD COLUMN revenue_account_id INTEGER REFERENCES accounts(id);
ALTER TABLE pos_menu ADD COLUMN VAT_percent REAL DEFAULT 15.0;
ALTER TABLE pos_menu ADD COLUMN active BOOLEAN DEFAULT 1;
ALTER TABLE pos_menu ADD COLUMN created_at DATETIME DEFAULT CURRENT_TIMESTAMP;

-- 2. Update sale_items to track tax per item
ALTER TABLE sale_items ADD COLUMN tax_amount REAL DEFAULT 0;

-- 3. Update existing pos_menu items with default revenue account if possible
-- In Ethiopia, 4002 is usually F&B Revenue based on previous seeds.
UPDATE pos_menu SET revenue_account_id = (SELECT id FROM accounts WHERE code = '4002' LIMIT 1) WHERE revenue_account_id IS NULL;
UPDATE pos_menu SET stock_account_id = (SELECT id FROM accounts WHERE code = '1200' LIMIT 1) WHERE stock_account_id IS NULL;
