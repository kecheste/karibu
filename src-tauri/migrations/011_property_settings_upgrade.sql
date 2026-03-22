-- 011_property_settings_upgrade.sql

-- 1. Enhance Property Management Tables
ALTER TABLE room_types ADD COLUMN description TEXT;
ALTER TABLE room_types ADD COLUMN active BOOLEAN DEFAULT 1;
ALTER TABLE rooms ADD COLUMN active BOOLEAN DEFAULT 1;

-- 2. User & Access Control
CREATE TABLE IF NOT EXISTS roles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT
);

CREATE TABLE IF NOT EXISTS permissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role_id INTEGER NOT NULL,
    module TEXT NOT NULL, -- e.g., 'pos', 'accounting', 'property', 'settings'
    action TEXT NOT NULL, -- e.g., 'read', 'write', 'delete', 'all'
    FOREIGN KEY (role_id) REFERENCES roles(id)
);

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name TEXT,
    role_id INTEGER,
    active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- 3. System Configuration
CREATE TABLE IF NOT EXISTS system_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    description TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. Audit & Logging
CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    action TEXT NOT NULL,
    details TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 5. Seed Default Settings & Roles
INSERT OR IGNORE INTO roles (id, name, description) VALUES (1, 'Administrator', 'Full system access');
INSERT OR IGNORE INTO roles (id, name, description) VALUES (2, 'Manager', 'Access to most modules and reports');
INSERT OR IGNORE INTO roles (id, name, description) VALUES (3, 'Receptionist', 'Front desk and guest management');
INSERT OR IGNORE INTO roles (id, name, description) VALUES (4, 'Cashier', 'POS and sales operations');

-- Default User (Admin/admin) - Password hash is mock for now
INSERT OR IGNORE INTO users (id, username, password_hash, full_name, role_id) 
VALUES (1, 'admin', '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918', 'System Administrator', 1);

-- Standard settings
INSERT OR IGNORE INTO system_settings (key, value, description) VALUES ('hotel_name', 'Karibu Hotel', 'The name of the hotel');
INSERT OR IGNORE INTO system_settings (key, value, description) VALUES ('hotel_logo', '/logo.png', 'Path to the hotel logo');
INSERT OR IGNORE INTO system_settings (key, value, description) VALUES ('hotel_tin', '0012345678', 'Tax Identification Number');
INSERT OR IGNORE INTO system_settings (key, value, description) VALUES ('vat_percent', '15.0', 'VAT percentage');
INSERT OR IGNORE INTO system_settings (key, value, description) VALUES ('currency', 'ETB', 'Local currency symbol/code');
INSERT OR IGNORE INTO system_settings (key, value, description) VALUES ('invoice_prefix', 'INV-', 'Prefix for generated invoices');
