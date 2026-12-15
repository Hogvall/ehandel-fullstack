ALTER TABLE users MODIFY password_hash VARCHAR(255) NULL;
ALTER TABLE users ADD COLUMN google_sub VARCHAR(255) NULL;
ALTER TABLE users ADD UNIQUE INDEX uq_users_google_sub (google_sub);
