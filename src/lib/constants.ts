export const APP_TITLE = 'T5 Tales'
export const APP_SUBTITLE = 'An N23 Story'
export const APP_FULL_NAME = 'T5 Tales - An N23 Story'

export const ALLOWED_DOMAIN = 'rguktn.ac.in'
/**
 * Accepts 7-char RGUKT Nuzvid student IDs (e.g. n23xxxx and whitelisted N22 member N220456).
 * Strict T5 class access is enforced server-side against the `students` whitelist table.
 */
export const STUDENT_EMAIL_REGEX = /^n\d{6}@rguktn\.ac\.in$/i
export const STUDENT_ID_LENGTH = 7

export const CR_STUDENT_ID = 'N230121'
export const CR_EMAIL = 'n230121@rguktn.ac.in'

export const FUND_VIEWER_STUDENT_ID = 'N230649'
export const FUND_VIEWER_EMAIL = 'n230649@rguktn.ac.in'

export const CONTRIBUTION_AMOUNT_INR = 100
export const PRESET_AMOUNTS = [100, 40, 20] as const

/** Roll numbers of boys in T5 class (remaining students are girls). */
export const BOY_ROLL_NUMBERS = new Set<string>([
  '4',
  '7',
  '12',
  '14',
  '22',
  '30',
  '31',
  '32',
  '36',
  '54',
  '55',
  '56',
  '58',
  '59',
])

/**
 * Event date/time in IST (UTC+05:30).
 * January 1, 2027 · 4:00 PM – 6:00 PM IST
 */
export const EVENT_DATE_LABEL = 'January 1, 2027'
export const EVENT_TIME_LABEL = '4:00 PM – 6:00 PM IST'
export const EVENT_START_ISO = '2027-01-01T16:00:00+05:30'
export const EVENT_END_ISO = '2027-01-01T18:00:00+05:30'

export const ACCESS_DENIED_MESSAGE =
  'Access Restricted: This portal is strictly for T5 class (N23) members.'

export interface ScheduleItem {
  id: string
  time: string
  title: string
  location: string
  description: string
  accent: 'gold' | 'cyan' | 'violet'
}

export const EVENT_SCHEDULE: ScheduleItem[] = [
  {
    id: 'photoshoot',
    time: '4:00 PM – 6:00 PM',
    title: 'Class Photo Shoot',
    location: 'Campus Grounds',
    description: 'Golden-hour portraits, candid squad clicks, and our official N23 T5 frame.',
    accent: 'gold',
  },
  {
    id: 'cake',
    time: 'Post-Shoot',
    title: 'Cake Cutting',
    location: 'University Food Court (FC)',
    description: 'Gather around to ring in the New Year together with a celebratory toast.',
    accent: 'cyan',
  },
  {
    id: 'dinner',
    time: 'Finale',
    title: 'Dinner Together',
    location: 'University Food Court (FC)',
    description: 'Good food, laughs, and late-evening memories to wrap up the day.',
    accent: 'violet',
  },
]
