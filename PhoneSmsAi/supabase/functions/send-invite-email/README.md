# Send Invitation Email Edge Function

This Edge Function is designed to send custom invitation emails without creating users prematurely in the auth system. It uses Supabase v2 with the proper admin API.

## How It Works

1. The function receives an invitation request with user and company details
2. It generates an invitation link if not provided
3. It uses the Supabase v2 Auth Admin API to send a custom email template
4. It doesn't create a user account until the invitation is accepted

## Deployment Instructions

### Prerequisites
- Supabase CLI installed (`npm install -g supabase`)
- Supabase project with service role key

### Deploy the Function
```bash
# Navigate to the supabase directory
cd supabase

# Deploy the function (no JWT verification required for this function)
supabase functions deploy send-invite-email --no-verify-jwt --project-ref your-project-ref
```

### Set Required Environment Variables
```bash
# Set environment variables
supabase secrets set SUPABASE_URL="https://your-project-id.supabase.co" --project-ref your-project-ref
supabase secrets set SUPABASE_SERVICE_ROLE_KEY="your-service-role-key" --project-ref your-project-ref
```

## Email Template Configuration

This function requires an email template named `invite-user` to be configured in your Supabase project:

1. Go to Supabase Dashboard > Authentication > Email Templates
2. Create a new template named `invite-user` (or copy the template from the provided email-template-example.html)
3. In the Supabase dashboard, set the template as "Custom" type (not Magic Link or Confirmation)
4. Configure it with the following variables:
   - `{{ company_name }}` - The name of the company sending the invitation
   - `{{ inviter_email }}` - Email of the person who sent the invitation
   - `{{ role }}` - Role the invitee will have in the company
   - `{{ message }}` - Optional custom message from inviter
   - `{{ invitation_link }}` - The link to accept the invitation
   - `{{ has_message }}` - Boolean flag indicating if there's a message

## Client-Side Usage Example (Supabase v2)

```typescript
const sendInvitationEmail = async ({
  email,
  inviteLink,
  companyName,
  inviterEmail,
  role
}) => {
  const { data, error } = await supabase.functions.invoke('send-invite-email', {
    body: {
      email,
      invitation_link: inviteLink,
      company_name: companyName,
      inviter_email: inviterEmail,
      role
    }
  });
  
  if (error) {
    console.error('Error sending invitation:', error);
    throw error;
  }
  
  return data;
};
```

## Troubleshooting

If you encounter issues:

1. Check your Supabase Edge Function logs in the Supabase dashboard
2. Verify your email template is correctly configured as a "Custom" template (not Magic Link)
3. Ensure your service role key has proper permissions
4. Check CORS settings if invoking from a frontend application
5. Make sure you're using Supabase v2 client libraries (supabase-js@2.x)

## Security Considerations

This function uses the service role key, which has admin privileges. Make sure to:

1. Keep your service role key secure and never expose it in client code
2. Implement proper input validation in the Edge Function
3. Set up appropriate RLS policies for your database tables
4. Set the `--no-verify-jwt` flag when deploying this function since it uses the admin API 