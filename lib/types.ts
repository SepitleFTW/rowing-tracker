export interface Athlete {
  id: string
  name: string
  school: string
  age_group: 'Junior' | 'Open'
  gender: 'M' | 'F'
  pin?: string
  created_at: string
}

export interface Session {
  id: string
  athlete_id: string
  session_type: 'erg' | 'water'
  distance_m: number
  time_seconds: number
  split_seconds: number
  spm: number
  avg_hr?: number | null
  max_hr?: number | null
  rpe?: number | null
  notes?: string | null
  photo_url?: string | null
  ai_extracted: boolean
  created_at: string
  athletes?: Athlete
}

export interface PersonalBest {
  athlete_id: string
  distance_m: number
  time_seconds: number
  session_id: string
  created_at: string
}

export interface ExtractedSessionData {
  distance_m: number | null
  time: string | null
  split: string | null
  spm: number | null
  confidence: 'high' | 'medium' | 'low'
}

export type ConfidenceLevel = 'high' | 'medium' | 'low' | null

export interface FieldConfidences {
  distance_m: ConfidenceLevel
  time: ConfidenceLevel
  split: ConfidenceLevel
  spm: ConfidenceLevel
}

export const PB_DISTANCES = [2000, 5000, 6000] as const
export type PBDistance = (typeof PB_DISTANCES)[number]
