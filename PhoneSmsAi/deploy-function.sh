#!/bin/bash

# Deploy the updated Edge Function
npx supabase functions deploy send-invite-email

# Instructions in case of error
echo ""
echo "If the script fails to run with npx, you can try these manual steps:"
echo "1. Make sure Supabase CLI is installed globally with: npm install -g supabase"
echo "2. Run 'supabase functions deploy send-invite-email'"
echo "3. Or copy the updated index.ts directly from your local repository to the Supabase dashboard"
echo ""
echo "The key fix was removing the auth.admin.getUserByEmail and generateLink methods"
echo "which don't exist in Supabase JS client v2." 