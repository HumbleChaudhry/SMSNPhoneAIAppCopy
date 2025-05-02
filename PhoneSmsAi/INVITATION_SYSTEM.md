# Invitation System Implementation

## Overview

This implementation creates a robust invitation system using Supabase Edge Functions that:

1. Records invitation details in the database
2. Sends custom invitation emails using your configured SMTP settings
3. Uses Supabase v2 APIs properly
4. Tracks and manages pending invitations

## Components

### 1. Edge Function: send-invite-email

This Edge Function sends custom invitation emails using the SMTP settings configured in your Supabase project. 

Key features:
- Accepts invitation details (email, company, role, etc.)
- Generates invitation links if not provided
- Creates a custom HTML email with proper branding and all details
- Sends the email through your Supabase project's SMTP server

### 2. SQL Database Tables and Functions

The system leverages the `company_invitations` table to track invitations with:
- Unique tokens for secure access
- Expiration dates
- Role information
- Tracking of who sent the invitation

We've added a helper function `send_invitation_email()` to format invitation data consistently.

### 3. Email Templates

The emails sent include:
- Company name and branding
- Inviter information
- Role details
- Secure invitation link
- Custom message (if provided)

The HTML email template is embedded directly in the Edge Function, making it easy to customize.

## How to Use

### Sending Invitations

From your client code:
```typescript
// 1. Create the invitation record in the database
const { data, error } = await supabase.rpc('send_company_invitation', {
  p_company_id: companyId,
  p_email: emailToInvite,
  p_role: roleName,
  p_message: message
});

if (error) throw error;

// 2. Send the invitation email using the Edge Function
const invitationId = data.invitation_id;
const token = data.token;
const inviteLink = `${baseUrl}/invite/${invitationId}/${token}`;

const { data: emailResult, error: emailError } = await supabase.functions.invoke('send-invite-email', {
  body: {
    email: emailToInvite,
    invitation_link: inviteLink,
    company_name: companyName,
    inviter_email: inviterEmail,
    role: roleName,
    message: message
  }
});

if (emailError) throw emailError;
```

### Accepting Invitations

When a user clicks the invitation link:
1. Verify the invitation is valid using `check_invitation_valid()`
2. If the user is logged in, accept using `accept_company_invitation()`
3. If not logged in, prompt for registration/login first

## Deployment Steps

1. Configure SMTP settings in your Supabase project:
   - Go to Authentication → Email Settings
   - Set up your SMTP server details
   - Ensure deliverability is properly configured (SPF, DKIM)

2. Apply database migrations:
```bash
npx supabase db push
```

3. Deploy the Edge Function:
```bash
cd supabase
supabase functions deploy send-invite-email --no-verify-jwt --project-ref your-project-ref
```

4. Set the required secrets:
```bash
supabase secrets set SUPABASE_URL="https://your-project-id.supabase.co" --project-ref your-project-ref
supabase secrets set SUPABASE_SERVICE_ROLE_KEY="your-service-role-key" --project-ref your-project-ref
```

## Troubleshooting

If you encounter issues:
- Check Edge Function logs in Supabase dashboard
- Verify SMTP settings are correctly configured
- Ensure your service role key has proper permissions
- Check your email provider's logs for delivery issues
- Make sure SPF/DKIM/DMARC records are properly set up

## Files Overview

- `supabase/functions/send-invite-email/index.ts` - The Edge Function implementation
- `supabase/functions/send-invite-email/README.md` - Documentation for the implementation
- `supabase/functions/send-invite-email/deploy.sh` - Deployment script
- `supabase/migrations/20250513000000_add_invitation_email_helper.sql` - Database helper function 