
import { neon } from '@neondatabase/serverless';
import { NextRequest, NextResponse } from 'next/server';

// This is a workaround to make sure the env var is read at runtime
const getDbUrl = () => process.env.DATABASE_URL;

async function getDbClient() {
    const dbUrl = getDbUrl();
    if (!dbUrl) {
        throw new Error("DATABASE_URL is not set.");
    }
    return neon(dbUrl);
}

async function getCount() {
  const sql = await getDbClient();
  try {
    const result = await sql`SELECT COUNT(*) as count FROM signups`;
    return parseInt(result[0].count as string, 10);
  } catch (e) {
      // If the table doesn't exist, create it.
      if (e instanceof Error && e.message.includes('does not exist')) {
          console.log("Signups table not found, creating it...");
          await sql`CREATE TABLE signups (id SERIAL PRIMARY KEY, email VARCHAR(255) NOT NULL UNIQUE, created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP);`;
          return 0;
      }
      throw e;
  }
}

export async function GET(request: NextRequest) {
  try {
    const count = await getCount();
    return NextResponse.json({ count });
  } catch (error) {
    console.error('Failed to fetch signup count:', error);
    // Use a unique error code or message for easier debugging
    return NextResponse.json({ error: 'DATABASE_ERROR: Failed to fetch signup count' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const sql = await getDbClient();
  try {
    const { email } = await request.json();

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json({ error: 'A valid email is required' }, { status: 400 });
    }

    await sql`INSERT INTO signups (email) VALUES (${email}) ON CONFLICT (email) DO NOTHING`;

    const count = await getCount();

    return NextResponse.json({ count });
  } catch (error: any) {
    console.error('Failed to add email to waitlist:', error);
    if (error.message.includes('duplicate key value violates unique constraint')) {
        return NextResponse.json({ error: 'Email already on the waitlist' }, { status: 409 });
    }
    return NextResponse.json({ error: 'DATABASE_ERROR: Failed to add email to waitlist' }, { status: 500 });
  }
}
