#!/bin/bash

# Script to deploy Edge Functions to Supabase

echo "Deploying Edge Functions to Supabase..."

# Check if supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo "Error: supabase CLI is not installed."
    echo "Please install it first: npm install -g supabase"
    exit 1
fi

# Deploy the send-invite-email function
echo "Deploying send-invite-email function..."
supabase functions deploy send-invite-email --project-ref your-project-ref

# Add more functions to deploy as needed
# supabase functions deploy another-function

echo "Edge Functions deployed successfully!"
echo "Make sure to set the required environment variables in the Supabase dashboard:"
echo "- SUPABASE_URL"
echo "- SUPABASE_SERVICE_ROLE_KEY"
echo "- SMTP_API_URL"
echo "- SMTP_API_KEY"

echo "Done!" 