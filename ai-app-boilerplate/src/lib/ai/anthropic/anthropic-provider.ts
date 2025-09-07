import Anthropic from '@anthropic-ai/sdk'
import { BaseAIProvider } from '../base-provider'
import type { AIMessage, AIStreamChunk, AIProviderConfig } from '../types'

/**
 * Anthropic Claude provider implementation
 */
export class AnthropicProvider extends BaseAIProvider {
  private client: Anthropic

  constructor(config: AIProviderConfig) {
    super(config, 'claude-3-sonnet-20240229')
    this.client = new Anthropic({
      apiKey: config.apiKey,
    })
  }

  async *stream(messages: AIMessage[]): AsyncGenerator<AIStreamChunk, void, unknown> {
    this.validateMessages(messages)

    try {
      // Convert messages to Anthropic format
      const anthropicMessages = this.convertMessages(messages)
      const systemMessage = messages.find(m => m.role === 'system')?.content

      const stream = await this.client.messages.create({
        model: this.model,
        max_tokens: this.config.maxTokens || 1024,
        temperature: this.config.temperature || 0.7,
        system: systemMessage,
        messages: anthropicMessages,
        stream: true,
      })

      let content = ''

      for await (const chunk of stream) {
        if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
          const text = chunk.delta.text
          content += text

          yield {
            content: text,
            isComplete: false,
          }
        }

        if (chunk.type === 'message_stop') {
          yield {
            content: '',
            isComplete: true,
          }
          return
        }

        if (chunk.type === 'error') {
          yield {
            content: '',
            isComplete: true,
            error: `Anthropic API error: ${chunk.error}`,
          }
          return
        }
      }
    } catch (error) {
      this.handleAPIError(error, 'stream')
    }
  }

  async embed(text: string): Promise<number[]> {
    // Note: Anthropic doesn't provide embeddings API yet
    // This is a placeholder for when they do, or you can integrate with another service
    throw new Error('Anthropic does not currently provide embeddings API. Consider using OpenAI or another provider for embeddings.')
  }

  getProviderName(): string {
    return 'Anthropic'
  }

  /**
   * Convert generic AI messages to Anthropic format
   */
  private convertMessages(messages: AIMessage[]): Anthropic.MessageParam[] {
    return messages
      .filter(m => m.role !== 'system') // System messages handled separately
      .map(message => ({
        role: message.role as 'user' | 'assistant',
        content: message.content,
      }))
  }
}