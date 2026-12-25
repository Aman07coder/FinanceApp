import 'server-only';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema.jsx';

let client;
let db;
let schemaReady;

function getClient() {
    if (!client) {
        if (!process.env.DATABASE_URL) {
            throw new Error('DATABASE_URL must be configured on the server.');
        }
        client = neon(process.env.DATABASE_URL);
    }
    return client;
}

export function getDb() {
    if (!db) db = drizzle(getClient(), { schema });
    return db;
}

// Read-only readiness check. Never returns credentials or customer records.
export async function databaseStatus() {
    const query = getClient();
    const [tables] = await query`SELECT
        to_regclass('public.budgets') IS NOT NULL AS budgets,
        to_regclass('public.expenses') IS NOT NULL AS expenses`;
    if (!tables.budgets || !tables.expenses) return 'setup_required';

    // Verify the expected schema, including quoted camel-case columns.
    await query`SELECT id, name, amount, icon, "createdBy" FROM public.budgets LIMIT 0`;
    await query`SELECT id, name, amount, "budgetId", "createdAt" FROM public.expenses LIMIT 0`;
    return 'ready';
}

// Called only after Clerk authenticates the caller. Idempotent bootstrap of
// an empty Neon database. No existing records or tables are deleted.
export async function ensureDatabaseSchema() {
    if (!schemaReady) {
        schemaReady = (async () => {
            if (await databaseStatus() === 'ready') return;
            const query = getClient();
            await query.transaction([
                query`SELECT pg_advisory_xact_lock(64185001)`,
                query`CREATE TABLE IF NOT EXISTS public.budgets (
                    id serial PRIMARY KEY, name varchar(255) NOT NULL,
                    amount varchar(20) NOT NULL, icon varchar(255),
                    "createdBy" varchar(255) NOT NULL
                )`,
                query`CREATE TABLE IF NOT EXISTS public.expenses (
                    id serial PRIMARY KEY, name varchar NOT NULL,
                    amount numeric NOT NULL DEFAULT 0,
                    "budgetId" integer REFERENCES public.budgets(id),
                    "createdAt" varchar NOT NULL
                )`,
                query`CREATE INDEX IF NOT EXISTS budgets_owner_idx ON public.budgets ("createdBy")`,
                query`CREATE INDEX IF NOT EXISTS expenses_budget_idx ON public.expenses ("budgetId")`
            ]);
            if (await databaseStatus() !== 'ready') throw new Error('Database setup required.');
        })().catch(error => {
            schemaReady = undefined;
            // Do not expose infrastructure details to browser clients.
            console.error('Database readiness check failed:', error?.code ?? 'DATABASE_UNAVAILABLE');
            throw new Error('Database is temporarily unavailable.');
        });
    }
    await schemaReady;
}
