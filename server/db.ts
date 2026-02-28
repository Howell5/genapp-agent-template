import { DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'

const DB_PATH = join(process.cwd(), 'data.db')

const db = new DatabaseSync(DB_PATH, {
  enableForeignKeyConstraints: true,
})

// Enable WAL mode for better concurrent performance
db.exec('PRAGMA journal_mode = WAL')

export default db
