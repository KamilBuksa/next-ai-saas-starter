export interface ChatMessage {
  id: string
  content: string
  role: 'user' | 'assistant'
  timestamp: Date
  sessionId: string
}

export interface ChatSession {
  id: string
  title: string
  messages: ChatMessage[]
  userId: string
  createdAt: Date
  updatedAt: Date
}

export interface StreamingResponse {
  id: string
  content: string
  isComplete: boolean
}

export interface ChatHookState {
  messages: ChatMessage[]
  currentSession: ChatSession | null
  isStreaming: boolean
  isLoading: boolean
  error: string | null
}

export interface ChatHookActions {
  sendMessage: (content: string) => Promise<void>
  createNewSession: () => void
  loadSession: (sessionId: string) => Promise<void>
  clearError: () => void
}

export type UseChatReturn = ChatHookState & ChatHookActions