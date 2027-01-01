export type UserRole = 'CR' | 'STUDENT'
export type StudentGender = 'M' | 'F'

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
  boys_total: number
  boys_paid: number
  girls_total: number
  girls_paid: number
  extra_funds: number
  total_spent: number
  remaining_funds: number
}

export type FundTransactionType = 'EXPENSE' | 'FUND'

export interface FundTransaction {
  id: string
  entry_type: FundTransactionType
  title: string
  amount: number
  created_by: string
  created_at: string
}

export interface StudentRecord {
  student_id: string
  roll_no: string
  email: string
  name: string | null
  gender: StudentGender
  has_paid: boolean
  amount_paid: number
  updated_at: string
}

export type PaymentFilter = 'ALL' | 'PAID' | 'UNPAID'
export type GenderFilter = 'ALL' | StudentGender
export type AmountFilter = 'ALL' | number

export type AuthStatus =
  | 'loading'
  | 'unauthenticated'
  | 'access_denied'
  | 'authenticated'
