import { neon } from '@neondatabase/serverless';

// Only initialize the configured production database as part of Vercel
// deployments. Local builds and preview deployments never run DDL.
if (process.argv.includes('--vercel-production') &&
    (process.env.VERCEL !== '1' || process.env.VERCEL_ENV !== 'production')) {
    console.log('Skipping production database initialization outside Vercel production.');
    process.exit(0);
}
if (!process.env.DATABASE_URL) {
    console.log('DATABASE_URL is not configured; skipping automatic schema initialization.');
    process.exit(0);
}

try {
    const query = neon(process.env.DATABASE_URL);
    const [tables] = await query`SELECT to_regclass('public.budgets') IS NOT NULL AS budgets,
        to_regclass('public.expenses') IS NOT NULL AS expenses`;
    if (!tables.budgets || !tables.expenses) {
        await query.transaction([
            query`SELECT pg_advisory_xact_lock(64185001)`,
            query`CREATE TABLE IF NOT EXISTS public.budgets (
                id serial PRIMARY KEY, name varchar(255) NOT NULL,
                amount varchar(20) NOT NULL, icon varchar(255), "createdBy" varchar(255) NOT NULL
            )`,
            query`CREATE TABLE IF NOT EXISTS public.expenses (
                id serial PRIMARY KEY, name varchar NOT NULL, amount numeric NOT NULL DEFAULT 0,
                "budgetId" integer REFERENCES public.budgets(id), "createdAt" varchar NOT NULL
            )`,
            query`CREATE INDEX IF NOT EXISTS budgets_owner_idx ON public.budgets ("createdBy")`,
            query`CREATE INDEX IF NOT EXISTS expenses_budget_idx ON public.expenses ("budgetId")`
        ]);
    }
    await query`SELECT id, name, amount, icon, "createdBy" FROM public.budgets LIMIT 0`;
    await query`SELECT id, name, amount, "budgetId", "createdAt" FROM public.expenses LIMIT 0`;
    console.log('Database schema is ready.');
} catch (error) {
    console.error('Database initialization failed. Check the configured database role and connection.', error?.code ?? '');
    process.exitCode = 1;
}
