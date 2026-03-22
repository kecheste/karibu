import { getDb } from "../lib/db";

export interface SystemSetting {
  key: string;
  value: string;
  description: string;
  updated_at: string;
}

export interface User {
  id: number;
  username: string;
  full_name: string;
  role_id: number;
  role_name?: string;
  active: boolean;
  created_at: string;
}

export interface Role {
  id: number;
  name: string;
  description: string;
}

export interface AuditLog {
  id: number;
  user_id?: number;
  username?: string;
  action: string;
  details: string;
  timestamp: string;
}

// Settings
export const getSettings = async (): Promise<SystemSetting[]> => {
  const db = await getDb();
  return db.select<SystemSetting[]>("SELECT * FROM system_settings");
};

export const updateSetting = async (key: string, value: string): Promise<void> => {
  const db = await getDb();
  await db.execute(
    "UPDATE system_settings SET value = ?, updated_at = CURRENT_TIMESTAMP WHERE key = ?",
    [value, key]
  );
  await logAction(1, "UPDATE_SETTING", `Updated setting ${key} to ${value}`);
};

// Users
export const getUsers = async (): Promise<User[]> => {
  const db = await getDb();
  return db.select<User[]>(`
    SELECT u.*, r.name as role_name 
    FROM users u 
    LEFT JOIN roles r ON u.role_id = r.id
  `);
};

export const createUser = async (user: Omit<User, 'id' | 'active' | 'created_at' | 'role_name'>): Promise<number> => {
  const db = await getDb();
  const r = await db.execute(
    "INSERT INTO users (username, password_hash, full_name, role_id) VALUES (?, 'MOCK_HASH', ?, ?)",
    [user.username, user.full_name, user.role_id]
  );
  await logAction(1, "CREATE_USER", `Created user ${user.username}`);
  return r.lastInsertId;
};

// Roles
export const getRoles = async (): Promise<Role[]> => {
  const db = await getDb();
  return db.select<Role[]>("SELECT * FROM roles");
};

// Audit Logs
export const logAction = async (userId: number | null, action: string, details: string): Promise<void> => {
  const db = await getDb();
  await db.execute(
    "INSERT INTO audit_logs (user_id, action, details) VALUES (?, ?, ?)",
    [userId, action, details]
  );
};

export const getAuditLogs = async (limit = 100): Promise<AuditLog[]> => {
  const db = await getDb();
  return db.select<AuditLog[]>(`
    SELECT a.*, u.username 
    FROM audit_logs a 
    LEFT JOIN users u ON a.user_id = u.id 
    ORDER BY a.timestamp DESC 
    LIMIT ?
  `, [limit]);
};
