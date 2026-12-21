import QRCode from 'qrcode'
import { BPS_INFO } from '@/lib/sijalur/constants'

export const TOTP_ISSUER = `${BPS_INFO.appName} BPS Kuansing`
export const TOTP_PERIOD_SECONDS = 30

export function buildOtpAuthUri(
  accountLabel: string,
  secretBase32: string,
  issuer: string = TOTP_ISSUER
): string {
  const cleanSecret = secretBase32.toUpperCase().replace(/[^A-Z2-7]/g, '')
  const encodedIssuer = encodeURIComponent(issuer)
  const encodedAccount = encodeURIComponent(accountLabel.trim())
  return `otpauth://totp/${encodedIssuer}:${encodedAccount}?secret=${cleanSecret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=6&period=${TOTP_PERIOD_SECONDS}`
}

export function formatSecretForDisplay(secretBase32: string): string {
  const clean = secretBase32.toUpperCase().replace(/[^A-Z2-7]/g, '')
  return clean.replace(/(.{4})/g, '$1 ').trim()
}

export async function generateQrDataUrl(otpauthUri: string): Promise<string> {
  return QRCode.toDataURL(otpauthUri, {
    width: 240,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0F1B2E',
      light: '#FFFFFF',
    },
  })
}
