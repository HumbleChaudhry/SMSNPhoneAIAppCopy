#!/bin/bash

# Deploy script for the send-invite-email Edge Function
# Compatible with Supabase v2

# Set these variables for your project
PROJECT_REF="your-project-ref"
SUPABASE_URL="https://your-project-id.supabase.co"

# Exit on any error
set -e

echo "Deploying send-invite-email Edge Function..."
echo "This function will send emails using your Supabase project's SMTP settings."

# Check if supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo "Error: supabase CLI is not installed."
    echo "Please install it first: npm install -g supabase"
    exit 1
fi

# Deploy the function without JWT verification (needed for admin API)
echo "Deploying function to Supabase..."
supabase functions deploy send-invite-email --no-verify-jwt --project-ref $PROJECT_REF

# Set environment variables
echo "Setting environment variables..."
supabase secrets set SUPABASE_URL=$SUPABASE_URL --project-ref $PROJECT_REF

echo "🚀 Deployment complete!"
echo ""
echo "⚠️ IMPORTANT: Don't forget to set your SUPABASE_SERVICE_ROLE_KEY in the Supabase dashboard."
echo "Go to Project Settings > API > Service Role Key and copy the key."
echo "Then run: supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your-key --project-ref $PROJECT_REF"
echo ""
echo "📧 Make sure you've properly configured SMTP settings in Supabase Auth:"
echo "1. Go to Authentication > Email Settings"
echo "2. Set up your SMTP server details (server, port, user, password)"
echo "3. Set the sender email address to a verified domain"
echo ""
echo "📝 NOTE: This function uses Supabase v2 to send emails through your configured SMTP settings."
echo ""
echo "📝 NOTE: This function is using Supabase v2 syntax but skips actual email functionality."
echo ""
echo "⚠️ IMPORTANT: Don't forget to set your SUPABASE_SERVICE_ROLE_KEY in the Supabase dashboard."
echo "Go to Project Settings > API > Service Role Key and copy the key."
echo "Then run: supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your-key --project-ref $PROJECT_REF"
echo ""
echo "📧 Make sure to configure the 'invite-user' email template in Supabase Auth."
echo "Go to Authentication > Email Templates and create a new Custom template."
echo "Variables available in the template: {{ company_name }}, {{ inviter_email }}, {{ role }}, {{ message }}, {{ invitation_link }}"
echo ""
echo "📝 NOTE: This function uses Supabase v2 with proper admin API syntax." 