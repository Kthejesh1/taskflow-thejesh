import fs from 'node:fs'
import path from 'node:path'
import { pool } from './pool.js'

function migrationsDir(): string {
  return path.resolve(process.cwd(), 'migrations')
}

async function ensureMeta(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `)
}

function listUpFiles(): string[] {
  const dir = migrationsDir()
  if (!fs.existsSync(dir)) return []
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.up.sql'))
    .sort()
}

export async function runMigrationsUp(): Promise<void> {
  await ensureMeta()
  const applied = new Set(
    (await pool.query<{ name: string }>('SELECT name FROM schema_migrations')).rows.map(
      (r: { name: string }) => r.name,
    ),
  )
  for (const file of listUpFiles()) {
    if (applied.has(file)) continue
    const sql = fs.readFileSync(path.join(migrationsDir(), file), 'utf8')
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(sql)
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file])
      await client.query('COMMIT')
      console.error(`[migrate] applied ${file}`)
    } catch (e) {
      await client.query('ROLLBACK')
      throw e
    } finally {
      client.release()
    }
  }
}

export async function runMigrationsDownOne(): Promise<void> {
  await ensureMeta()
  const { rows } = await pool.query<{ name: string }>(
    'SELECT name FROM schema_migrations ORDER BY id DESC LIMIT 1',
  )
  const last = rows[0]
  if (!last) return
  const downName = last.name.replace('.up.sql', '.down.sql')
  const downPath = path.join(migrationsDir(), downName)
  if (!fs.existsSync(downPath)) {
    throw new Error(`Missing ${downName}`)
  }
  const sql = fs.readFileSync(downPath, 'utf8')
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query(sql)
    await client.query('DELETE FROM schema_migrations WHERE name = $1', [last.name])
    await client.query('COMMIT')
    console.error(`[migrate] reverted ${last.name}`)
  } catch (e) {
    await client.query('ROLLBACK')
    throw e
  } finally {
    client.release()
  }
}
