-- Rename guests to contacts natively
ALTER TABLE guests RENAME TO contacts;

-- Enhance Contacts with required fields
ALTER TABLE contacts ADD COLUMN type TEXT DEFAULT 'GUEST'; -- GUEST, CUSTOMER, SUPPLIER, COMPANY
ALTER TABLE contacts ADD COLUMN first_name TEXT;
ALTER TABLE contacts ADD COLUMN last_name TEXT;
ALTER TABLE contacts ADD COLUMN id_type TEXT;
ALTER TABLE contacts ADD COLUMN address TEXT;
ALTER TABLE contacts ADD COLUMN created_at TEXT DEFAULT CURRENT_TIMESTAMP;

-- Migrate pre-existing names gracefully
UPDATE contacts SET first_name = name, last_name = '', type = 'GUEST';

-- Separate chronological stay/history
CREATE TABLE IF NOT EXISTS guest_stays (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    contact_id INTEGER NOT NULL,
    room_number TEXT,
    check_in_date TEXT NOT NULL,
    check_out_date TEXT NOT NULL,
    status TEXT DEFAULT 'CHECKED_IN',
    FOREIGN KEY(contact_id) REFERENCES contacts(id)
);
