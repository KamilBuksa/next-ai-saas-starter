import type { SupabaseClient } from '../client'
import type { Database } from '../database.types'
import type { ChatSession, ChatMessage } from '@/features/chat/types/chat.types'

type Tables = Database['public']['Tables']
type ChatSessionRow = Tables['chat_sessions']['Row']
type ChatMessageRow = Tables['chat_messages']['Row']
type ChatSessionInsert = Tables['chat_sessions']['Insert']
type ChatMessageInsert = Tables['chat_messages']['Insert']

/**
 * Chat-related database operations
 */
export class ChatQueries {
  constructor(private supabase: SupabaseClient) {}

  /**
   * Create a new chat session
   */
  async createSession(session: Omit<ChatSession, 'messages'>): Promise<ChatSession> {
    const sessionData: ChatSessionInsert = {
      id: session.id,
      user_id: session.userId,
      title: session.title,
      message_count: 0,
      created_at: session.createdAt.toISOString(),
      updated_at: session.updatedAt.toISOString(),
    }

    const { data, error } = await this.supabase
      .from('chat_sessions')
      .insert(sessionData)
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to create chat session: ${error.message}`)
    }

    return this.mapSessionRowToModel(data, [])
  }

  /**
   * Get chat session with messages
   */
  async getSession(sessionId: string): Promise<ChatSession | null> {
    const { data: sessionData, error: sessionError } = await this.supabase
      .from('chat_sessions')
      .select('*')
      .eq('id', sessionId)
      .single()

    if (sessionError) {
      if (sessionError.code === 'PGRST116') {
        return null // Session not found
      }
      throw new Error(`Failed to get chat session: ${sessionError.message}`)
    }

    const { data: messagesData, error: messagesError } = await this.supabase
      .from('chat_messages')
      .select('*')
      .eq('session_id', sessionId)
      .order('timestamp', { ascending: true })

    if (messagesError) {
      throw new Error(`Failed to get chat messages: ${messagesError.message}`)
    }

    const messages = messagesData.map(this.mapMessageRowToModel)
    return this.mapSessionRowToModel(sessionData, messages)
  }

  /**
   * Get all user sessions (without messages)
   */
  async getUserSessions(userId: string, limit = 50): Promise<ChatSession[]> {
    const { data, error } = await this.supabase
      .from('chat_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(limit)

    if (error) {
      throw new Error(`Failed to get user sessions: ${error.message}`)
    }

    return data.map(row => this.mapSessionRowToModel(row, []))
  }

  /**
   * Save multiple messages to a session
   */
  async saveMessages(sessionId: string, messages: ChatMessage[]): Promise<void> {
    const messageInserts: ChatMessageInsert[] = messages.map(msg => ({
      id: msg.id,
      session_id: sessionId,
      content: msg.content,
      role: msg.role,
      timestamp: msg.timestamp.toISOString(),
      token_count: null, // TODO: Calculate token count
    }))

    const { error: messagesError } = await this.supabase
      .from('chat_messages')
      .upsert(messageInserts)

    if (messagesError) {
      throw new Error(`Failed to save messages: ${messagesError.message}`)
    }

    // Update session message count and timestamp
    const { error: sessionError } = await this.supabase
      .from('chat_sessions')
      .update({
        message_count: messages.length,
        updated_at: new Date().toISOString(),
      })
      .eq('id', sessionId)

    if (sessionError) {
      console.warn(`Failed to update session metadata: ${sessionError.message}`)
    }
  }

  /**
   * Update session title
   */
  async updateSessionTitle(sessionId: string, title: string): Promise<void> {
    const { error } = await this.supabase
      .from('chat_sessions')
      .update({ 
        title,
        updated_at: new Date().toISOString()
      })
      .eq('id', sessionId)

    if (error) {
      throw new Error(`Failed to update session title: ${error.message}`)
    }
  }

  /**
   * Delete a session and all its messages
   */
  async deleteSession(sessionId: string): Promise<void> {
    // Delete messages first (due to foreign key constraint)
    const { error: messagesError } = await this.supabase
      .from('chat_messages')
      .delete()
      .eq('session_id', sessionId)

    if (messagesError) {
      throw new Error(`Failed to delete messages: ${messagesError.message}`)
    }

    // Delete session
    const { error: sessionError } = await this.supabase
      .from('chat_sessions')
      .delete()
      .eq('id', sessionId)

    if (sessionError) {
      throw new Error(`Failed to delete session: ${sessionError.message}`)
    }
  }

  /**
   * Subscribe to session changes
   */
  subscribeToSession(sessionId: string, callback: (session: ChatSession) => void) {
    return this.supabase
      .channel(`session-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_messages',
          filter: `session_id=eq.${sessionId}`,
        },
        async () => {
          // Reload session data when messages change
          const session = await this.getSession(sessionId)
          if (session) {
            callback(session)
          }
        }
      )
      .subscribe()
  }

  /**
   * Map database row to ChatSession model
   */
  private mapSessionRowToModel(row: ChatSessionRow, messages: ChatMessage[]): ChatSession {
    return {
      id: row.id,
      title: row.title,
      messages,
      userId: row.user_id,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    }
  }

  /**
   * Map database row to ChatMessage model
   */
  private mapMessageRowToModel(row: ChatMessageRow): ChatMessage {
    return {
      id: row.id,
      content: row.content,
      role: row.role,
      timestamp: new Date(row.timestamp),
      sessionId: row.session_id,
    }
  }
}