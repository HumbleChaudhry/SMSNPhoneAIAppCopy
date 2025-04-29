# Supabase Authentication Setup

This document outlines how to set up Supabase authentication for the ClientComm application.

## 1. Create a Supabase Project

1. Go to [Supabase](https://supabase.com/) and sign up or log in
2. Create a new project
3. Note your project URL and anon key (you'll need these for your `.env.local` file)

## 2. Configure Authentication

### Set up Email Authentication

1. In your Supabase dashboard, go to **Authentication** > **Providers**
2. Make sure **Email** is enabled
3. Configure email templates if desired
4. Enable "Confirm email" option to require email verification
5. Customize the email confirmation template with your branding

### Configure URL Settings

1. Go to **Authentication** > **URL Configuration**
2. Set **Site URL** to `https://clientcomm.app` (or your production URL)
3. Under **Redirect URLs**, add both:
   - `https://clientcomm.app/auth/callback`
   - `clientcomm://auth/callback`

The first URL is for web authentication, and the second is for mobile app authentication.

## 3. Configure Your Environment

1. Copy `.env.local.example` to `.env.local`
2. Fill in your Supabase URL and anon key:

```
NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
NEXT_PUBLIC_APP_URL=https://clientcomm.app
```

## 4. Email Confirmation Flow

When a user signs up, they will:

1. Receive a confirmation email with a verification link
2. Clicking the link will redirect them to `/auth/callback` with a verification code
3. The callback route will process the code and redirect to `/auth/confirmed`
4. The confirmation page will show a success message and redirect to the login page
5. The user can now log in with their verified account

## 5. Testing Authentication

1. Run your application locally
2. Try signing up and check for the confirmation email
3. Click the verification link and confirm you're redirected to the confirmation page
4. Try logging in with your verified account
5. Verify that the entire authentication flow works correctly

## 6. Mobile App Integration

For mobile app integration, make sure your mobile app is configured to handle the deep link:

```
clientcomm://auth/callback
```

This allows the mobile app to receive the authentication token after a user signs in.
