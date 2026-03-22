-- Rooms Table
CREATE TABLE IF NOT EXISTS rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    number TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL, -- Single, Double, Suite
    status TEXT NOT NULL DEFAULT 'Clean', -- Clean, Dirty, Out of Order, Occupied
    floor INTEGER NOT NULL,
    price REAL NOT NULL
);

-- Guests Table
CREATE TABLE IF NOT EXISTS guests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    id_number TEXT UNIQUE, -- Passport/ID
    nationality TEXT,
    phone TEXT,
    email TEXT
);

-- Bookings Table
CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guest_id INTEGER NOT NULL,
    room_id INTEGER NOT NULL,
    check_in_date TEXT NOT NULL,
    check_out_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Confirmed', -- Confirmed, Checked-In, Checked-Out, Canceled
    FOREIGN KEY (guest_id) REFERENCES guests(id),
    FOREIGN KEY (room_id) REFERENCES rooms(id)
);

-- Folios Table (Financial container for a booking)
CREATE TABLE IF NOT EXISTS folios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER NOT NULL,
    total_amount REAL DEFAULT 0,
    tax_amount REAL DEFAULT 0,
    paid_status TEXT DEFAULT 'Unpaid',
    FOREIGN KEY (booking_id) REFERENCES bookings(id)
);

-- Transactions Table (Specific charges)
CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    folio_id INTEGER NOT NULL,
    description TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT NOT NULL, -- Room, Restaurant, Laundry
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (folio_id) REFERENCES folios(id)
);
