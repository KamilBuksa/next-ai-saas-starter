import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { ChatQueries } from '@/lib/supabase/queries/chat'
import type { ChatSession } from '@/features/chat/types/chat.types'

/**
 * GET /api/chat/sessions
 * Get user's chat sessions
 */
export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const supabase = createServerSupabaseClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '50')

    // Get user sessions
    const chatQueries = new ChatQueries(supabase)
    const sessions = await chatQueries.getUserSessions(user.id, limit)

    return NextResponse.json({ sessions })

  } catch (error) {
    console.error('Get sessions error:', error)
    
    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : 'Internal server error'
      },
      { status: 500 }
    )
  }
}

/**
 * POST /api/chat/sessions
 * Create a new chat session
 */
export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const sessionData = await request.json()

    // Authenticate user
    const supabase = createServerSupabaseClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Ensure user owns the session
    if (sessionData.userId && sessionData.userId !== user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Create session with user ID
    const session: Omit<ChatSession, 'messages'> = {
      ...sessionData,
      userId: user.id,
    }

    const chatQueries = new ChatQueries(supabase)
    const createdSession = await chatQueries.createSession(session)

    return NextResponse.json({ session: createdSession }, { status: 201 })

  } catch (error) {
    console.error('Create session error:', error)
    
    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : 'Internal server error'
      },
      { status: 500 }
    )
  }
}