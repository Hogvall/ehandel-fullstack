ALTER TABLE users MODIFY email VARCHAR(150) NULL;
ALTER TABLE users ADD COLUMN github_id BIGINT NULL;
ALTER TABLE users ADD UNIQUE INDEX uq_users_github_id (github_id);
UPDATE users SET role = 'customer' WHERE role = 'admin' AND github_id IS NULL;
