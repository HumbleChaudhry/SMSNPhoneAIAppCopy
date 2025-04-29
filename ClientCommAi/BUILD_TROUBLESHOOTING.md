# Build Troubleshooting

This document provides solutions for common build errors in the ClientComm application.

## Supabase Environment Variables

### Error: `supabaseUrl is required`

This error occurs when the Supabase environment variables are not set during the build process.

**Solution:**

1. Make sure you have set the following environment variables in your deployment platform (e.g., Vercel):

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

2. For local development, copy `.env.local.example` to `.env.local` and fill in your Supabase credentials.

## WebSocket Optional Dependencies

### Warning: `Module not found: Can't resolve 'bufferutil'` or `'utf-8-validate'`

These warnings occur because the WebSocket library used by Supabase has optional dependencies that can improve performance.

**Solution:**

These dependencies have been added to the project's `package.json`. If you're still seeing these warnings, run:

```bash
npm install bufferutil utf-8-validate
```

## Next.js Static Site Generation (SSG) Issues

If you're experiencing issues with static site generation for pages that use Supabase authentication:

**Solution:**

1. Make sure the pages that use Supabase authentication are marked as client components with `'use client'` at the top.

2. For server components that need to use Supabase, make sure to handle the case when environment variables are not available during build time.

3. Consider using dynamic rendering for authentication-related pages by adding a `dynamic = 'force-dynamic'` export to the page or route.

## Vercel Deployment

When deploying to Vercel:

1. Go to your project settings
2. Navigate to the "Environment Variables" section
3. Add the required Supabase environment variables
4. Redeploy your application

This should resolve most build errors related to Supabase authentication.
