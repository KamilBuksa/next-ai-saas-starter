# Deployment Guide

This guide covers deploying your AI App Boilerplate to production environments.

## Quick Deploy to Vercel

### 1. One-Click Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-org/ai-app-boilerplate&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY,SUPABASE_SERVICE_ROLE_KEY,OPENAI_API_KEY&project-name=my-ai-app)

### 2. Manual Deployment

```bash
# Install Vercel CLI
npm install -g vercel

# Login to Vercel
vercel login

# Deploy
vercel --prod
```

### 3. Configure Environment Variables

In your Vercel project settings, add these environment variables:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_production_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_production_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_production_service_role_key

# AI Providers
OPENAI_API_KEY=your_openai_key
ANTHROPIC_API_KEY=your_anthropic_key

# Optional: Specify models and settings
OPENAI_MODEL=gpt-3.5-turbo
ANTHROPIC_MODEL=claude-3-sonnet-20240229
```

## Database Setup (Supabase)

### 1. Create Production Database

1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Wait for database to initialize
4. Note your project URL and API keys

### 2. Run Migrations

```bash
# Link to your production project
supabase link --project-ref your-project-ref

# Push database schema
supabase db push

# Or run migrations manually
supabase migration up
```

### 3. Database Schema

Create these tables in your Supabase database:

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table
CREATE TABLE profiles (
  id UUID REFERENCES auth.users PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Chat sessions table
CREATE TABLE chat_sessions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  message_count INTEGER DEFAULT 0,
  model_used TEXT,
  total_tokens INTEGER
);

-- Chat messages table
CREATE TABLE chat_messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  session_id UUID REFERENCES chat_sessions(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  token_count INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Usage analytics table
CREATE TABLE usage_analytics (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  details JSONB,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  session_id UUID REFERENCES chat_sessions(id) ON DELETE SET NULL
);

-- Row Level Security Policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_analytics ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Chat sessions policies
CREATE POLICY "Users can manage their own sessions" ON chat_sessions
  FOR ALL USING (auth.uid() = user_id);

-- Chat messages policies
CREATE POLICY "Users can manage messages in their sessions" ON chat_messages
  FOR ALL USING (
    auth.uid() IN (
      SELECT user_id FROM chat_sessions WHERE id = session_id
    )
  );

-- Analytics policies
CREATE POLICY "Users can view their own analytics" ON usage_analytics
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert analytics" ON usage_analytics
  FOR INSERT WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX idx_chat_sessions_user_id ON chat_sessions(user_id);
CREATE INDEX idx_chat_sessions_updated_at ON chat_sessions(updated_at DESC);
CREATE INDEX idx_chat_messages_session_id ON chat_messages(session_id);
CREATE INDEX idx_chat_messages_timestamp ON chat_messages(timestamp DESC);
CREATE INDEX idx_usage_analytics_user_id ON usage_analytics(user_id);
CREATE INDEX idx_usage_analytics_timestamp ON usage_analytics(timestamp DESC);

-- Functions and Triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_chat_sessions_updated_at
  BEFORE UPDATE ON chat_sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### 4. Enable Realtime (Optional)

```sql
-- Enable realtime for tables you want to subscribe to
ALTER PUBLICATION supabase_realtime ADD TABLE chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE chat_sessions;
```

## Environment-Specific Configurations

### Development
```env
# .env.local
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_local_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_local_service_role_key

# Use test/development API keys
OPENAI_API_KEY=your_dev_openai_key
ANTHROPIC_API_KEY=your_dev_anthropic_key
```

### Staging
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-staging-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_staging_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_staging_service_role_key

# Production API keys with rate limits
OPENAI_API_KEY=your_staging_openai_key
ANTHROPIC_API_KEY=your_staging_anthropic_key
```

### Production
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-prod-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_prod_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_prod_service_role_key

# Production API keys
OPENAI_API_KEY=your_prod_openai_key
ANTHROPIC_API_KEY=your_prod_anthropic_key

# Optional: Production optimizations
OPENAI_TEMPERATURE=0.7
OPENAI_MAX_TOKENS=1024
ANTHROPIC_TEMPERATURE=0.7
ANTHROPIC_MAX_TOKENS=1024
```

## Custom Domain Setup

### 1. Add Domain to Vercel
1. Go to your project settings in Vercel
2. Navigate to "Domains"
3. Add your custom domain
4. Follow DNS configuration instructions

### 2. Update Environment Variables
```env
NEXT_PUBLIC_APP_URL=https://yourdomain.com
```

### 3. Update Supabase Auth Settings
1. Go to Supabase project settings
2. Navigate to "Authentication" → "URL Configuration"
3. Add your domain to "Site URL"
4. Add redirect URLs for OAuth providers

## Performance Optimization

### 1. Build Optimizations

```javascript
// next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable static exports for marketing pages
  output: 'standalone',
  
  // Optimize images
  images: {
    domains: ['your-supabase-project.supabase.co'],
    formats: ['image/webp', 'image/avif'],
  },
  
  // Enable gzip compression
  compress: true,
  
  // Optimize bundle
  experimental: {
    optimizeCss: true,
    optimizePackageImports: [
      '@radix-ui/react-icons',
      'lucide-react',
    ],
  },
}

module.exports = nextConfig
```

### 2. Database Optimization

```sql
-- Add database indexes for better query performance
CREATE INDEX CONCURRENTLY idx_chat_messages_session_timestamp 
ON chat_messages(session_id, timestamp DESC);

CREATE INDEX CONCURRENTLY idx_chat_sessions_user_updated 
ON chat_sessions(user_id, updated_at DESC);

-- Add partial indexes for common queries
CREATE INDEX CONCURRENTLY idx_active_sessions 
ON chat_sessions(user_id, updated_at DESC) 
WHERE message_count > 0;
```

### 3. Caching Strategy

```typescript
// lib/cache.ts
const CACHE_DURATION = {
  USER_SESSIONS: 5 * 60, // 5 minutes
  AI_RESPONSES: 60 * 60, // 1 hour
  STATIC_DATA: 24 * 60 * 60, // 24 hours
}

// Implement caching in API routes
export async function GET(request: NextRequest) {
  const cacheKey = `sessions-${userId}`
  const cached = await redis.get(cacheKey)
  
  if (cached) {
    return NextResponse.json(JSON.parse(cached))
  }
  
  const sessions = await chatQueries.getUserSessions(userId)
  await redis.setex(cacheKey, CACHE_DURATION.USER_SESSIONS, JSON.stringify(sessions))
  
  return NextResponse.json(sessions)
}
```

## Monitoring & Analytics

### 1. Error Tracking (Sentry)

```bash
npm install @sentry/nextjs
```

```javascript
// sentry.client.config.js
import { init } from '@sentry/nextjs'

init({
  dsn: process.env.SENTRY_DSN,
  tracesSampleRate: 1.0,
  environment: process.env.NODE_ENV,
})
```

### 2. Analytics (PostHog)

```typescript
// lib/analytics.ts
import { PostHog } from 'posthog-js'

export const posthog = new PostHog(
  process.env.NEXT_PUBLIC_POSTHOG_KEY!,
  {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://app.posthog.com',
  }
)

// Track events
posthog.capture('chat_message_sent', {
  session_id: sessionId,
  message_length: message.length,
})
```

### 3. Health Checks

```typescript
// app/api/health/route.ts
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    // Check database connection
    const supabase = createServerSupabaseClient()
    await supabase.from('profiles').select('id').limit(1)
    
    // Check AI provider
    const aiProvider = createAIProviderFromEnv()
    // Could add a simple test call here
    
    return NextResponse.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: 'healthy',
        ai_provider: 'healthy',
      }
    })
  } catch (error) {
    return NextResponse.json({
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
```

## Security Checklist

### Production Security
- [ ] Enable HTTPS (handled by Vercel automatically)
- [ ] Set up proper CORS policies
- [ ] Enable Supabase Row Level Security on all tables
- [ ] Use service role key only in server-side code
- [ ] Validate all API inputs with Zod schemas
- [ ] Set up rate limiting
- [ ] Enable CSP (Content Security Policy)
- [ ] Regular dependency updates

### API Security
```typescript
// middleware.ts - Rate limiting example
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const rateLimiter = new Map()

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/api/')) {
    const ip = request.ip ?? 'anonymous'
    const limit = 100 // requests per hour
    const windowMs = 60 * 60 * 1000 // 1 hour
    
    const now = Date.now()
    const userRequests = rateLimiter.get(ip) || []
    const recentRequests = userRequests.filter((time: number) => now - time < windowMs)
    
    if (recentRequests.length >= limit) {
      return NextResponse.json(
        { error: 'Too many requests' },
        { status: 429 }
      )
    }
    
    recentRequests.push(now)
    rateLimiter.set(ip, recentRequests)
  }
  
  return NextResponse.next()
}
```

## Backup & Recovery

### 1. Database Backups
Supabase automatically backs up your database daily. For critical applications, consider:

- Enable Point-in-Time Recovery (PITR) in Supabase
- Set up additional backup strategies if needed
- Test recovery procedures regularly

### 2. Environment Configuration Backup
```bash
# Export environment variables
vercel env pull .env.backup

# Store sensitive configs in secure location
# Never commit API keys to version control
```

## Cost Optimization

### 1. Supabase Costs
- Start with free tier (500MB database, 50MB file storage)
- Upgrade to Pro ($25/month) when needed
- Monitor database size and API usage

### 2. AI API Costs
- Implement request caching to reduce API calls
- Use streaming for better user experience
- Monitor token usage and set limits
- Consider using smaller models for simple tasks

### 3. Vercel Costs
- Free tier includes 100GB bandwidth
- Pro tier ($20/month) for custom domains and advanced features
- Monitor function execution time and requests

## Troubleshooting

### Common Issues

**1. Build Failures**
```bash
# Clear Next.js cache
rm -rf .next

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Check for TypeScript errors
npm run type-check
```

**2. Database Connection Issues**
```bash
# Verify environment variables
echo $NEXT_PUBLIC_SUPABASE_URL
echo $NEXT_PUBLIC_SUPABASE_ANON_KEY

# Test connection
supabase status
```

**3. AI API Issues**
```bash
# Test API keys
curl -H "Authorization: Bearer $OPENAI_API_KEY" \
  https://api.openai.com/v1/models

# Check rate limits and quotas
```

### Debug Mode
```typescript
// Enable debug logging in development
if (process.env.NODE_ENV === 'development') {
  console.log('Debug: AI Provider Config', {
    provider: aiProvider.getProviderName(),
    model: aiProvider.getModel(),
  })
}
```

This deployment guide should get your AI App Boilerplate running in production with proper security, monitoring, and optimization practices.