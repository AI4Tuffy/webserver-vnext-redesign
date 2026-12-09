import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { backendRoot } from '../src/config.mjs'
import { parseCookies } from '../src/middleware/auth.mjs'
import {
  formatUtc8Date,
  generateInviteToken,
  hashPassword,
  normalizeFlag,
  sha256Hex,
  verifyPassword,
} from '../src/security.mjs'

test('password hashing uses scrypt with per-password salt and verifies accurately', () => {
  const h1 = hashPassword('CoursePass123!')
  const h2 = hashPassword('CoursePass123!')
  assert.notEqual(h1, h2)
  assert.equal(verifyPassword('CoursePass123!', h1), true)
  assert.equal(verifyPassword('WrongPass', h1), false)
  assert.equal(verifyPassword('CoursePass123!', 'invalid-hash'), false)
})

test('seeded demo password hash verifies against yinyu-demo', () => {
  const seedSql = readFileSync(join(backendRoot, 'sql', 'seed.sql'), 'utf8')
  const match = seedSql.match(/scrypt\$a1b2c3d4e5f60718293a4b5c6d7e8f90\$[0-9a-f]+/)
  assert.ok(match, 'expected seeded hash for yinyu-demo')
  assert.equal(verifyPassword('yinyu-demo', match[0]), true)
  assert.equal(verifyPassword('wrong-password', match[0]), false)
})

test('flag normalization trims whitespace and ignores case', () => {
  assert.equal(normalizeFlag('  YINYU{D69} \n'), 'yinyu{d69}')
  assert.equal(normalizeFlag('yinyu{d69}'), 'yinyu{d69}')
})

test('cookie parser extracts yinyu_session cleanly', () => {
  const cookies = parseCookies('foo=1; yinyu_session=abc123def; bar=hello%20world')
  assert.equal(cookies.get('yinyu_session'), 'abc123def')
  assert.equal(cookies.get('bar'), 'hello world')
})

test('invite token, sha256, and UTC+8 date formatting behave deterministically', () => {
  assert.match(generateInviteToken(), /^YY-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/)
  assert.equal(sha256Hex('abc').length, 64)
  // 2026-12-09T17:00:00Z = 2026-12-10 01:00:00 UTC+8
  assert.equal(formatUtc8Date(Date.parse('2026-12-09T17:00:00Z')), '2026-12-10')
})

test('schema.sql, seed.sql, and CSV attachments all exist', () => {
  assert.equal(existsSync(join(backendRoot, 'sql', 'schema.sql')), true)
  assert.equal(existsSync(join(backendRoot, 'sql', 'seed.sql')), true)
  for (const csv of ['route-postcards.csv', 'sample-trace-4ms.csv', 'gallery-observations.csv']) {
    assert.equal(existsSync(join(backendRoot, 'assets', 'attachments', csv)), true, `missing ${csv}`)
  }
})
