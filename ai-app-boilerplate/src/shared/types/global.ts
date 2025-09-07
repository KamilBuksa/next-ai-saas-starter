/**
 * Global type definitions used across the application
 */

// API Response Types
export interface ApiResponse<T = any> {
  data?: T
  error?: string
  message?: string
}

export interface ApiError {
  error: string
  code?: string | number
  details?: any
}

// Pagination Types
export interface PaginationParams {
  page?: number
  limit?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface PaginatedResponse<T> {
  data: T[]
  count: number | null
  page: number
  limit: number
  hasMore: boolean
}

// User Types (extending Supabase Auth)
export interface UserProfile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  created_at: string
  updated_at: string
}

// Theme Types
export type Theme = 'light' | 'dark' | 'system'

// Loading States
export type LoadingState = 'idle' | 'loading' | 'success' | 'error'

// Generic Entity Types
export interface BaseEntity {
  id: string
  created_at: string
  updated_at: string
}

// File Upload Types
export interface FileUpload {
  file: File
  progress: number
  status: 'pending' | 'uploading' | 'success' | 'error'
  url?: string
  error?: string
}

// Notification Types
export interface Notification {
  id: string
  type: 'info' | 'success' | 'warning' | 'error'
  title: string
  message?: string
  duration?: number
  actions?: Array<{
    label: string
    action: () => void
  }>
}

// Form Types
export interface FormField {
  name: string
  label: string
  type: 'text' | 'email' | 'password' | 'number' | 'textarea' | 'select' | 'checkbox'
  required?: boolean
  placeholder?: string
  options?: Array<{ value: string; label: string }>
  validation?: {
    min?: number
    max?: number
    pattern?: RegExp
    custom?: (value: any) => boolean | string
  }
}

// Analytics Types
export interface AnalyticsEvent {
  name: string
  properties?: Record<string, any>
  timestamp?: Date
  user_id?: string
  session_id?: string
}

// Search Types
export interface SearchResult<T = any> {
  item: T
  score: number
  highlights?: string[]
}

export interface SearchResponse<T = any> {
  results: SearchResult<T>[]
  total: number
  query: string
  took: number
}

// Utility Types
export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>
export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>

// Environment Types
export type Environment = 'development' | 'staging' | 'production'