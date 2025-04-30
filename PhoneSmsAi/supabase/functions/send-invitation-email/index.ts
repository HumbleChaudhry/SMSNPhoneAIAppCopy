// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs
import "jsr:@supabase/functions-js/edge-runtime.d.ts"

console.log("Hello from Functions!")

// Edge function to send invitation emails
// This function can be triggered directly from your client code
// or from the SQL function via WebHook

interface InvitationData {
  invitation_id: string;
  token: string;
  company_id: string;
  company_name: string;
  inviter_id: string;
  inviter_email: string;
  email: string;
  role: string;
  message?: string;
}

const handler = async (req: Request): Promise<Response> => {
  try {
    // Only allow POST requests
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Get data from request
    const invitationData: InvitationData = await req.json();
    
    // Validate required fields
    if (!invitationData.email || !invitationData.invitation_id || !invitationData.token) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Generate invitation link
    const baseUrl = 'https://app.clientcomm.com';
    const inviteLink = `${baseUrl}/invite/${invitationData.invitation_id}/${invitationData.token}`;
    
    // Generate HTML email
    const htmlBody = generateEmailHtml(
      invitationData.company_name || 'ClientComm',
      invitationData.inviter_email || 'noreply@clientcomm.com',
      inviteLink
    );

    // Send the email using Resend API
    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    if (!RESEND_API_KEY) {
      throw new Error('RESEND_API_KEY environment variable not set');
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RESEND_API_KEY}`
      },
      body: JSON.stringify({
        from: 'invitations@clientcomm.com', // Must be verified in Resend
        to: invitationData.email,
        subject: `You have been invited to ${invitationData.company_name} on ClientComm`,
        html: htmlBody
      })
    });

    const result = await response.json();

    return new Response(JSON.stringify({ 
      success: true, 
      result,
      message: 'Invitation email sent successfully'
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error sending invitation email:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Internal server error',
      success: false
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// Generate HTML email with proper formatting
function generateEmailHtml(companyName: string, inviterEmail: string, inviteLink: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Company Invitation</title>
  <style>
    body { 
      font-family: Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .header {
      background-color: #8F0B0B;
      color: white;
      padding: 20px;
      text-align: center;
      border-radius: 5px 5px 0 0;
    }
    .content {
      padding: 20px;
      border: 1px solid #ddd;
      border-top: none;
      border-radius: 0 0 5px 5px;
    }
    .button {
      display: inline-block;
      background-color: #8F0B0B;
      color: white;
      text-decoration: none;
      padding: 10px 20px;
      border-radius: 5px;
      margin: 20px 0;
    }
    .footer {
      margin-top: 20px;
      font-size: 12px;
      color: #777;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>Company Invitation</h1>
  </div>
  <div class="content">
    <p>You have been invited to create a user on <strong>ClientComm</strong> for the company <strong>${companyName}</strong>.</p>
    
    <p>The invitation was sent by: ${inviterEmail}</p>
    
    <p>Follow this link to accept the invitation:</p>
    
    <p style="text-align: center;">
      <a href="${inviteLink}" class="button">Accept Invitation</a>
    </p>
    
    <p>Or copy and paste this URL into your browser:</p>
    <p style="word-break: break-all;">${inviteLink}</p>
    
    <p>This invitation will expire in 7 days.</p>
  </div>
  <div class="footer">
    <p>This is an automated message from ClientComm. Please do not reply to this email.</p>
    <p>&copy; 2024 ClientComm. All rights reserved.</p>
  </div>
</body>
</html>`;
}

Deno.serve(handler);

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/send-invitation-email' \
    --header 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0' \
    --header 'Content-Type: application/json' \
    --data '{"name":"Functions"}'

*/
