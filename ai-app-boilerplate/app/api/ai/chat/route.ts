import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createAIProviderFromEnv } from '@/lib/ai/utils'
import { ChatQueries } from '@/lib/supabase/queries/chat'
import type { AIMessage } from '@/lib/ai/types'

/**
 * POST /api/ai/chat
 * Get single chat completion from AI provider
 */
export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const { messages, sessionId, saveToDatabase = true } = await request.json()

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: 'Messages array is required' },
        { status: 400 }
      )
    }

    // Authenticate user
    const supabase = createServerSupabaseClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Verify session if provided
    if (sessionId && saveToDatabase) {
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
    }

    // Initialize AI provider
    const aiProvider = createAIProviderFromEnv()

    // Convert messages to AI format
    const aiMessages: AIMessage[] = messages.map((msg: any) => ({
      role: msg.role,
      content: msg.content,
    }))

    // Get AI response
    const response = await aiProvider.complete(aiMessages)

    // Save to database if requested
    if (saveToDatabase && sessionId) {
      const chatQueries = new ChatQueries(supabase)
      
      // Create AI message
      const aiMessage = {
        id: crypto.randomUUID(),
        content: response,
        role: 'assistant' as const,
        timestamp: new Date(),
        sessionId,
      }

      await chatQueries.saveMessages(sessionId, [aiMessage])
    }

    return NextResponse.json({
      message: {
        id: crypto.randomUUID(),
        content: response,
        role: 'assistant',
        timestamp: new Date().toISOString(),
        sessionId,
      },
      usage: {
        model: aiProvider.getModel(),
        provider: aiProvider.getProviderName(),
      }
    })

  } catch (error) {
    console.error('AI chat error:', error)
    
    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : 'Internal server error'
      },
      { status: 500 }
    )
  }
}