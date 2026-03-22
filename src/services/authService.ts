import { getDb } from "../lib/db";
import { logAction } from "./settingsService";

export interface AuthUser {
  id: number;
  username: string;
  full_name: string;
  role_id: number;
  role_name?: string;
}

export const login = async (username: string, passwordHash: string): Promise<AuthUser | null> => {
  const db = await getDb();
  
  // In a real app, we would hash the password here and compare. 
  // For this implementation, we assume the UI passes a hash or we compare directly for the demo.
  // The seeded admin password hash is '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918' (which is 'admin')
  
  const users = await db.select<any[]>(`
    SELECT u.*, r.name as role_name 
    FROM users u 
    LEFT JOIN roles r ON u.role_id = r.id
    WHERE u.username = ? AND u.password_hash = ? AND u.active = 1
  `, [username, passwordHash]);

  if (users.length > 0) {
    const user = users[0];
    const authUser: AuthUser = {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      role_id: user.role_id,
      role_name: user.role_name
    };

    // Store session in DB
    await db.execute(
      "UPDATE system_settings SET value = ?, updated_at = CURRENT_TIMESTAMP WHERE key = 'current_user_id'",
      [user.id.toString()]
    );
    await db.execute(
      "UPDATE system_settings SET value = CURRENT_TIMESTAMP WHERE key = 'auth_last_login'"
    );

    await logAction(user.id, "USER_LOGIN", `User ${username} logged in successfully`);
    return authUser;
  }

  await logAction(null, "LOGIN_FAILED", `Failed login attempt for username: ${username}`);
  return null;
};

export const logout = async (userId: number): Promise<void> => {
  const db = await getDb();
  await db.execute(
    "UPDATE system_settings SET value = '' WHERE key = 'current_user_id'"
  );
  await logAction(userId, "USER_LOGOUT", "User logged out");
};

export const getPersistedSession = async (): Promise<AuthUser | null> => {
  const db = await getDb();
  const settings = await db.select<any[]>(
    "SELECT value FROM system_settings WHERE key = 'current_user_id'"
  );

  if (settings.length > 0 && settings[0].value) {
    const userId = parseInt(settings[0].value);
    const users = await db.select<any[]>(`
      SELECT u.*, r.name as role_name 
      FROM users u 
      LEFT JOIN roles r ON u.role_id = r.id
      WHERE u.id = ? AND u.active = 1
    `, [userId]);

    if (users.length > 0) {
      const user = users[0];
      return {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        role_id: user.role_id,
        role_name: user.role_name
      };
    }
  }
  return null;
};
