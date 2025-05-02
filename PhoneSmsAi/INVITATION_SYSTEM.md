# Invitation System Implementation

## Overview

This implementation creates a robust invitation system using Supabase Edge Functions that:

1. Sends custom invitation emails with company and role information
2. Does NOT create users prematurely in the auth system
3. Uses Supabase v2 APIs properly
4. Allows tracking of pending invitations

## Components

### 1. Edge Function: send-invite-email

This Edge Function sends custom invitation emails without creating users prematurely. It uses the Supabase Auth Admin API properly with v2 syntax.

Key features:
- Accepts invitation details (email, company, role, etc.)
- Generates invitation links if not provided
- Uses Supabase v2's `auth.admin.sendEmail()` method
- Provides proper error handling and CORS support

### 2. SQL Database Tables and Functions

The system leverages the `company_invitations` table to track invitations with:
- Unique tokens for secure access
- Expiration dates
- Role information
- Tracking of who sent the invitation

We've added a helper function `send_invitation_email()` to format invitation data consistently.

### 3. Email Templates

A custom email template that includes:
- Company name and branding
- Inviter information
- Role details
- Secure invitation link

The template must be manually configured in the Supabase dashboard. See `supabase/functions/send-invite-email/EMAIL_SETUP.md` for detailed instructions.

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

1. Apply database migrations:
```bash
npx supabase db push
```

2. Deploy the Edge Function:
```bash
cd supabase
supabase functions deploy send-invite-email --no-verify-jwt --project-ref your-project-ref
```

3. Set the required secrets:
```bash
supabase secrets set SUPABASE_URL="https://your-project-id.supabase.co" --project-ref your-project-ref
supabase secrets set SUPABASE_SERVICE_ROLE_KEY="your-service-role-key" --project-ref your-project-ref
```

4. Configure the email template in Supabase dashboard:
   - Follow the instructions in `supabase/functions/send-invite-email/EMAIL_SETUP.md`
   - Use the example HTML template from `email-template-example.html`

## Troubleshooting

If you encounter issues:
- Check Edge Function logs in Supabase dashboard
- Verify email template configuration (must be named exactly `invite-user`)
- Ensure service role key has proper permissions
- Make sure you're using Supabase v2 client libraries

## Files Overview

- `supabase/functions/send-invite-email/index.ts` - The Edge Function implementation
- `supabase/functions/send-invite-email/email-template-example.html` - Example email template
- `supabase/functions/send-invite-email/EMAIL_SETUP.md` - Template setup instructions
- `supabase/functions/send-invite-email/deploy.sh` - Deployment script
- `supabase/migrations/20250513000000_add_invitation_email_helper.sql` - Database helper function 