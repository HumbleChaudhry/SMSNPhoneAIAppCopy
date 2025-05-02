# Setting Up the Invitation Email Template in Supabase

This guide explains how to set up the custom email template for invitations in the Supabase dashboard.

## Steps to Configure the Email Template

1. **Log in to your Supabase Dashboard**
   - Go to https://app.supabase.com and select your project

2. **Navigate to Email Templates**
   - Go to Authentication → Email Templates
   - Click on "New Custom Template"

3. **Configure the Template**
   - **Name**: `invite-user` (this exact name is required)
   - **Type**: Select "Custom" (not Magic Link or Confirmation)

4. **Add the HTML Template**
   - Copy the content from `email-template-example.html` in this directory
   - Paste it into the HTML content field

5. **Test the Template**
   - Use the "Test" button to send a test email
   - Check that the variables are properly replaced

## Available Template Variables

The following variables are available in the email template:

| Variable | Description |
|----------|-------------|
| `{{ company_name }}` | Name of the company sending the invitation |
| `{{ inviter_email }}` | Email of the person who sent the invitation |
| `{{ role }}` | Role assigned to the invitee (e.g., admin, member) |
| `{{ message }}` | Optional custom message from the inviter |
| `{{ invitation_link }}` | The link to accept the invitation |

## Example Template Usage

```html
<p>You have been invited to join <strong>{{ company_name }}</strong> with the role of <strong>{{ role }}</strong>.</p>
<p>The invitation was sent by: {{ inviter_email }}</p>

{% if message %}
<p>Message from inviter: <em>{{ message }}</em></p>
{% endif %}

<a href="{{ invitation_link }}">Accept Invitation</a>
```

## Troubleshooting

If email delivery isn't working:

1. Check that your SMTP settings are configured in Supabase
2. Verify the template name is exactly `invite-user`
3. Make sure your Edge Function has the correct environment variables
4. Check the Edge Function logs for any errors 