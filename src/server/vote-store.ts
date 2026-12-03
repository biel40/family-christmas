import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createClient, type Client, type Row } from '@libsql/client';
import { isFamilyMember, type Vote } from '../lib/votes';

let clientPromise: Promise<Client> | undefined;

function getEnv(key: string): string | undefined {
  return process.env[key] || (import.meta.env as Record<string, string | undefined> | undefined)?.[key] || undefined;
}

function createDatabaseClient(): Client {
  const remoteUrl = getEnv('TURSO_DATABASE_URL');
  if (remoteUrl) {
    return createClient({
      url: remoteUrl,
      authToken: getEnv('TURSO_AUTH_TOKEN'),
    });
  }

  const defaultPath = process.env.VERCEL ? '/tmp/family-christmas.sqlite' : '.data/demo.sqlite';
  const file = resolve(getEnv('CHRISTMAS_DB_PATH') ?? defaultPath);
  mkdirSync(dirname(file), { recursive: true });
  return createClient({ url: pathToFileURL(file).href });
}

async function database(): Promise<Client> {
  if (!clientPromise) {
    clientPromise = (async () => {
      const client = createDatabaseClient();
      await client.execute(`
        CREATE TABLE IF NOT EXISTS votes (
          person_id TEXT PRIMARY KEY NOT NULL,
          date_ids TEXT NOT NULL
        )
      `);
      return client;
    })().catch((error) => {
      clientPromise = undefined;
      throw error;
    });
  }
  return clientPromise;
}

function fromRow(row: Row): Vote {
  return {
    personId: String(row.person_id),
    dateIds: JSON.parse(String(row.date_ids)),
  };
}

export async function getVote(personId: string): Promise<Vote | null> {
  const db = await database();
  const result = await db.execute({
    sql: 'SELECT person_id, date_ids FROM votes WHERE person_id = ?',
    args: [personId],
  });
  const row = result.rows[0];
  return row ? fromRow(row) : null;
}

export async function listVotes(): Promise<Vote[]> {
  const db = await database();
  const result = await db.execute('SELECT person_id, date_ids FROM votes');
  return result.rows
    .filter((row) => isFamilyMember(row.person_id))
    .map(fromRow);
}

export async function saveVote(vote: Vote): Promise<Vote> {
  const db = await database();
  await db.execute({
    sql: `
      INSERT INTO votes (person_id, date_ids) VALUES (?, ?)
      ON CONFLICT (person_id) DO UPDATE SET date_ids = excluded.date_ids
    `,
    args: [vote.personId, JSON.stringify(vote.dateIds)],
  });
  return vote;
}
