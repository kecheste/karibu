import { getDb } from "../lib/db";

export interface RoomType {
  id: number;
  name: string;
  description: string;
  max_occupancy: number;
  base_price: number;
  amenities: string;
  active: boolean;
}

export interface Room {
  id: number;
  number: string;
  room_type_id: number;
  floor: number;
  status: "Clean" | "Dirty" | "Out of Order" | "Occupied";
  price: number;
  active: boolean;
  type_name?: string;
}

export const getRoomTypes = async (onlyActive = false): Promise<RoomType[]> => {
  const db = await getDb();
  let query = "SELECT * FROM room_types";
  if (onlyActive) query += " WHERE active = 1";
  return db.select<RoomType[]>(query);
};

export const createRoomType = async (type: Omit<RoomType, 'id' | 'active'>): Promise<number> => {
  const db = await getDb();
  const r = await db.execute(
    "INSERT INTO room_types (name, description, base_price, max_occupancy, amenities) VALUES (?, ?, ?, ?, ?)",
    [type.name, type.description, type.base_price, type.max_occupancy, type.amenities]
  );
  return r.lastInsertId;
};

export const updateRoomType = async (id: number, type: Partial<RoomType>): Promise<void> => {
  const db = await getDb();
  const fields = Object.keys(type).filter(k => k !== 'id');
  const query = `UPDATE room_types SET ${fields.map(f => `${f} = ?`).join(', ')} WHERE id = ?`;
  const params = [...fields.map(f => (type as any)[f]), id];
  await db.execute(query, params);
};

export const getRooms = async (onlyActive = false): Promise<Room[]> => {
  const db = await getDb();
  let query = "SELECT r.*, rt.name as type_name FROM rooms r LEFT JOIN room_types rt ON r.room_type_id = rt.id";
  if (onlyActive) query += " WHERE r.active = 1";
  return db.select<Room[]>(query);
};

export const createRoom = async (room: Omit<Room, 'id' | 'active' | 'status'>): Promise<number> => {
  const db = await getDb();
  const r = await db.execute(
    "INSERT INTO rooms (number, room_type_id, floor, price, status) VALUES (?, ?, ?, ?, 'Clean')",
    [room.number, room.room_type_id, room.floor, room.price]
  );
  return r.lastInsertId;
};

export const updateRoom = async (id: number, room: Partial<Room>): Promise<void> => {
  const db = await getDb();
  const fields = Object.keys(room).filter(k => k !== 'id' && k !== 'type_name');
  const query = `UPDATE rooms SET ${fields.map(f => `${f} = ?`).join(', ')} WHERE id = ?`;
  const params = [...fields.map(f => (room as any)[f]), id];
  await db.execute(query, params);
};

export const checkRoomAvailability = async (startDate: string, endDate: string): Promise<any[]> => {
  const db = await getDb();
  // Simple check: Rooms not booked in the given range
  return db.select(`
    SELECT r.*, rt.name as type_name 
    FROM rooms r 
    JOIN room_types rt ON r.room_type_id = rt.id
    WHERE r.active = 1 
    AND r.id NOT IN (
      SELECT room_id FROM bookings 
      WHERE (check_in_date < ? AND check_out_date > ?)
      AND status != 'Canceled'
    )
  `, [endDate, startDate]);
};
