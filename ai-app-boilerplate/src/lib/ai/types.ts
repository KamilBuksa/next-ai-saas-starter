export interface AIMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface AIStreamChunk {
  content: string
  isComplete: boolean
  error?: string
}

export interface AIProviderConfig {
  apiKey: string
  model?: string
  temperature?: number
  maxTokens?: number
}

export interface AIProvider {
  /**
   * Stream a chat completion response
   */
  stream(messages: AIMessage[]): AsyncGenerator<AIStreamChunk, void, unknown>

  /**
   * Get a single chat completion response
   */
  complete(messages: AIMessage[]): Promise<string>

  /**
   * Generate embeddings for text
   */
  embed(text: string): Promise<number[]>

  /**
   * Get the provider name
   */
  getProviderName(): string

  /**
   * Get the current model being used
   */
  getModel(): string
}

export type AIProviderType = 'openai' | 'anthropic'

export interface AIProviderFactory {
  create(type: AIProviderType, config: AIProviderConfig): AIProvider
}