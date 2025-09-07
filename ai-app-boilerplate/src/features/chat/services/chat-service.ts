import type { ChatMessage, ChatSession, StreamingResponse } from '../types/chat.types'

export class ChatService {
  private baseUrl: string

  constructor(baseUrl: string = '/api') {
    this.baseUrl = baseUrl
  }

  /**
   * Send a message and receive streaming response
   */
  async *streamMessage(
    messages: ChatMessage[],
    sessionId: string
  ): AsyncGenerator<StreamingResponse, void, unknown> {
    const response = await fetch(`${this.baseUrl}/ai/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: messages.map(msg => ({
          role: msg.role,
          content: msg.content
        })),
        sessionId
      }),
    })

    if (!response.ok) {
      throw new Error('Failed to send message')
    }

    const reader = response.body?.getReader()
    const decoder = new TextDecoder()

    if (!reader) {
      throw new Error('No response body')
    }

    let messageId = crypto.randomUUID()
    let content = ''

    try {
      while (true) {
        const { done, value } = await reader.read()
        
        if (done) {
          yield {
            id: messageId,
            content,
            isComplete: true
          }
          break
        }

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (data === '[DONE]') {
              yield {
                id: messageId,
                content,
                isComplete: true
              }
              return
            }

            try {
              const parsed = JSON.parse(data)
              if (parsed.content) {
                content += parsed.content
                yield {
                  id: messageId,
                  content,
                  isComplete: false
                }
              }
            } catch (e) {
              console.warn('Failed to parse streaming data:', data)
            }
          }
        }
      }
    } finally {
      reader.releaseLock()
    }
  }

  /**
   * Save chat session to database
   */
  async saveSession(session: ChatSession): Promise<void> {
    const response = await fetch(`${this.baseUrl}/chat/sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(session),
    })

    if (!response.ok) {
      throw new Error('Failed to save session')
    }
  }

  /**
   * Load chat session from database
   */
  async loadSession(sessionId: string): Promise<ChatSession> {
    const response = await fetch(`${this.baseUrl}/chat/sessions/${sessionId}`)
    
    if (!response.ok) {
      throw new Error('Failed to load session')
    }

    return response.json()
  }

  /**
   * Get all user sessions
   */
  async getUserSessions(userId: string): Promise<ChatSession[]> {
    const response = await fetch(`${this.baseUrl}/chat/sessions?userId=${userId}`)
    
    if (!response.ok) {
      throw new Error('Failed to load sessions')
    }

    return response.json()
  }
}