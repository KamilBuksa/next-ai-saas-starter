# AI App Boilerplate - Next.js + Supabase Architecture

Modern, scalable architecture for AI applications built with Next.js 15+ App Router and Supabase.

## 🏗️ Architecture Principles

### Feature-Driven Organization
- **Domain-based structure** - organize by business features, not file types
- **Colocation** - keep related files together
- **Public API pattern** - clean exports via index.js files
- **Evolutionary design** - structure grows with complexity

### Type-Safe Development
- **TypeScript-first** - complete typing from database to UI
- **Schema validation** - Zod for runtime type checking
- **Auto-generated types** - from Supabase schema

## 📁 Project Structure

```
/ai-app-boilerplate
├── /app                          # Next.js App Router
│   ├── /api                      # API Routes
│   │   ├── /ai                   # AI-specific endpoints
│   │   │   ├── /chat/route.ts    # Chat completions
│   │   │   ├── /stream/route.ts  # Streaming responses
│   │   │   └── /embeddings/route.ts
│   │   └── /auth                 # Supabase auth routes
│   ├── /(dashboard)              # Protected routes group
│   │   ├── /chat/page.tsx
│   │   └── /analytics/page.tsx
│   ├── /(marketing)              # Public routes group
│   │   ├── /page.tsx             # Landing page
│   │   └── /pricing/page.tsx
│   └── globals.css
├── /src                          # Source code
│   ├── /features                 # Feature-based organization
│   │   ├── /chat                 # Chat functionality
│   │   ├── /ai-models            # AI model management
│   │   ├── /analytics            # Usage analytics
│   │   └── /auth                 # Authentication
│   ├── /shared                   # Shared across features
│   │   ├── /components           # Reusable UI components
│   │   ├── /hooks               # Generic React hooks
│   │   ├── /utils               # Utility functions
│   │   ├── /constants           # App constants
│   │   └── /types               # Global TypeScript types
│   ├── /lib                     # External integrations
│   │   ├── /supabase           # Supabase client & queries
│   │   ├── /ai                 # AI providers abstraction
│   │   ├── /validations        # Zod schemas
│   │   └── /config            # App configuration
│   └── /styles                 # Global styles
├── /supabase                   # Supabase configuration
├── /tests                      # E2E tests
└── /docs                       # Documentation
```

## 🎯 Naming Conventions

### Files & Folders
- **Files**: `kebab-case.tsx` (e.g., `chat-interface.tsx`)
- **Folders**: `kebab-case` (e.g., `ai-models`)
- **Components**: `PascalCase` (e.g., `ChatInterface`)
- **Hooks**: `camelCase` with `use` prefix (e.g., `useChatStream`)
- **Types**: `PascalCase` with `.types.ts` suffix

### Import Organization
```typescript
// 1. External libraries
import { useState } from 'react'
import { createClient } from '@supabase/supabase-js'

// 2. Internal features (absolute imports)
import { ChatInterface } from '@/features/chat'
import { useAuth } from '@/features/auth'

// 3. Shared utilities
import { cn } from '@/shared/utils'
import type { ChatMessage } from '@/shared/types'
```

## 🔧 Key Patterns

### Feature Public API
Each feature exports its public interface through `index.ts`:

```typescript
// /features/chat/index.ts
export { ChatInterface } from './components/chat-interface'
export { useChat } from './hooks/use-chat'
export type { ChatMessage, ChatSession } from './types/chat.types'
```

### AI Provider Abstraction
Standardized interface for different AI providers:

```typescript
// /lib/ai/providers.ts
export abstract class AIProvider {
  abstract stream(messages: ChatMessage[]): AsyncIterable<string>
}
```

### Type-Safe Database Queries
Centralized, typed database operations:

```typescript
// /lib/supabase/queries/chat.ts
export async function saveChatSession(session: ChatSession) {
  // Type-safe Supabase operations
}
```

## 🚀 Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```

3. **Initialize Supabase**
   ```bash
   npx supabase init
   npx supabase start
   ```

4. **Run development server**
   ```bash
   npm run dev
   ```

## 🛠️ Development Workflow

1. **Create new feature** in `/src/features/[feature-name]`
2. **Add components, hooks, services** within feature folder
3. **Export public API** via feature's `index.ts`
4. **Import in app** using absolute paths
5. **Test** with co-located test files

## 📚 Best Practices

- **Keep features independent** - avoid cross-feature dependencies
- **Use TypeScript strictly** - no `any` types
- **Colocate related files** - tests, styles, types near components
- **Optimize for reading** - code is read more than written
- **Document public APIs** - especially for shared features

---

Built with modern patterns for scalable AI applications.