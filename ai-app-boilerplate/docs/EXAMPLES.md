# Code Examples

This document provides practical examples of how to use the AI App Boilerplate features.

## Chat Feature Implementation

### Basic Chat Usage

```tsx
// app/(dashboard)/chat/page.tsx
'use client'

import { ChatInterface } from '@/features/chat'

export default function ChatPage() {
  return (
    <div className="h-screen">
      <ChatInterface 
        placeholder="Ask me anything..."
        className="h-full"
      />
    </div>
  )
}
```

### Custom Chat Hook

```tsx
// Custom chat implementation
import { useChat } from '@/features/chat'
import { Button, Input } from '@/shared/components/ui'

export function CustomChat() {
  const { 
    messages, 
    sendMessage, 
    isStreaming, 
    createNewSession 
  } = useChat()

  const [input, setInput] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (input.trim()) {
      await sendMessage(input.trim())
      setInput('')
    }
  }

  return (
    <div>
      {/* Messages */}
      <div className="space-y-4 mb-4">
        {messages.map((message) => (
          <div key={message.id} className={`p-3 rounded-lg ${
            message.role === 'user' ? 'bg-blue-100 ml-8' : 'bg-gray-100 mr-8'
          }`}>
            {message.content}
          </div>
        ))}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your message..."
          disabled={isStreaming}
        />
        <Button type="submit" disabled={isStreaming || !input.trim()}>
          Send
        </Button>
      </form>

      <Button onClick={createNewSession} variant="outline">
        New Chat
      </Button>
    </div>
  )
}
```

## AI Provider Usage

### Using Different AI Providers

```typescript
// lib/ai/example-usage.ts
import { createAIProvider } from '@/lib/ai'

// OpenAI Provider
const openaiProvider = createAIProvider('openai', {
  apiKey: process.env.OPENAI_API_KEY!,
  model: 'gpt-3.5-turbo',
  temperature: 0.7,
  maxTokens: 1000
})

// Anthropic Provider
const anthropicProvider = createAIProvider('anthropic', {
  apiKey: process.env.ANTHROPIC_API_KEY!,
  model: 'claude-3-sonnet-20240229',
  temperature: 0.7,
  maxTokens: 1000
})

// Streaming Example
async function streamExample() {
  const messages = [
    { role: 'user' as const, content: 'Explain quantum computing' }
  ]

  for await (const chunk of openaiProvider.stream(messages)) {
    console.log(chunk.content)
    
    if (chunk.isComplete) {
      console.log('Stream completed')
      break
    }

    if (chunk.error) {
      console.error('Stream error:', chunk.error)
      break
    }
  }
}

// Single Completion Example
async function completionExample() {
  const messages = [
    { role: 'system' as const, content: 'You are a helpful assistant.' },
    { role: 'user' as const, content: 'What is the capital of France?' }
  ]

  const response = await anthropicProvider.complete(messages)
  console.log('Response:', response)
}

// Embeddings Example
async function embeddingsExample() {
  const text = 'This is a sample text for embedding generation.'
  const embedding = await openaiProvider.embed(text)
  console.log('Embedding vector length:', embedding.length)
}
```

### Creating Custom AI Provider

```typescript
// lib/ai/custom/my-provider.ts
import { BaseAIProvider } from '@/lib/ai/base-provider'
import type { AIMessage, AIStreamChunk, AIProviderConfig } from '@/lib/ai/types'

export class MyCustomProvider extends BaseAIProvider {
  constructor(config: AIProviderConfig) {
    super(config, 'my-default-model')
  }

  async *stream(messages: AIMessage[]): AsyncGenerator<AIStreamChunk, void, unknown> {
    this.validateMessages(messages)

    try {
      // Your custom streaming implementation
      const response = await fetch('/api/my-ai-service', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${this.config.apiKey}` },
        body: JSON.stringify({ messages })
      })

      const reader = response.body?.getReader()
      // ... implement streaming logic

      yield { content: 'response chunk', isComplete: false }
      yield { content: '', isComplete: true }
    } catch (error) {
      this.handleAPIError(error, 'stream')
    }
  }

  async embed(text: string): Promise<number[]> {
    // Your embedding implementation
    const response = await fetch('/api/my-embeddings', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${this.config.apiKey}` },
      body: JSON.stringify({ text })
    })
    
    const data = await response.json()
    return data.embedding
  }

  getProviderName(): string {
    return 'MyCustomProvider'
  }
}
```

## Database Operations

### Chat Queries Example

```typescript
// Using chat queries
import { supabase, ChatQueries } from '@/lib/supabase'

const chatQueries = new ChatQueries(supabase)

// Create a new session
const newSession = await chatQueries.createSession({
  id: crypto.randomUUID(),
  title: 'New Chat Session',
  userId: user.id,
  createdAt: new Date(),
  updatedAt: new Date()
})

// Save messages
const messages = [
  {
    id: crypto.randomUUID(),
    content: 'Hello, AI!',
    role: 'user' as const,
    timestamp: new Date(),
    sessionId: newSession.id
  },
  {
    id: crypto.randomUUID(),
    content: 'Hello! How can I help you?',
    role: 'assistant' as const,
    timestamp: new Date(),
    sessionId: newSession.id
  }
]

await chatQueries.saveMessages(newSession.id, messages)

// Get session with messages
const session = await chatQueries.getSession(newSession.id)

// Get user sessions
const userSessions = await chatQueries.getUserSessions(user.id, 20)
```

### Authentication Example

```typescript
// Using auth queries
import { supabase, AuthQueries } from '@/lib/supabase'

const authQueries = new AuthQueries(supabase)

// Sign up
const { user } = await authQueries.signUp(
  'user@example.com', 
  'securePassword123',
  { full_name: 'John Doe' }
)

// Sign in
const { session } = await authQueries.signInWithPassword(
  'user@example.com',
  'securePassword123'
)

// Update profile
const profile = await authQueries.updateProfile(user.id, {
  full_name: 'John Smith',
  avatar_url: 'https://example.com/avatar.jpg'
})

// OAuth sign in
await authQueries.signInWithOAuth('google')
```

## API Route Examples

### Creating Custom API Route

```typescript
// app/api/my-feature/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createAIProviderFromEnv } from '@/lib/ai/utils'

export async function POST(request: NextRequest) {
  try {
    // Parse request
    const { query } = await request.json()

    // Authenticate
    const supabase = createServerSupabaseClient()
    const { data: { user }, error } = await supabase.auth.getUser()

    if (error || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Process with AI
    const aiProvider = createAIProviderFromEnv()
    const response = await aiProvider.complete([
      { role: 'user', content: query }
    ])

    // Save to database (optional)
    // await saveToDatabase(user.id, query, response)

    return NextResponse.json({ response })

  } catch (error) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
```

## Shared Components Usage

### Using UI Components

```tsx
// Using shared components
import { 
  Button, 
  Input, 
  Card, 
  CardHeader, 
  CardTitle, 
  CardContent 
} from '@/shared/components/ui'

export function MyComponent() {
  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Login Form</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Input 
          type="email" 
          placeholder="Enter your email" 
        />
        <Input 
          type="password" 
          placeholder="Enter your password" 
        />
        <Button className="w-full">
          Sign In
        </Button>
      </CardContent>
    </Card>
  )
}
```

### Using Shared Hooks

```tsx
// Using shared hooks
import { useLocalStorage, useDebounce } from '@/shared/hooks'
import { useState } from 'react'

export function SearchComponent() {
  const [query, setQuery] = useState('')
  const [favorites, setFavorites] = useLocalStorage<string[]>('favorites', [])
  const debouncedQuery = useDebounce(query, 300)

  // debouncedQuery will only update 300ms after user stops typing
  useEffect(() => {
    if (debouncedQuery) {
      performSearch(debouncedQuery)
    }
  }, [debouncedQuery])

  const addToFavorites = (item: string) => {
    setFavorites(prev => [...prev, item])
  }

  return (
    <div>
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search..."
      />
      
      <div>
        <h3>Favorites: {favorites.length}</h3>
        {favorites.map(item => (
          <div key={item}>{item}</div>
        ))}
      </div>
    </div>
  )
}
```

### Using Utilities

```tsx
// Using format utilities
import { 
  formatRelativeTime, 
  formatNumber, 
  formatBytes,
  truncateText,
  cn 
} from '@/shared/utils'

export function MessageItem({ message, timestamp, size }) {
  return (
    <div className={cn(
      "p-4 border rounded-lg",
      message.role === 'user' && "bg-blue-50",
      message.role === 'assistant' && "bg-gray-50"
    )}>
      <p>{truncateText(message.content, 200)}</p>
      <div className="flex justify-between text-sm text-gray-500 mt-2">
        <span>{formatRelativeTime(timestamp)}</span>
        <span>{formatBytes(size)}</span>
      </div>
    </div>
  )
}
```

## Form Handling Example

```tsx
// Complete form example with validation
import { useState } from 'react'
import { Button, Input, Card, CardHeader, CardTitle, CardContent } from '@/shared/components/ui'
import { isValidEmail, validatePassword } from '@/shared/utils'

interface FormData {
  email: string
  password: string
  confirmPassword: string
}

interface FormErrors {
  email?: string
  password?: string[]
  confirmPassword?: string
}

export function SignUpForm() {
  const [formData, setFormData] = useState<FormData>({
    email: '',
    password: '',
    confirmPassword: ''
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {}

    // Email validation
    if (!formData.email) {
      newErrors.email = 'Email is required'
    } else if (!isValidEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email'
    }

    // Password validation
    const passwordValidation = validatePassword(formData.password)
    if (!passwordValidation.isValid) {
      newErrors.password = passwordValidation.errors
    }

    // Confirm password
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setIsSubmitting(true)
    try {
      // Handle form submission
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (response.ok) {
        // Handle success
        console.log('Account created successfully')
      }
    } catch (error) {
      console.error('Signup error:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleChange = (field: keyof FormData) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value
    }))
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: undefined
      }))
    }
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Create Account</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Input
              type="email"
              placeholder="Email"
              value={formData.email}
              onChange={handleChange('email')}
            />
            {errors.email && (
              <p className="text-red-500 text-sm mt-1">{errors.email}</p>
            )}
          </div>

          <div>
            <Input
              type="password"
              placeholder="Password"
              value={formData.password}
              onChange={handleChange('password')}
            />
            {errors.password && (
              <div className="text-red-500 text-sm mt-1">
                {errors.password.map(error => (
                  <p key={error}>{error}</p>
                ))}
              </div>
            )}
          </div>

          <div>
            <Input
              type="password"
              placeholder="Confirm Password"
              value={formData.confirmPassword}
              onChange={handleChange('confirmPassword')}
            />
            {errors.confirmPassword && (
              <p className="text-red-500 text-sm mt-1">{errors.confirmPassword}</p>
            )}
          </div>

          <Button 
            type="submit" 
            className="w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Creating Account...' : 'Create Account'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
```

These examples demonstrate the key patterns and usage scenarios for the AI App Boilerplate. Each example follows the established conventions and showcases the feature-driven architecture in action.