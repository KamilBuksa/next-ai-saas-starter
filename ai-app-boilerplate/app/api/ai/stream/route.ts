import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createAIProviderFromEnv } from '@/lib/ai/utils'
import { ChatQueries } from '@/lib/supabase/queries/chat'
import type { AIMessage } from '@/lib/ai/types'

/**
 * POST /api/ai/stream
 * Stream chat completions from AI provider
 */
export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const { messages, sessionId } = await request.json()

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: 'Messages array is required' },
        { status: 400 }
      )
    }

    if (!sessionId) {
      return NextResponse.json(
        { error: 'Session ID is required' },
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

    // Verify user owns the session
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

    // Initialize AI provider
    const aiProvider = createAIProviderFromEnv()

    // Convert messages to AI format
    const aiMessages: AIMessage[] = messages.map((msg: any) => ({
      role: msg.role,
      content: msg.content,
    }))

    // Create streaming response
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of aiProvider.stream(aiMessages)) {
            const data = JSON.stringify({
              content: chunk.content,
              isComplete: chunk.isComplete,
              error: chunk.error,
            })

            controller.enqueue(
              encoder.encode(`data: ${data}\n\n`)
            )

            if (chunk.isComplete) {
              controller.enqueue(encoder.encode('data: [DONE]\n\n'))
              break
            }

            if (chunk.error) {
              controller.close()
              break
            }
          }
        } catch (error) {
          console.error('Streaming error:', error)
          const errorData = JSON.stringify({
            content: '',
            isComplete: true,
            error: error instanceof Error ? error.message : 'Unknown error',
          })
          controller.enqueue(encoder.encode(`data: ${errorData}\n\n`))
        } finally {
          controller.close()
        }
      },
    })

    // Return streaming response
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no', // Disable nginx buffering
      },
    })

  } catch (error) {
    console.error('AI stream error:', error)
    
    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : 'Internal server error'
      },
      { status: 500 }
    )
  }
}