import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { ChatQueries } from '@/lib/supabase/queries/chat'

interface RouteParams {
  params: { sessionId: string }
}

/**
 * GET /api/chat/sessions/[sessionId]
 * Get a specific chat session with messages
 */
export async function GET(
  request: NextRequest, 
  { params }: RouteParams
) {
  try {
    const { sessionId } = params

    // Authenticate user
    const supabase = createServerSupabaseClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Get session
    const chatQueries = new ChatQueries(supabase)
    const session = await chatQueries.getSession(sessionId)

    if (!session) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      )
    }

    // Verify user owns the session
    if (session.userId !== user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    return NextResponse.json({ session })

  } catch (error) {
    console.error('Get session error:', error)
    
    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : 'Internal server error'
      },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/chat/sessions/[sessionId]
 * Update a chat session (e.g., title)
 */
export async function PATCH(
  request: NextRequest, 
  { params }: RouteParams
) {
  try {
    const { sessionId } = params
    const updates = await request.json()

    // Authenticate user
    const supabase = createServerSupabaseClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Verify session exists and user owns it
    const chatQueries = new ChatQueries(supabase)
    const session = await chatQueries.getSession(sessionId)

    if (!session) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      )
    }

    if (session.userId !== user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Update session title (most common update)
    if (updates.title) {
      await chatQueries.updateSessionTitle(sessionId, updates.title)
    }

    // Get updated session
    const updatedSession = await chatQueries.getSession(sessionId)

    return NextResponse.json({ session: updatedSession })

  } catch (error) {
    console.error('Update session error:', error)
    
    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : 'Internal server error'
      },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/chat/sessions/[sessionId]
 * Delete a chat session and all its messages
 */
export async function DELETE(
  request: NextRequest, 
  { params }: RouteParams
) {
  try {
    const { sessionId } = params

    // Authenticate user
    const supabase = createServerSupabaseClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Verify session exists and user owns it
    const chatQueries = new ChatQueries(supabase)
    const session = await chatQueries.getSession(sessionId)

    if (!session) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      )
    }

    if (session.userId !== user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Delete session
    await chatQueries.deleteSession(sessionId)

    return NextResponse.json({ message: 'Session deleted successfully' })

  } catch (error) {
    console.error('Delete session error:', error)
    
    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : 'Internal server error'
      },
      { status: 500 }
    )
  }
}