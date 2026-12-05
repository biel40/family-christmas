import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createClient, type Client, type Row } from '@libsql/client';
import { isFamilyMember, isMenuId, type Vote } from '../lib/votes';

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

async function hasMenuColumn(client: Client): Promise<boolean> {
  const { rows } = await client.execute('PRAGMA table_info(votes)');
  return rows.some(({ name }) => name === 'menu_id');
}

async function database(): Promise<Client> {
  if (!clientPromise) {
    clientPromise = (async () => {
      const client = createDatabaseClient();
      await client.execute(`
        CREATE TABLE IF NOT EXISTS votes (
          person_id TEXT PRIMARY KEY NOT NULL,
          date_ids TEXT NOT NULL,
          menu_id TEXT
        )
      `);
      if (!(await hasMenuColumn(client))) {
        try {
          await client.execute('ALTER TABLE votes ADD COLUMN menu_id TEXT');
        } catch (error) {
          // Another instance may have already migrated the table.
          if (!(await hasMenuColumn(client))) throw error;
        }
      }
      return client;
    })().catch((error) => {
      clientPromise = undefined;
      throw error;
    });
  }
  return clientPromise;
}

function fromRow(row: Row): Vote | null {
  const personId = String(row.person_id);
  const dateIds = JSON.parse(String(row.date_ids)) as string[] | null;
  const menuId = isMenuId(row.menu_id) ? row.menu_id : undefined;
  if (dateIds !== null) return menuId ? { personId, dateIds, menuId } : { personId, dateIds };
  return menuId ? { personId, menuId } : null;
}

export async function getVote(personId: string): Promise<Vote | null> {
  const db = await database();
  const result = await db.execute({
    sql: 'SELECT person_id, date_ids, menu_id FROM votes WHERE person_id = ?',
    args: [personId],
  });
  const row = result.rows[0];
  return row ? fromRow(row) : null;
}

export async function listVotes(): Promise<Vote[]> {
  const db = await database();
  const result = await db.execute('SELECT person_id, date_ids, menu_id FROM votes');
  return result.rows
    .filter((row) => isFamilyMember(row.person_id))
    .map(fromRow)
    .filter((vote) => vote !== null);
}

export async function saveVote(vote: Vote): Promise<Vote> {
  const db = await database();
  const { rows } = await db.execute({
    sql: `
      INSERT INTO votes (person_id, date_ids, menu_id) VALUES (?, ?, ?)
      ON CONFLICT (person_id) DO UPDATE SET
        date_ids = COALESCE(NULLIF(excluded.date_ids, 'null'), votes.date_ids),
        menu_id = COALESCE(excluded.menu_id, votes.menu_id)
      RETURNING person_id, date_ids, menu_id
    `,
    // JSON null preserves the existing NOT NULL column and distinguishes an absent vote from [].
    args: [vote.personId, JSON.stringify(vote.dateIds ?? null), vote.menuId ?? null],
  });
  const saved = fromRow(rows[0]);
  if (!saved) throw new Error('The saved row has no vote.');
  return saved;
}
