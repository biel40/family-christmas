import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { isFamilyMember, type Vote } from '../lib/votes';

type VoteRow = { person_id: string; date_ids: string };
let connection: DatabaseSync | undefined;

function database() {
  if (connection) return connection;

  const defaultPath = process.env.VERCEL ? '/tmp/family-christmas.sqlite' : '.data/demo.sqlite';
  const file = resolve(process.env.CHRISTMAS_DB_PATH ?? defaultPath);
  mkdirSync(dirname(file), { recursive: true });
  const opened = new DatabaseSync(file);
  try {
    opened.exec(`
      PRAGMA busy_timeout = 3000;
      CREATE TABLE IF NOT EXISTS votes (
        person_id TEXT PRIMARY KEY NOT NULL,
        date_ids TEXT NOT NULL
      ) STRICT;
    `);
  } catch (error) {
    opened.close();
    throw error;
  }
  connection = opened;
  return connection;
}

function fromRow(row: VoteRow): Vote {
  return { personId: row.person_id, dateIds: JSON.parse(row.date_ids) };
}

export async function getVote(personId: string): Promise<Vote | null> {
  const row = database().prepare('SELECT * FROM votes WHERE person_id = ?').get(personId) as VoteRow | undefined;
  return row ? fromRow(row) : null;
}

export async function listVotes(): Promise<Vote[]> {
  const rows = database().prepare('SELECT * FROM votes').all() as VoteRow[];
  return rows.filter(({ person_id }) => isFamilyMember(person_id)).map(fromRow);
}

export async function saveVote(vote: Vote): Promise<Vote> {
  database().prepare(`
    INSERT INTO votes (person_id, date_ids) VALUES (?, ?)
    ON CONFLICT (person_id) DO UPDATE SET date_ids = excluded.date_ids
  `).run(vote.personId, JSON.stringify(vote.dateIds));
  return vote;
}
