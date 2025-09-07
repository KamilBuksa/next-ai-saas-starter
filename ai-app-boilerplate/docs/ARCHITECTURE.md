# Architecture Guide

This document explains the architectural decisions, patterns, and principles behind the AI App Boilerplate.

## Architecture Overview

The AI App Boilerplate follows a **Feature-Driven Architecture** with clear separation of concerns and modern development practices.

```
┌─────────────────────────────────────────────────────────────┐
│                    User Interface                           │
│  ┌─────────────────┐  ┌─────────────────┐                  │
│  │  Next.js Pages  │  │ React Components │                  │
│  └─────────────────┘  └─────────────────┘                  │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│                   Feature Layer                             │
│  ┌───────────┐  ┌─────────┐  ┌──────────┐  ┌───────────┐   │
│  │   Chat    │  │   AI    │  │   Auth   │  │ Analytics │   │
│  │           │  │ Models  │  │          │  │           │   │
│  └───────────┘  └─────────┘  └──────────┘  └───────────┘   │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│                   Service Layer                             │
│  ┌─────────────────┐  ┌─────────────────┐                  │
│  │  AI Providers   │  │  Database ORM   │                  │
│  └─────────────────┘  └─────────────────┘                  │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│                Infrastructure Layer                         │
│  ┌───────────┐  ┌─────────────┐  ┌─────────────────┐       │
│  │  Next.js  │  │  Supabase   │  │  External APIs  │       │
│  │   API     │  │ PostgreSQL  │  │  (OpenAI, etc.) │       │
│  └───────────┘  └─────────────┘  └─────────────────┘       │
└─────────────────────────────────────────────────────────────┘
```

## Core Principles

### 1. Feature-Driven Organization

**Problem**: Traditional folder-by-type structures become difficult to navigate as applications grow.

**Solution**: Organize code by business features, not technical concerns.

```
❌ Bad: Organized by file type
/components
  ├── ChatInterface.tsx
  ├── MessageBubble.tsx
  └── UserProfile.tsx
/hooks
  ├── useChat.ts
  ├── useAuth.ts
  └── useProfile.ts

✅ Good: Organized by feature
/features
  ├── /chat
  │   ├── /components
  │   ├── /hooks
  │   └── /services
  └── /auth
      ├── /components
      ├── /hooks
      └── /services
```

**Benefits**:
- **Easier navigation** - related code is co-located
- **Better maintainability** - changes are isolated to features
- **Team scalability** - teams can own entire features
- **Code reusability** - clear public APIs between features

### 2. Dependency Direction

```
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│     App      │───▶│   Features   │───▶│    Shared    │
│   Routes     │    │ (Chat, Auth) │    │  (UI, Utils) │
└──────────────┘    └──────────────┘    └──────────────┘
                            │
                            ▼
                    ┌──────────────┐
                    │     Lib      │
                    │ (AI, DB)     │
                    └──────────────┘
```

**Rules**:
- App routes can depend on features and shared modules
- Features can depend on shared modules and lib
- Features should NOT depend on other features directly
- Shared modules should be pure (no external dependencies)
- Lib modules handle external service integration

### 3. Public API Pattern

Each feature exports a clean public API through `index.ts`:

```typescript
// /features/chat/index.ts - Public API
export { ChatInterface } from './components/chat-interface'
export { useChat } from './hooks/use-chat'
export type { ChatMessage, ChatSession } from './types/chat.types'

// Private internals not exported
// ./components/internal-component.tsx
// ./utils/private-helpers.ts
```

**Benefits**:
- **Clear contracts** between modules
- **Encapsulation** of implementation details  
- **Easier refactoring** - internal changes don't break consumers
- **Better documentation** - explicit public surface

## Layer Responsibilities

### App Layer (`/app`)
- **Next.js App Router** pages and layouts
- **API Routes** for external communication
- **Route Groups** for organization
- **Middleware** for request processing

```typescript
// app/(dashboard)/chat/page.tsx
import { ChatInterface } from '@/features/chat'

export default function ChatPage() {
  return <ChatInterface />
}
```

### Feature Layer (`/src/features`)
- **Business logic** implementation
- **Domain-specific** components and hooks
- **Feature state** management
- **Public APIs** for the feature

```typescript
// /features/chat structure
/chat
├── /components     # UI components specific to chat
├── /hooks         # React hooks for chat logic
├── /services      # Business logic and API calls
├── /types         # TypeScript type definitions
└── index.ts       # Public API exports
```

### Shared Layer (`/src/shared`)
- **Reusable components** across features
- **Common utilities** and helpers
- **Global types** and constants
- **Generic hooks** (not feature-specific)

```typescript
// /shared structure
/shared
├── /components    # Reusable UI components
│   └── /ui       # Design system components
├── /hooks        # Generic React hooks
├── /utils        # Pure utility functions
├── /constants    # Application constants
└── /types        # Global type definitions
```

### Lib Layer (`/src/lib`)
- **External service** integration
- **Third-party** library configuration
- **Infrastructure** concerns
- **Provider abstractions**

```typescript
// /lib structure
/lib
├── /ai           # AI provider integrations
├── /supabase     # Database client and queries
├── /validations  # Schema validations
└── /config       # Configuration utilities
```

## Key Patterns

### 1. Provider Pattern

Abstract external services behind interfaces:

```typescript
// Abstract interface
interface AIProvider {
  stream(messages: AIMessage[]): AsyncGenerator<AIStreamChunk>
  complete(messages: AIMessage[]): Promise<string>
}

// Concrete implementations
class OpenAIProvider implements AIProvider { ... }
class AnthropicProvider implements AIProvider { ... }

// Factory for creation
function createAIProvider(type: string, config: Config): AIProvider {
  switch (type) {
    case 'openai': return new OpenAIProvider(config)
    case 'anthropic': return new AnthropicProvider(config)
  }
}
```

**Benefits**:
- **Swappable implementations** - easy provider switching
- **Testability** - mock providers for testing
- **Consistency** - unified interface across providers

### 2. Query Pattern

Centralize database operations in query classes:

```typescript
// Centralized database operations
class ChatQueries {
  constructor(private supabase: SupabaseClient) {}
  
  async createSession(session: ChatSession): Promise<ChatSession> { ... }
  async getSession(id: string): Promise<ChatSession | null> { ... }
  async saveMessages(sessionId: string, messages: ChatMessage[]): Promise<void> { ... }
}

// Usage in features
const chatQueries = new ChatQueries(supabase)
const session = await chatQueries.createSession(newSession)
```

**Benefits**:
- **Type safety** - full TypeScript support
- **Reusability** - shared across components
- **Testability** - easy to mock database operations

### 3. Hook Pattern

Encapsulate complex state logic in custom hooks:

```typescript
// Custom hook with complex state
export function useChat(): UseChatReturn {
  const [state, setState] = useState<ChatState>({
    messages: [],
    isStreaming: false,
    // ... more state
  })

  const sendMessage = useCallback(async (content: string) => {
    // Complex streaming logic
  }, [])

  return { ...state, sendMessage }
}

// Simple component usage
function ChatComponent() {
  const { messages, sendMessage, isStreaming } = useChat()
  // Component only handles UI
}
```

**Benefits**:
- **Separation of concerns** - logic separate from UI
- **Reusability** - hooks can be shared
- **Testability** - test logic independently

## Data Flow

### Request Flow
```
1. User interaction (button click, form submit)
   ↓
2. Component event handler
   ↓
3. Custom hook (useChat, useAuth)
   ↓
4. Service layer (ChatService, AuthService)
   ↓
5. API route (/api/ai/stream)
   ↓
6. External service (OpenAI, Supabase)
   ↓
7. Response back through the chain
```

### State Management
```
┌─────────────────┐
│   Local State   │  ← Component-level state (useState)
│   (UI state)    │
└─────────────────┘
┌─────────────────┐
│  Feature State  │  ← Feature-level state (custom hooks)
│  (useChat)      │
└─────────────────┘
┌─────────────────┐
│  Server State   │  ← Database/API state (Supabase)
│  (Database)     │
└─────────────────┘
```

## Type Safety Strategy

### 1. Database-First Types
Generate TypeScript types from database schema:

```bash
# Generate types from Supabase
supabase gen types typescript --local > src/lib/supabase/database.types.ts
```

### 2. API Contract Types
Share types between client and server:

```typescript
// Shared types
interface ChatRequest {
  messages: AIMessage[]
  sessionId: string
}

interface ChatResponse {
  message: ChatMessage
  usage: UsageInfo
}

// API route
export async function POST(req: NextRequest): Promise<NextResponse<ChatResponse>> { ... }

// Client usage
const response: ChatResponse = await fetch('/api/chat', { ... }).then(r => r.json())
```

### 3. Feature Type Isolation
Each feature manages its own types:

```typescript
// /features/chat/types/chat.types.ts
export interface ChatMessage { ... }
export interface ChatSession { ... }

// /features/auth/types/auth.types.ts  
export interface UserProfile { ... }
export interface AuthState { ... }
```

## Error Handling Strategy

### 1. Layered Error Handling

```typescript
// Service layer - structured errors
class ChatService {
  async sendMessage(content: string): Promise<ChatMessage> {
    try {
      // API call
    } catch (error) {
      throw new ChatServiceError('Failed to send message', error)
    }
  }
}

// Hook layer - user-friendly errors
export function useChat() {
  const [error, setError] = useState<string | null>(null)
  
  const sendMessage = async (content: string) => {
    try {
      await chatService.sendMessage(content)
    } catch (error) {
      setError('Unable to send message. Please try again.')
    }
  }
}

// Component layer - UI feedback
function ChatInterface() {
  const { error, clearError } = useChat()
  
  return (
    <>
      {error && (
        <ErrorAlert message={error} onClose={clearError} />
      )}
    </>
  )
}
```

### 2. Graceful Degradation

Features should work even when dependencies fail:

```typescript
// AI provider with fallback
async function getAIResponse(messages: AIMessage[]): Promise<string> {
  try {
    return await primaryProvider.complete(messages)
  } catch (error) {
    console.warn('Primary AI provider failed, using fallback')
    return await fallbackProvider.complete(messages)
  }
}
```

## Performance Patterns

### 1. Component Lazy Loading
```typescript
// Lazy load heavy components
const ChatInterface = lazy(() => import('@/features/chat').then(m => ({ 
  default: m.ChatInterface 
})))

function App() {
  return (
    <Suspense fallback={<Loading />}>
      <ChatInterface />
    </Suspense>
  )
}
```

### 2. Query Optimization
```typescript
// Selective data fetching
const session = await chatQueries.getSession(sessionId, {
  includeMessages: false // Skip heavy message data if not needed
})
```

### 3. Streaming Responses
```typescript
// Stream AI responses for better UX
for await (const chunk of aiProvider.stream(messages)) {
  updateUIWithChunk(chunk)
}
```

## Security Considerations

### 1. Row Level Security (RLS)
All database operations respect user permissions:

```sql
-- Enable RLS on tables
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;

-- Users can only access their own sessions
CREATE POLICY "Users can access their own sessions" ON chat_sessions
  FOR ALL USING (user_id = auth.uid());
```

### 2. API Route Authentication
```typescript
// Authenticate all API routes
export async function POST(request: NextRequest) {
  const supabase = createServerSupabaseClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  
  // Continue with authenticated logic
}
```

### 3. Input Validation
```typescript
// Validate all inputs with Zod
const ChatMessageSchema = z.object({
  content: z.string().min(1).max(4000),
  sessionId: z.string().uuid()
})

// In API route
const { content, sessionId } = ChatMessageSchema.parse(await request.json())
```

## Testing Strategy

### 1. Layer-Specific Testing
- **Components**: React Testing Library for UI logic
- **Hooks**: Custom hook testing utilities
- **Services**: Jest unit tests with mocked dependencies  
- **API Routes**: Integration tests with test database

### 2. Test Structure
```
/src/features/chat
├── /components
│   ├── chat-interface.tsx
│   └── chat-interface.test.tsx
├── /hooks
│   ├── use-chat.ts
│   └── use-chat.test.ts
└── /services
    ├── chat-service.ts
    └── chat-service.test.ts
```

This architecture provides a solid foundation for building scalable AI applications while maintaining code quality, developer experience, and long-term maintainability.