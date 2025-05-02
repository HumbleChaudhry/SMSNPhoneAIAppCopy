# Send Invitation Email Edge Function

This Edge Function sends invitation emails using your Supabase project's configured SMTP settings. It creates custom HTML emails containing the invitation details and sends them through Supabase's email infrastructure.

## Why a Mock Implementation?

This mock version was created because:

1. We were encountering JSON parsing errors when trying to use the Supabase email system
2. Test emails were causing problems during development and testing
3. We need a reliable way to track invitations without email-related failures

**⚠️ IMPORTANT: This function returns success without sending any actual emails.**

## How It Works

1. The function receives an invitation request with user and company details
2. It generates an invitation link if not provided
3. It creates a custom HTML email with the invitation details
4. It sends the email through the Supabase SMTP server using the send-raw-email function

## Prerequisites

Before using this Edge Function, make sure you have:

1. Configured SMTP settings in your Supabase project (Authentication → SMTP Settings)
2. Set up email deliverability (SPF, DKIM records) for your domain
3. Verified your sender domain in Supabase

## Deployment Instructions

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

## Client-Side Usage Example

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

If you encounter issues with email sending:

1. Check the Edge Function logs in the Supabase dashboard
2. Verify your SMTP settings are correctly configured in Supabase
3. Make sure your service role key has proper permissions
4. Check your email provider's logs for delivery issues
5. Ensure your SPF/DKIM/DMARC records are properly set up for your domain

## About the Email Template

The function generates a branded HTML email template with:

- Company name and context
- Inviter's email address
- Role assigned to the invitee
- Optional custom message
- Clear invitation link button
- Proper styling and formatting

The template is embedded directly in the function for simplicity. If you need to modify the email template, you can edit the `generateEmailHtml` function in the Edge Function code.

## Security Considerations

This function uses the service role key, which has admin privileges. Make sure to:

1. Keep your service role key secure and never expose it in client code
2. Implement proper input validation in the Edge Function
3. Set up appropriate RLS policies for your database tables
4. Set the `--no-verify-jwt` flag when deploying this function since it uses the admin API 