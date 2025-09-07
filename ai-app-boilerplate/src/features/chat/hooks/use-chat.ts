import { useState, useCallback, useRef } from 'react'
import { ChatService } from '../services/chat-service'
import type { 
  ChatMessage, 
  ChatSession, 
  UseChatReturn,
  ChatHookState 
} from '../types/chat.types'

/**
 * Custom hook for managing chat functionality
 * Handles message sending, streaming responses, and session management
 */
export function useChat(): UseChatReturn {
  const [state, setState] = useState<ChatHookState>({
    messages: [],
    currentSession: null,
    isStreaming: false,
    isLoading: false,
    error: null,
  })

  const chatService = useRef(new ChatService())
  const abortController = useRef<AbortController | null>(null)

  const createNewSession = useCallback(() => {
    const newSession: ChatSession = {
      id: crypto.randomUUID(),
      title: 'New Chat',
      messages: [],
      userId: 'current-user', // TODO: Get from auth context
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    setState(prev => ({
      ...prev,
      currentSession: newSession,
      messages: [],
      error: null,
    }))
  }, [])

  const sendMessage = useCallback(async (content: string) => {
    if (!state.currentSession || state.isStreaming) {
      return
    }

    // Cancel any ongoing request
    if (abortController.current) {
      abortController.current.abort()
    }
    abortController.current = new AbortController()

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      content,
      role: 'user',
      timestamp: new Date(),
      sessionId: state.currentSession.id,
    }

    // Add user message immediately
    setState(prev => ({
      ...prev,
      messages: [...prev.messages, userMessage],
      isStreaming: true,
      error: null,
    }))

    try {
      let assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        content: '',
        role: 'assistant',
        timestamp: new Date(),
        sessionId: state.currentSession.id,
      }

      // Add empty assistant message
      setState(prev => ({
        ...prev,
        messages: [...prev.messages, assistantMessage],
      }))

      // Stream the response
      const messagesForAPI = [...state.messages, userMessage]
      const streamGenerator = chatService.current.streamMessage(
        messagesForAPI,
        state.currentSession.id
      )

      for await (const chunk of streamGenerator) {
        if (abortController.current?.signal.aborted) {
          break
        }

        assistantMessage = {
          ...assistantMessage,
          content: chunk.content,
        }

        setState(prev => ({
          ...prev,
          messages: prev.messages.map(msg => 
            msg.id === assistantMessage.id ? assistantMessage : msg
          ),
        }))

        if (chunk.isComplete) {
          // Save session after completion
          const updatedSession: ChatSession = {
            ...state.currentSession,
            messages: [...messagesForAPI, assistantMessage],
            updatedAt: new Date(),
          }

          await chatService.current.saveSession(updatedSession)
          
          setState(prev => ({
            ...prev,
            currentSession: updatedSession,
          }))
          break
        }
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'An error occurred',
      }))
    } finally {
      setState(prev => ({
        ...prev,
        isStreaming: false,
      }))
      abortController.current = null
    }
  }, [state.currentSession, state.isStreaming, state.messages])

  const loadSession = useCallback(async (sessionId: string) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }))

    try {
      const session = await chatService.current.loadSession(sessionId)
      setState(prev => ({
        ...prev,
        currentSession: session,
        messages: session.messages,
        isLoading: false,
      }))
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to load session',
        isLoading: false,
      }))
    }
  }, [])

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }))
  }, [])

  return {
    ...state,
    sendMessage,
    createNewSession,
    loadSession,
    clearError,
  }
}