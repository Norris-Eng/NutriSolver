-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Core Identity Table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_provider_id VARCHAR(255) UNIQUE, -- For future integration with Auth0/Firebase/Entra
    email VARCHAR(255) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Mutable Metabolic State (1-to-1 relationship with users)
CREATE TABLE IF NOT EXISTS metabolic_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    weight_kg NUMERIC(5,2) NOT NULL,
    height_cm NUMERIC(5,2) NOT NULL,
    age INTEGER NOT NULL,
    gender VARCHAR(50) NOT NULL,
    activity_multiplier NUMERIC(3,2) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. State Ledger (1-to-Many relationship with users)
CREATE TABLE IF NOT EXISTS daily_ledgers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    ledger_date DATE NOT NULL,
    consumed_calories NUMERIC(8,2) DEFAULT 0,
    consumed_protein NUMERIC(8,2) DEFAULT 0,
    consumed_fat NUMERIC(8,2) DEFAULT 0,
    remaining_meals INTEGER DEFAULT 3,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_daily_ledger UNIQUE (user_id, ledger_date)
);

-- 4. Pantry Ledger for Supply Chain Friction (1-to-Many relationship with users)
CREATE TABLE IF NOT EXISTS user_inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    usda_id VARCHAR(100) NOT NULL,
    quantity_grams NUMERIC(8,2) DEFAULT 0,
    in_stock BOOLEAN DEFAULT TRUE,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_user_item UNIQUE (user_id, usda_id)
);

-- Index for faster ledger lookups by date
CREATE INDEX idx_daily_ledgers_date ON daily_ledgers(user_id, ledger_date);
CREATE INDEX idx_user_inventory_stock ON user_inventory(user_id, in_stock);
