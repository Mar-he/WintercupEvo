import { dbService } from '../services/database'

let initialized: Promise<void> | null = null

export async function ensureDb() {
  if (!initialized) {
    initialized = dbService.initialize()
  }
  await initialized
  return dbService
}
