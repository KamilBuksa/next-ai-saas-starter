import { aiProviderFactory } from './provider-factory'
import type { AIProvider, AIProviderType, AIProviderConfig } from './types'

/**
 * Utility function to create AI provider instances
 * Provides a simple interface for creating configured providers
 */
export function createAIProvider(
  type: AIProviderType, 
  config: AIProviderConfig
): AIProvider {
  // Validate configuration before creating provider
  aiProviderFactory.validateConfig(type, config)
  
  return aiProviderFactory.create(type, config)
}

/**
 * Create AI provider from environment variables
 * Automatically detects provider type based on available env vars
 */
export function createAIProviderFromEnv(): AIProvider {
  // Try OpenAI first
  if (process.env.OPENAI_API_KEY) {
    return createAIProvider('openai', {
      apiKey: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL,
      temperature: process.env.OPENAI_TEMPERATURE ? 
        parseFloat(process.env.OPENAI_TEMPERATURE) : undefined,
      maxTokens: process.env.OPENAI_MAX_TOKENS ? 
        parseInt(process.env.OPENAI_MAX_TOKENS) : undefined,
    })
  }
  
  // Try Anthropic
  if (process.env.ANTHROPIC_API_KEY) {
    return createAIProvider('anthropic', {
      apiKey: process.env.ANTHROPIC_API_KEY,
      model: process.env.ANTHROPIC_MODEL,
      temperature: process.env.ANTHROPIC_TEMPERATURE ? 
        parseFloat(process.env.ANTHROPIC_TEMPERATURE) : undefined,
      maxTokens: process.env.ANTHROPIC_MAX_TOKENS ? 
        parseInt(process.env.ANTHROPIC_MAX_TOKENS) : undefined,
    })
  }
  
  throw new Error(
    'No AI provider API key found in environment variables. ' +
    'Please set either OPENAI_API_KEY or ANTHROPIC_API_KEY.'
  )
}

/**
 * Get available AI models for a provider
 */
export function getAvailableModels(providerType: AIProviderType): string[] {
  switch (providerType) {
    case 'openai':
      return [
        'gpt-3.5-turbo',
        'gpt-4',
        'gpt-4-turbo-preview',
        'gpt-4-1106-preview'
      ]
    case 'anthropic':
      return [
        'claude-3-opus-20240229',
        'claude-3-sonnet-20240229',
        'claude-3-haiku-20240307'
      ]
    default:
      return []
  }
}

/**
 * Estimate token count for text (rough approximation)
 * Useful for managing API costs and limits
 */
export function estimateTokenCount(text: string): number {
  // Rough estimate: 1 token ≈ 4 characters
  return Math.ceil(text.length / 4)
}

/**
 * Truncate messages to fit within token limit
 */
export function truncateMessages(
  messages: { role: string; content: string }[], 
  maxTokens: number
): { role: string; content: string }[] {
  let totalTokens = 0
  const result: { role: string; content: string }[] = []
  
  // Always keep the system message if present
  const systemMessage = messages.find(m => m.role === 'system')
  if (systemMessage) {
    totalTokens += estimateTokenCount(systemMessage.content)
    result.push(systemMessage)
  }
  
  // Add messages from the end (most recent first)
  const nonSystemMessages = messages.filter(m => m.role !== 'system').reverse()
  
  for (const message of nonSystemMessages) {
    const messageTokens = estimateTokenCount(message.content)
    
    if (totalTokens + messageTokens <= maxTokens) {
      totalTokens += messageTokens
      result.unshift(message) // Add to beginning to maintain order
    } else {
      break
    }
  }
  
  return result
}