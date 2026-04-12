import { config as loadDotenv } from 'dotenv'
import { existsSync } from 'node:fs'
import path from 'node:path'

/** Load `.env` from `backend/` first, then repo root (monorepo). Later files do not override existing vars. */
function loadEnvFiles(): void {
  const paths = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '..', '.env'),
  ]
  for (const p of paths) {
    if (existsSync(p)) {
      loadDotenv({ path: p })
    }
  }
}
loadEnvFiles()

function required(name: string, value: string | undefined): string {
  if (value == null || value === '') {
    throw new Error(`Missing required env var: ${name}`)
  }
  return value
}

const nodeEnv = process.env.NODE_ENV ?? 'development'
const isProd = nodeEnv === 'production'

export const config = {
  nodeEnv,
  isProd,
  port: parseInt(process.env.PORT ?? process.env.API_PORT ?? '4000', 10),
  databaseUrl: required('DATABASE_URL', process.env.DATABASE_URL),
  jwtSecret: isProd
    ? required('JWT_SECRET', process.env.JWT_SECRET)
    : (process.env.JWT_SECRET ?? 'dev-only-change-in-production'),
  jwtExpiresIn: '24h' as const,
  bcryptRounds: Math.max(12, parseInt(process.env.BCRYPT_ROUNDS ?? '12', 10)),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
}
