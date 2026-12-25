import { databaseStatus } from '@/utils/dbConfig';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
    let database = 'unavailable';
    try {
        database = await databaseStatus();
    } catch {
        // Report status only. Secrets and underlying errors stay on the server.
    }
    return Response.json(
        { status: database === 'ready' ? 'ok' : 'not_ready', database },
        { status: database === 'ready' ? 200 : 503, headers: { 'Cache-Control': 'no-store' } }
    );
}
