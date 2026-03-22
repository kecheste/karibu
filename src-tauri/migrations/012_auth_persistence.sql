-- 012_auth_persistence.sql

-- We will use the existing system_settings table to track the current session.
-- If the application starts and there is a 'current_user_id' in system_settings, 
-- and the user is 'active', we skip the login screen.

INSERT OR IGNORE INTO system_settings (key, value, description) 
VALUES ('current_user_id', '', 'ID of the currently logged in user for persistence');

INSERT OR IGNORE INTO system_settings (key, value, description) 
VALUES ('auth_last_login', '', 'Timestamp of the last successful login');
