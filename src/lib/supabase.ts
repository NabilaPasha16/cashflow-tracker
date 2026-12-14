import { createClient } from '@supabase/supabase-js'
import type { Session } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

let anonymousSignInPromise: Promise<Session> | null = null

export async function ensureAnonymousSession(): Promise<Session> {
  if (!supabase) throw new Error('Konfigurasi Supabase belum lengkap.')

  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  if (data.session) return data.session

  if (!anonymousSignInPromise) {
    anonymousSignInPromise = supabase.auth.signInAnonymously().then(({ data: signInData, error: signInError }) => {
      if (signInError) throw signInError
      if (!signInData.session) throw new Error('Supabase tidak mengembalikan sesi tamu.')
      return signInData.session
    }).finally(() => {
      anonymousSignInPromise = null
    })
  }

  return anonymousSignInPromise
}