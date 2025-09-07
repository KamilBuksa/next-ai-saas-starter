import OpenAI from 'openai'
import { BaseAIProvider } from '../base-provider'
import type { AIMessage, AIStreamChunk, AIProviderConfig } from '../types'

/**
 * OpenAI provider implementation
 */
export class OpenAIProvider extends BaseAIProvider {
  private client: OpenAI

  constructor(config: AIProviderConfig) {
    super(config, 'gpt-3.5-turbo')
    this.client = new OpenAI({
      apiKey: config.apiKey,
    })
  }

  async *stream(messages: AIMessage[]): AsyncGenerator<AIStreamChunk, void, unknown> {
    this.validateMessages(messages)

    try {
      const stream = await this.client.chat.completions.create({
        model: this.model,
        messages: this.convertMessages(messages),
        max_tokens: this.config.maxTokens || 1024,
        temperature: this.config.temperature || 0.7,
        stream: true,
      })

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || ''
        const finishReason = chunk.choices[0]?.finish_reason

        if (content) {
          yield {
            content,
            isComplete: false,
          }
        }

        if (finishReason === 'stop' || finishReason === 'length') {
          yield {
            content: '',
            isComplete: true,
          }
          return
        }

        if (finishReason === 'content_filter') {
          yield {
            content: '',
            isComplete: true,
            error: 'Content was filtered due to policy violations',
          }
          return
        }
      }
    } catch (error) {
      this.handleAPIError(error, 'stream')
    }
  }

  async embed(text: string): Promise<number[]> {
    try {
      const response = await this.client.embeddings.create({
        model: 'text-embedding-ada-002',
        input: text,
      })

      return response.data[0].embedding
    } catch (error) {
      this.handleAPIError(error, 'embed')
    }
  }

  getProviderName(): string {
    return 'OpenAI'
  }

  /**
   * Convert generic AI messages to OpenAI format
   */
  private convertMessages(messages: AIMessage[]): OpenAI.Chat.Completions.ChatCompletionMessageParam[] {
    return messages.map(message => {
      switch (message.role) {
        case 'system':
          return { role: 'system', content: message.content }
        case 'user':
          return { role: 'user', content: message.content }
        case 'assistant':
          return { role: 'assistant', content: message.content }
        default:
          throw new Error(`Unknown message role: ${message.role}`)
      }
    })
  }
}