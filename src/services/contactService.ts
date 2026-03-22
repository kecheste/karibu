import { getDb } from "../lib/db";

export interface Contact {
  id: number;
  type: string;
  name: string; // legacy support, may be overridden by first_name/last_name concatenation
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
  nationality: string;
  id_type: string;
  id_number: string;
  address: string;
  created_at: string;
}

export interface GuestStay {
  id: number;
  contact_id: number;
  room_number: string;
  check_in_date: string;
  check_out_date: string;
  status: string;
}

export const searchContacts = async (query: string): Promise<Contact[]> => {
  const db = await getDb();
  const lowerQuery = `%${query.toLowerCase()}%`;
  return db.select<Contact[]>(
    `SELECT * FROM contacts 
     WHERE first_name LIKE $1 
        OR last_name LIKE $1 
        OR name LIKE $1 
        OR phone LIKE $1 
        OR id_number LIKE $1 
     LIMIT 50`,
    [lowerQuery]
  );
};

export const getContactById = async (id: number): Promise<Contact | null> => {
    const db = await getDb();
    const results = await db.select<Contact[]>("SELECT * FROM contacts WHERE id = $1", [id]);
    return results[0] || null;
};

export const createContact = async (contact: Omit<Contact, "id" | "created_at" | "name">): Promise<number> => {
  const db = await getDb();

  // Validate uniqueness
  const existing = await db.select<Contact[]>(
    "SELECT id FROM contacts WHERE phone = $1 OR id_number = $2", 
    [contact.phone, contact.id_number]
  );
  if (existing.length > 0) throw new Error("Contact with this phone or ID already exists!");

  const result = await db.execute(
    `INSERT INTO contacts (type, name, first_name, last_name, phone, email, nationality, id_type, id_number, address) 
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [
      contact.type || 'GUEST', 
      `${contact.first_name || ''} ${contact.last_name || ''}`.trim(),
      contact.first_name, 
      contact.last_name, 
      contact.phone, 
      contact.email || '', 
      contact.nationality || '', 
      contact.id_type || '', 
      contact.id_number || '', 
      contact.address || ''
    ]
  );

  return result.lastInsertId;
};

export const createGuestStay = async (stay: Omit<GuestStay, "id" | "status">): Promise<number> => {
    const db = await getDb();
    const result = await db.execute(
        `INSERT INTO guest_stays (contact_id, room_number, check_in_date, check_out_date) VALUES ($1, $2, $3, $4)`,
        [stay.contact_id, stay.room_number, stay.check_in_date, stay.check_out_date]
    );
    return result.lastInsertId;
};

export const getGuestHistory = async (contact_id: number): Promise<GuestStay[]> => {
    const db = await getDb();
    return db.select<GuestStay[]>(
        "SELECT * FROM guest_stays WHERE contact_id = $1 ORDER BY check_in_date DESC", 
        [contact_id]
    );
};
