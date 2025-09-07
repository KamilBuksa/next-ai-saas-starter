import { supabase } from './client'
import { ChatQueries } from './queries/chat'
import { AuthQueries } from './queries/auth'
import type { SupabaseClient } from './client'

/**
 * Factory function to create all query instances
 * Provides a convenient way to access all database operations
 */
export function createSupabaseQueries(client: SupabaseClient = supabase) {
  return {
    chat: new ChatQueries(client),
    auth: new AuthQueries(client),
  }
}

/**
 * Default query instances using the default client
 */
export const queries = createSupabaseQueries()

/**
 * Utility function to handle Supabase errors consistently
 */
export function handleSupabaseError(error: any, context: string): never {
  console.error(`Supabase error in ${context}:`, error)

  // Handle specific error codes
  switch (error.code) {
    case 'PGRST116':
      throw new Error(`Resource not found in ${context}`)
    case '23505':
      throw new Error(`Duplicate entry in ${context}`)
    case '23503':
      throw new Error(`Referenced resource not found in ${context}`)
    case '42501':
      throw new Error(`Permission denied in ${context}`)
    default:
      throw new Error(`Database error in ${context}: ${error.message}`)
  }
}

/**
 * Type-safe row-level security helper
 * Ensures user can only access their own data
 */
export function enforceRLS(userId: string | undefined, resourceUserId: string): void {
  if (!userId) {
    throw new Error('Authentication required')
  }
  
  if (userId !== resourceUserId) {
    throw new Error('Access denied: insufficient permissions')
  }
}

/**
 * Pagination helper for Supabase queries
 */
export interface PaginationOptions {
  page?: number
  limit?: number
}

export interface PaginatedResult<T> {
  data: T[]
  count: number | null
  page: number
  limit: number
  hasMore: boolean
}

export function calculatePagination(options: PaginationOptions = {}) {
  const page = Math.max(1, options.page || 1)
  const limit = Math.min(100, Math.max(1, options.limit || 20))
  const from = (page - 1) * limit
  const to = from + limit - 1

  return { from, to, page, limit }
}

export function formatPaginatedResult<T>(
  data: T[],
  count: number | null,
  page: number,
  limit: number
): PaginatedResult<T> {
  const hasMore = count !== null && (page * limit) < count

  return {
    data,
    count,
    page,
    limit,
    hasMore,
  }
}