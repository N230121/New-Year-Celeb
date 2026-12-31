export type UserRole = 'CR' | 'STUDENT'

export interface UserProfile {
  student_id: string
  roll_no: string
  email: string
  name: string | null
  role: UserRole
}

export interface FundSummary {
  total_students: number
  paid_count: number
  total_collected: number
}

export interface StudentRecord {
  student_id: string
  roll_no: string
  email: string
  name: string | null
  has_paid: boolean
  updated_at: string
}

export type PaymentFilter = 'ALL' | 'PAID' | 'UNPAID'

export type AuthStatus =
  | 'loading'
  | 'unauthenticated'
  | 'access_denied'
  | 'authenticated'
