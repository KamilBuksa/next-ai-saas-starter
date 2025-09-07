import { AnthropicProvider } from './anthropic/anthropic-provider'
import { OpenAIProvider } from './openai/openai-provider'
import type { AIProvider, AIProviderConfig, AIProviderType, AIProviderFactory } from './types'

/**
 * Factory for creating AI providers
 * Centralizes provider instantiation and configuration
 */
export class AIProviderFactoryImpl implements AIProviderFactory {
  /**
   * Create an AI provider instance
   */
  create(type: AIProviderType, config: AIProviderConfig): AIProvider {
    switch (type) {
      case 'openai':
        return new OpenAIProvider(config)
      case 'anthropic':
        return new AnthropicProvider(config)
      default:
        throw new Error(`Unsupported AI provider type: ${type}`)
    }
  }

  /**
   * Get available provider types
   */
  getAvailableProviders(): AIProviderType[] {
    return ['openai', 'anthropic']
  }

  /**
   * Validate provider configuration
   */
  validateConfig(type: AIProviderType, config: AIProviderConfig): void {
    if (!config.apiKey) {
      throw new Error(`API key is required for ${type}`)
    }

    // Provider-specific validation
    switch (type) {
      case 'openai':
        this.validateOpenAIConfig(config)
        break
      case 'anthropic':
        this.validateAnthropicConfig(config)
        break
    }
  }

  private validateOpenAIConfig(config: AIProviderConfig): void {
    const validModels = [
      'gpt-3.5-turbo',
      'gpt-4',
      'gpt-4-turbo-preview',
      'gpt-4-1106-preview'
    ]

    if (config.model && !validModels.includes(config.model)) {
      console.warn(`Unknown OpenAI model: ${config.model}. Using default.`)
    }

    if (config.temperature !== undefined && (config.temperature < 0 || config.temperature > 2)) {
      throw new Error('OpenAI temperature must be between 0 and 2')
    }

    if (config.maxTokens !== undefined && config.maxTokens > 4096) {
      console.warn('OpenAI max tokens exceeds recommended limit of 4096')
    }
  }

  private validateAnthropicConfig(config: AIProviderConfig): void {
    const validModels = [
      'claude-3-opus-20240229',
      'claude-3-sonnet-20240229',
      'claude-3-haiku-20240307'
    ]

    if (config.model && !validModels.includes(config.model)) {
      console.warn(`Unknown Anthropic model: ${config.model}. Using default.`)
    }

    if (config.temperature !== undefined && (config.temperature < 0 || config.temperature > 1)) {
      throw new Error('Anthropic temperature must be between 0 and 1')
    }

    if (config.maxTokens !== undefined && config.maxTokens > 4096) {
      console.warn('Anthropic max tokens exceeds recommended limit of 4096')
    }
  }
}

// Export singleton instance
export const aiProviderFactory = new AIProviderFactoryImpl()