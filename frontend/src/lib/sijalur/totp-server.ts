import 'server-only'

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto'

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const TOTP_PERIOD_SECONDS = 30
const ENC_PREFIX = 'enc:v1:'

// In-memory brute-force protection per user_id (8 failed attempts -> 60s lock)
const attemptTracker = new Map<string, { fails: number; lockedUntil: number }>()
const MAX_ATTEMPTS = 8
const LOCK_DURATION_MS = 60_000

function getEncryptionKey(): Buffer {
  const secret = process.env.SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  if (!secret) {
    throw new Error('SESSION_SECRET belum dikonfigurasi untuk enkripsi authenticator.')
  }
  return createHash('sha256').update(`sijalur-totp:${secret}`).digest()
}

export function encodeBase32(bytes: Buffer): string {
  let out = ''
  let bits = 0
  let value = 0
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i]
    bits += 8
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(value << (5 - bits)) & 31]
  }
  return out
}

export function decodeBase32(input: string): Buffer {
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, '')
  const out: number[] = []
  let bits = 0
  let value = 0
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i])
    if (idx === -1) continue
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return Buffer.from(out)
}

export function generateTotpSecretBase32(): string {
  return encodeBase32(randomBytes(20))
}

/**
 * Encrypts a Base32 TOTP secret with AES-256-GCM before persisting in
 * `user_pegawai_authenticator.authenticator_secret`.
 */
export function encryptTotpSecret(secretBase32: string): string {
  const clean = secretBase32.toUpperCase().replace(/[^A-Z2-7]/g, '')
  const key = getEncryptionKey()
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const ciphertext = Buffer.concat([cipher.update(clean, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()
  return `${ENC_PREFIX}${iv.toString('base64url')}.${authTag.toString('base64url')}.${ciphertext.toString('base64url')}`
}

/**
 * Transparently reads BOTH encrypted (`enc:v1:...`) secrets AND plaintext Base32 secrets
 * migrated directly from legacy `pegawai_mfa.secret_base32`.
 */
export function decryptTotpSecret(storedValue: string): string {
  const trimmed = storedValue.trim()
  if (!trimmed.startsWith(ENC_PREFIX)) {
    return trimmed.toUpperCase().replace(/[^A-Z2-7]/g, '')
  }
  const rest = trimmed.slice(ENC_PREFIX.length)
  const parts = rest.split('.')
  if (parts.length !== 3) {
    throw new Error('Format secret authenticator terenkripsi tidak valid.')
  }
  const [ivStr, tagStr, dataStr] = parts
  const key = getEncryptionKey()
  const iv = Buffer.from(ivStr, 'base64url')
  const tag = Buffer.from(tagStr, 'base64url')
  const data = Buffer.from(dataStr, 'base64url')
  const decipher = createDecipheriv('aes-256-gcm', key, iv)
  decipher.setAuthTag(tag)
  const plain = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
  return plain.toUpperCase().replace(/[^A-Z2-7]/g, '')
}

export function computeTotpCodeServer(
  secretBase32: string,
  timestampMs: number = Date.now(),
  stepOffset: number = 0
): string {
  const keyBytes = decodeBase32(secretBase32)
  const counter = BigInt(Math.floor(timestampMs / 1000 / TOTP_PERIOD_SECONDS) + stepOffset)
  const counterBuf = Buffer.alloc(8)
  counterBuf.writeBigUInt64BE(counter, 0)

  const hmac = createHmac('sha1', keyBytes).update(counterBuf).digest()
  const offset = hmac[hmac.length - 1] & 0x0f
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff)

  return String(binary % 1_000_000).padStart(6, '0')
}

export function verifyTotpCodeServer(
  secretBase32: string,
  code: string,
  timestampMs: number = Date.now()
): boolean {
  const cleanCode = code.replace(/\D/g, '')
  if (cleanCode.length !== 6) return false
  const inputBuf = Buffer.from(cleanCode, 'utf8')
  for (const offset of [-1, 0, 1]) {
    const expected = computeTotpCodeServer(secretBase32, timestampMs, offset)
    const expectedBuf = Buffer.from(expected, 'utf8')
    if (expectedBuf.length === inputBuf.length && timingSafeEqual(expectedBuf, inputBuf)) {
      return true
    }
  }
  return false
}

export function checkTotpRateLimit(userId: string): { locked: boolean; error?: string } {
  const entry = attemptTracker.get(userId)
  if (!entry) return { locked: false }
  if (entry.lockedUntil > Date.now()) {
    return {
      locked: true,
      error: 'Terlalu banyak percobaan kode salah. Tunggu 1 menit lalu coba kembali.',
    }
  }
  return { locked: false }
}

export function recordTotpSuccess(userId: string): void {
  attemptTracker.delete(userId)
}

export function recordTotpFailure(userId: string): string {
  const current = attemptTracker.get(userId) ?? { fails: 0, lockedUntil: 0 }
  const nextFails = current.fails + 1
  if (nextFails >= MAX_ATTEMPTS) {
    attemptTracker.set(userId, { fails: 0, lockedUntil: Date.now() + LOCK_DURATION_MS })
    return 'Terlalu banyak kode salah (8x). Akun dikunci sementara selama 1 menit.'
  }
  attemptTracker.set(userId, { fails: nextFails, lockedUntil: 0 })
  return 'Kode 6 digit salah atau sudah kedaluwarsa. Pastikan jam HP otomatis & cek Google Authenticator.'
}
