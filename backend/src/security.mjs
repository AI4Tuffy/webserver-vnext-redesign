import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'

const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1 }

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(String(password), salt, 64, SCRYPT_OPTIONS).toString('hex')
  return `scrypt$${salt}$${derived}`
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false
  const parts = storedHash.split('$')
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false
  const [, salt, expectedHex] = parts
  try {
    const derived = scryptSync(String(password), salt, 64, SCRYPT_OPTIONS)
    const expected = Buffer.from(expectedHex, 'hex')
    return derived.length === expected.length && timingSafeEqual(derived, expected)
  } catch {
    return false
  }
}

export function generateSessionToken() {
  return randomBytes(32).toString('hex')
}

export function generateUuid() {
  return randomUUID()
}

export function generateInviteToken() {
  const raw = randomBytes(6).toString('hex').toUpperCase()
  return `YY-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`
}

export function sha256Hex(value) {
  return createHash('sha256').update(String(value)).digest('hex')
}

export function normalizeFlag(flag) {
  return String(flag ?? '').trim().toLowerCase()
}

export function parseJson(value, fallback) {
  if (value === null || value === undefined) return fallback
  if (typeof value === 'object') return value
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

export function formatUtc8Date(timestampMs) {
  return new Date(Number(timestampMs) + 8 * 3600_000).toISOString().slice(0, 10)
}

export function toNumber(value, fallback = 0) {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}
