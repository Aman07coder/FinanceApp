import 'server-only';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema.jsx';

// Initialize only when an authenticated server action needs the database.
let db;
export function getDb() {
    if (!db) {
        if (!process.env.DATABASE_URL) {
            throw new Error('DATABASE_URL must be configured on the server.');
        }
        db = drizzle(neon(process.env.DATABASE_URL), { schema });
    }
    return db;
}
