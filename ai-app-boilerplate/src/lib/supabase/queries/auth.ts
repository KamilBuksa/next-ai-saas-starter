import type { SupabaseClient } from '../client'
import type { Database } from '../database.types'

type Tables = Database['public']['Tables']
type ProfileRow = Tables['profiles']['Row']
type ProfileInsert = Tables['profiles']['Insert']
type ProfileUpdate = Tables['profiles']['Update']

/**
 * User profile and authentication operations
 */
export class AuthQueries {
  constructor(private supabase: SupabaseClient) {}

  /**
   * Get current user profile
   */
  async getCurrentUser(): Promise<ProfileRow | null> {
    const { data: { user } } = await this.supabase.auth.getUser()
    
    if (!user) {
      return null
    }

    const { data, error } = await this.supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return null // Profile not found
      }
      throw new Error(`Failed to get user profile: ${error.message}`)
    }

    return data
  }

  /**
   * Create or update user profile
   */
  async upsertProfile(profile: ProfileInsert): Promise<ProfileRow> {
    const { data, error } = await this.supabase
      .from('profiles')
      .upsert(profile)
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to upsert profile: ${error.message}`)
    }

    return data
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, updates: ProfileUpdate): Promise<ProfileRow> {
    const { data, error } = await this.supabase
      .from('profiles')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to update profile: ${error.message}`)
    }

    return data
  }

  /**
   * Sign in with email and password
   */
  async signInWithPassword(email: string, password: string) {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      throw new Error(`Sign in failed: ${error.message}`)
    }

    return data
  }

  /**
   * Sign up with email and password
   */
  async signUp(email: string, password: string, metadata?: Record<string, any>) {
    const { data, error } = await this.supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata,
      },
    })

    if (error) {
      throw new Error(`Sign up failed: ${error.message}`)
    }

    return data
  }

  /**
   * Sign in with OAuth provider
   */
  async signInWithOAuth(provider: 'google' | 'github' | 'discord') {
    const { data, error } = await this.supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })

    if (error) {
      throw new Error(`OAuth sign in failed: ${error.message}`)
    }

    return data
  }

  /**
   * Sign out
   */
  async signOut() {
    const { error } = await this.supabase.auth.signOut()

    if (error) {
      throw new Error(`Sign out failed: ${error.message}`)
    }
  }

  /**
   * Send password reset email
   */
  async resetPassword(email: string) {
    const { error } = await this.supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    })

    if (error) {
      throw new Error(`Password reset failed: ${error.message}`)
    }
  }

  /**
   * Update user password
   */
  async updatePassword(password: string) {
    const { error } = await this.supabase.auth.updateUser({ password })

    if (error) {
      throw new Error(`Password update failed: ${error.message}`)
    }
  }

  /**
   * Subscribe to authentication state changes
   */
  onAuthStateChange(callback: (event: string, session: any) => void) {
    return this.supabase.auth.onAuthStateChange(callback)
  }
}