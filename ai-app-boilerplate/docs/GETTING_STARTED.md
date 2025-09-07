# Getting Started

This guide will help you set up and run the AI App Boilerplate locally.

## Prerequisites

- **Node.js 18+** - [Download Node.js](https://nodejs.org/)
- **npm or yarn** - Package manager (comes with Node.js)
- **Supabase account** - [Create account](https://supabase.com)
- **AI Provider API Key** - OpenAI or Anthropic account

## Quick Setup

### 1. Clone and Install

```bash
# Clone the repository
git clone [your-repo-url]
cd ai-app-boilerplate

# Install dependencies
npm install
```

### 2. Environment Configuration

Create a `.env.local` file in the root directory:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# AI Provider Configuration (choose one or both)
# OpenAI
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-3.5-turbo
OPENAI_TEMPERATURE=0.7
OPENAI_MAX_TOKENS=1024

# Anthropic
ANTHROPIC_API_KEY=your_anthropic_api_key
ANTHROPIC_MODEL=claude-3-sonnet-20240229
ANTHROPIC_TEMPERATURE=0.7
ANTHROPIC_MAX_TOKENS=1024

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Database Setup

Initialize Supabase locally:

```bash
# Install Supabase CLI
npm install supabase --save-dev

# Initialize Supabase
npx supabase init

# Start local Supabase
npx supabase start

# Run migrations
npx supabase db reset
```

### 4. Generate Database Types

```bash
# Generate TypeScript types from database schema
npm run supabase:gen-types
```

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see your app.

## Project Structure Overview

```
/ai-app-boilerplate
├── /app                     # Next.js App Router
│   ├── /api                 # API endpoints
│   ├── /(dashboard)         # Protected app routes
│   └── /(marketing)         # Public marketing pages
├── /src
│   ├── /features            # Feature-based modules
│   │   ├── /chat           # Chat functionality
│   │   ├── /ai-models      # AI model management
│   │   └── /auth           # Authentication
│   ├── /shared             # Shared components & utilities
│   └── /lib                # External service integrations
└── /supabase               # Database migrations & functions
```

## Key Features

### 🤖 AI Integration
- **Multiple Providers**: OpenAI and Anthropic support
- **Streaming Responses**: Real-time chat experience
- **Embeddings**: Text embedding generation
- **Provider Abstraction**: Easy switching between AI services

### 🗄️ Database & Auth
- **Supabase Integration**: PostgreSQL with real-time features
- **Row Level Security**: Built-in data protection
- **Authentication**: Email, OAuth, magic links
- **Type Safety**: Auto-generated TypeScript types

### 🎨 Modern UI
- **Tailwind CSS**: Utility-first styling
- **shadcn/ui Components**: High-quality React components
- **Responsive Design**: Mobile-first approach
- **Dark Mode**: Built-in theme switching

### 🏗️ Architecture
- **Feature-Driven**: Organized by business domains
- **TypeScript First**: Complete type safety
- **Modular Design**: Clean separation of concerns
- **Scalable Structure**: Grows with your application

## Next Steps

1. **Explore the Examples**: Check out the chat feature implementation
2. **Add Your Features**: Create new features in `/src/features/`
3. **Customize UI**: Modify components in `/src/shared/components/`
4. **Configure AI**: Adjust AI providers in `/src/lib/ai/`
5. **Deploy**: Deploy to Vercel with one click

## Common Issues

### "Cannot find module" errors
Make sure you've installed dependencies and configured absolute imports correctly.

### Supabase connection issues
Verify your environment variables and ensure Supabase is running locally.

### AI API errors
Check your API keys and rate limits with your AI provider.

## Need Help?

- 📚 [Documentation](./README.md)
- 💬 [Examples](./EXAMPLES.md)
- 🏗️ [Architecture Guide](./ARCHITECTURE.md)
- 🚀 [Deployment Guide](./DEPLOYMENT.md)