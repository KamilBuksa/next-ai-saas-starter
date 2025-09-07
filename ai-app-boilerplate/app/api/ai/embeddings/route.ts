import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createAIProviderFromEnv } from '@/lib/ai/utils'

/**
 * POST /api/ai/embeddings
 * Generate embeddings for text using AI provider
 */
export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const { text, texts } = await request.json()

    if (!text && !texts) {
      return NextResponse.json(
        { error: 'Either text or texts array is required' },
        { status: 400 }
      )
    }

    if (text && texts) {
      return NextResponse.json(
        { error: 'Provide either text or texts, not both' },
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

    // Initialize AI provider
    const aiProvider = createAIProviderFromEnv()

    let embeddings: number[][]
    let inputTexts: string[]

    if (text) {
      // Single text embedding
      inputTexts = [text]
      const embedding = await aiProvider.embed(text)
      embeddings = [embedding]
    } else {
      // Multiple texts embedding
      inputTexts = texts
      embeddings = await Promise.all(
        texts.map((t: string) => aiProvider.embed(t))
      )
    }

    return NextResponse.json({
      embeddings,
      usage: {
        model: aiProvider.getModel(),
        provider: aiProvider.getProviderName(),
        input_count: inputTexts.length,
        total_tokens: inputTexts.reduce((sum, t) => sum + Math.ceil(t.length / 4), 0)
      }
    })

  } catch (error) {
    console.error('AI embeddings error:', error)
    
    // Handle provider-specific errors
    if (error instanceof Error && error.message.includes('embeddings API')) {
      return NextResponse.json(
        { 
          error: 'Embeddings not supported by current AI provider. Try switching to OpenAI.'
        },
        { status: 501 }
      )
    }
    
    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : 'Internal server error'
      },
      { status: 500 }
    )
  }
}