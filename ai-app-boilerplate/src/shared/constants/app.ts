/**
 * Application constants
 */

export const APP_NAME = 'AI App Boilerplate'
export const APP_DESCRIPTION = 'Modern AI application built with Next.js and Supabase'
export const APP_VERSION = '1.0.0'

// URLs
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
export const API_BASE_URL = `${APP_URL}/api`

// Limits
export const MAX_FILE_SIZE_MB = 10
export const MAX_MESSAGE_LENGTH = 4000
export const MAX_SESSIONS_PER_USER = 100
export const DEFAULT_PAGE_SIZE = 20

// AI Configuration
export const DEFAULT_AI_TEMPERATURE = 0.7
export const DEFAULT_MAX_TOKENS = 1024
export const STREAMING_CHUNK_SIZE = 8192

// Storage
export const LOCAL_STORAGE_KEYS = {
  THEME: 'theme',
  CHAT_HISTORY: 'chat_history',
  USER_PREFERENCES: 'user_preferences',
  LAST_SESSION_ID: 'last_session_id',
} as const

// Routes
export const ROUTES = {
  HOME: '/',
  DASHBOARD: '/dashboard',
  CHAT: '/dashboard/chat',
  ANALYTICS: '/dashboard/analytics',
  SETTINGS: '/dashboard/settings',
  AUTH: {
    SIGN_IN: '/auth/sign-in',
    SIGN_UP: '/auth/sign-up',
    RESET_PASSWORD: '/auth/reset-password',
    CALLBACK: '/auth/callback',
  },
} as const

// Feature Flags
export const FEATURES = {
  CHAT_ENABLED: true,
  ANALYTICS_ENABLED: true,
  EMBEDDINGS_ENABLED: true,
  REAL_TIME_ENABLED: true,
} as const