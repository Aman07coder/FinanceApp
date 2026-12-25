-- Run once in the Neon SQL Editor for the database used by DATABASE_URL.
-- Safe to run again on an existing database with the same schema.
CREATE TABLE IF NOT EXISTS budgets (
    id serial PRIMARY KEY,
    name varchar(255) NOT NULL,
    amount varchar(20) NOT NULL,
    icon varchar(255),
    "createdBy" varchar(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS expenses (
    id serial PRIMARY KEY,
    name varchar NOT NULL,
    amount numeric NOT NULL DEFAULT 0,
    "budgetId" integer REFERENCES budgets(id),
    "createdAt" varchar NOT NULL
);

CREATE INDEX IF NOT EXISTS budgets_owner_idx ON budgets ("createdBy");
CREATE INDEX IF NOT EXISTS expenses_budget_idx ON expenses ("budgetId");
