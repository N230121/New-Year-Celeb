import {
  ALLOWED_DOMAIN,
  CR_EMAIL,
  CR_STUDENT_ID,
  FUND_VIEWER_EMAIL,
  FUND_VIEWER_STUDENT_ID,
  STUDENT_EMAIL_REGEX,
  STUDENT_ID_LENGTH,
} from './constants'
import type { UserRole } from '../types/app'

export function normalizeEmail(email: string | null | undefined): string {
  return (email ?? '').trim().toLowerCase()
}

export function isAllowedUniversityEmail(email: string | null | undefined): boolean {
  const normalized = normalizeEmail(email)
  if (!normalized.endsWith(`@${ALLOWED_DOMAIN}`)) return false
  return STUDENT_EMAIL_REGEX.test(normalized)
}

/**
 * Extracts the first 7 characters before '@' and uppercases them
 * (e.g. 'n230121@rguktn.ac.in' -> 'N230121').
 */
export function extractStudentId(email: string | null | undefined): string | null {
  const normalized = normalizeEmail(email)
  if (!isAllowedUniversityEmail(normalized)) return null
  const localPart = normalized.split('@')[0] ?? ''
  if (localPart.length < STUDENT_ID_LENGTH) return null
  return localPart.slice(0, STUDENT_ID_LENGTH).toUpperCase()
}

/**
 * Strict RBAC:
 * - ONLY N230121 (n230121@rguktn.ac.in) receives CR role (edit + expenditure).
 * - ONLY N230649 (n230649@rguktn.ac.in) receives VIEWER role (read-only funds list).
 */
export function resolveUserRole(studentId: string, email: string): UserRole {
  const normalizedEmail = normalizeEmail(email)
  const normalizedId = studentId.trim().toUpperCase()
  if (normalizedId === CR_STUDENT_ID && normalizedEmail === CR_EMAIL) {
    return 'CR'
  }
  if (normalizedId === FUND_VIEWER_STUDENT_ID && normalizedEmail === FUND_VIEWER_EMAIL) {
    return 'VIEWER'
  }
  return 'STUDENT'
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}
