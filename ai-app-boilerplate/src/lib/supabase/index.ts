// Supabase Library Public API
// This file exports all public interfaces from the Supabase library

// Clients
export { supabase } from './client'
export { createServerSupabaseClient, createServiceSupabaseClient } from './server'

// Types
export type { Database } from './database.types'
export type { SupabaseClient } from './client'
export type { ServerSupabaseClient } from './server'

// Queries
export { ChatQueries } from './queries/chat'
export { AuthQueries } from './queries/auth'

// Utility functions
export { createSupabaseQueries } from './utils'