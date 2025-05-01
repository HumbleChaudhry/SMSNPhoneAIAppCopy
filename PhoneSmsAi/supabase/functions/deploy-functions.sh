#!/bin/bash

# Script to deploy Supabase Edge Functions
echo "Deploying Edge Functions..."

# Deploy send-invite-email function
echo "Deploying send-invite-email function..."
npx supabase functions deploy send-invite-email --no-verify-jwt

# Set secrets for Supabase functions to interact with Auth
echo "Setting secrets for Supabase integration..."
npx supabase secrets set SUPABASE_URL=$(npx supabase status | grep REST | awk '{print $3}')
npx supabase secrets set SUPABASE_SERVICE_ROLE_KEY=$(npx supabase status | grep service_role | awk '{print $5}')

echo "Deployment complete!"
echo ""
echo "Important: Make sure your Supabase Auth SMTP settings are configured correctly."
echo "You can set them in the Supabase dashboard under Authentication > Email Templates." 