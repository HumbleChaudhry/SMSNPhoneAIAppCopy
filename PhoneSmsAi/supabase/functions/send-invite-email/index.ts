// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Supabase Edge Function for sending invitation emails without creating users prematurely
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';

// CORS Headers for cross-origin requests
const CORS_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Interface for invitation data
interface InvitationData {
  email: string;
  company_id?: string;
  company_name?: string;
  inviter_email?: string;
  invitation_id?: string;
  token?: string;
  invitation_link?: string;
  role?: string;
  message?: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: CORS_HEADERS,
      status: 204,
    });
  }

  // Only accept POST requests
  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: CORS_HEADERS }
    );
  }

  try {
    // Parse the request body
    const body: InvitationData = await req.json();
    
    // Validate required fields
    if (!body.email) {
      return new Response(
        JSON.stringify({ error: "Missing required email field" }),
        { status: 400, headers: CORS_HEADERS }
      );
    }

    // Generate invitation link if not provided
    let inviteLink = body.invitation_link;
    if (!inviteLink && body.invitation_id && body.token) {
      inviteLink = `https://app.clientcomm.com/invite/${body.invitation_id}/${body.token}`;
    }

    if (!inviteLink) {
      return new Response(
        JSON.stringify({ error: "Missing invitation link or ID/token combination" }),
        { status: 400, headers: CORS_HEADERS }
      );
    }

    // Get Supabase URL and key from environment variables
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase configuration");
    }

    // Create Supabase client with service role key (admin privileges)
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Template variables for email
    const templateVars = {
      company_name: body.company_name || 'ClientComm',
      inviter_email: body.inviter_email || 'noreply@clientcomm.com',
      role: body.role || 'member',
      message: body.message || '',
      has_message: !!body.message,
      invitation_link: inviteLink,
      app_url: 'https://app.clientcomm.com'
    };

    // Use Supabase's email service to send a custom email
    // This approach doesn't create a user in the auth system
    const { error } = await supabase.auth.admin.sendEmail(
      body.email,
      {
        type: 'invite',
        email_template: 'invite-user',
        email_subject: `You've been invited to join ${body.company_name} on ClientComm`,
        template_variables: templateVars
      }
    );

    if (error) {
      console.error("Email API error:", error);
      
      // Check for specific errors
      if (error.message?.includes('rate limit')) {
        return new Response(
          JSON.stringify({ 
            success: false, 
            rate_limited: true,
            error: "Email rate limit reached. Please try again later."
          }),
          { status: 429, headers: CORS_HEADERS }
        );
      }
      
      throw error;
    }

    console.log("Invitation email sent successfully");
    
    // Return success response
    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "Invitation email sent successfully",
        email: body.email,
        invitation_link: inviteLink
      }),
      { status: 200, headers: CORS_HEADERS }
    );
    
  } catch (error: unknown) {
    console.error("Error sending invitation email:", error);
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : String(error)
      }),
      { status: 500, headers: CORS_HEADERS }
    );
  }
});

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/send-invite-email' \
    --header 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0' \
    --header 'Content-Type: application/json' \
    --data '{"email":"user@example.com","company_name":"Test Company","inviter_email":"inviter@example.com","invitation_id":"123","token":"abc","role":"admin"}'

*/
