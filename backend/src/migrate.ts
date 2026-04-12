import { pool } from './db/pool.js'
import { runMigrationsDownOne, runMigrationsUp } from './db/runMigrations.js'

const cmd = process.argv[2]

async function main(): Promise<void> {
  if (cmd === 'down') {
    await runMigrationsDownOne()
  } else {
    await runMigrationsUp()
  }
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => pool.end())
