import type { AIProvider, AIProviderConfig, AIMessage, AIStreamChunk } from './types'

/**
 * Abstract base class for AI providers
 * Provides common functionality and enforces interface compliance
 */
export abstract class BaseAIProvider implements AIProvider {
  protected config: AIProviderConfig
  protected model: string

  constructor(config: AIProviderConfig, defaultModel: string) {
    this.config = config
    this.model = config.model || defaultModel
    
    if (!config.apiKey) {
      throw new Error(`API key is required for ${this.getProviderName()}`)
    }
  }

  /**
   * Stream chat completion - must be implemented by subclasses
   */
  abstract stream(messages: AIMessage[]): AsyncGenerator<AIStreamChunk, void, unknown>

  /**
   * Get single completion - can be overridden by subclasses
   */
  async complete(messages: AIMessage[]): Promise<string> {
    let fullResponse = ''
    
    for await (const chunk of this.stream(messages)) {
      fullResponse += chunk.content
      
      if (chunk.isComplete) {
        break
      }
      
      if (chunk.error) {
        throw new Error(chunk.error)
      }
    }
    
    return fullResponse
  }

  /**
   * Generate embeddings - must be implemented by subclasses
   */
  abstract embed(text: string): Promise<number[]>

  /**
   * Get provider name - must be implemented by subclasses
   */
  abstract getProviderName(): string

  /**
   * Get current model
   */
  getModel(): string {
    return this.model
  }

  /**
   * Validate messages before sending to API
   */
  protected validateMessages(messages: AIMessage[]): void {
    if (!messages || messages.length === 0) {
      throw new Error('Messages array cannot be empty')
    }

    for (const message of messages) {
      if (!message.role || !message.content) {
        throw new Error('Each message must have role and content')
      }
      
      if (!['system', 'user', 'assistant'].includes(message.role)) {
        throw new Error(`Invalid message role: ${message.role}`)
      }
    }
  }

  /**
   * Handle API errors consistently
   */
  protected handleAPIError(error: any, context: string): never {
    console.error(`${this.getProviderName()} API Error in ${context}:`, error)
    
    if (error.status === 401) {
      throw new Error(`Authentication failed for ${this.getProviderName()}. Check your API key.`)
    }
    
    if (error.status === 429) {
      throw new Error(`Rate limit exceeded for ${this.getProviderName()}. Please try again later.`)
    }
    
    if (error.status >= 500) {
      throw new Error(`${this.getProviderName()} service is temporarily unavailable.`)
    }
    
    throw new Error(`${this.getProviderName()} API error: ${error.message || 'Unknown error'}`)
  }
}