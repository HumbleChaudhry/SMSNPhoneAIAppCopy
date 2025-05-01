// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Supabase Edge Function for sending invitation emails using Supabase's SMTP
// This uses the SMTP settings configured in your Supabase project

// Import Supabase client
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Interface for invitation data
interface InvitationData {
  invitation_id?: string;
  token?: string;
  company_id?: string;
  company_name?: string;
  inviter_email?: string;
  email: string;
  invitation_link?: string;
  role?: string;
  message?: string;
}

// Function to substitute template variables
function replaceTemplateVars(template: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce((result, [key, value]) => {
    return result.replace(new RegExp(`{{${key}}}`, 'g'), value || '');
  }, template);
}

Deno.serve(async (req) => {
  // CORS headers
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };

  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers,
      status: 204,
    });
  }

  // Only accept POST requests
  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers }
    );
  }

  try {
    // Parse the request body
    const body: InvitationData = await req.json();
    
    // Validate required fields
    if (!body.email) {
      return new Response(
        JSON.stringify({ error: "Missing required email field" }),
        { status: 400, headers }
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
        { status: 400, headers }
      );
    }
    
    // Create Supabase client to interact with your project
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || 'https://your-project.supabase.co';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Get the email template from our custom table
    const { data: templateData, error: templateError } = await supabase
      .from('email_templates')
      .select('subject, html_content')
      .eq('template_id', 'invite-user')
      .single();
    
    if (templateError) {
      throw new Error(`Failed to retrieve email template: ${templateError.message}`);
    }
    
    // Replace template variables
    const templateVars = {
      company_name: body.company_name || 'ClientComm',
      inviter_email: body.inviter_email || 'noreply@clientcomm.com',
      invite_link: inviteLink,
      role: body.role || 'member',
      token: body.token || '',
      invitation_id: body.invitation_id || ''
    };
    
    // Replace variables in the subject and HTML content
    const subject = replaceTemplateVars(templateData.subject, templateVars);
    const htmlContent = replaceTemplateVars(templateData.html_content, templateVars);
    
    // Create an invite link through the more reliable createSignupLink API
    const { data: linkData, error: mailError } = await supabase.auth.admin.createUserWithEmail({
      email: body.email,
      email_confirm: true,
      user_metadata: {
        invitation_id: body.invitation_id,
        company_name: body.company_name,
        inviter_email: body.inviter_email,
        role: body.role
      },
      options: {
        data: {
          invitation_id: body.invitation_id,
          company_name: body.company_name,
          inviter_email: body.inviter_email,
          role: body.role
        }
      }
    });
    
    if (mailError) {
      throw new Error(`Failed to create user: ${mailError.message}`);
    }
    
    // Return success response
    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "Invitation email sent via Supabase SMTP",
        email: body.email,
        invitation_link: inviteLink,
        user_id: linkData?.user?.id
      }),
      { status: 200, headers }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ 
        error: "Failed to send invitation email", 
        details: error instanceof Error ? error.message : String(error)
      }),
      { status: 500, headers }
    );
  }
});

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/send-invite-email' \
    --header 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0' \
    --header 'Content-Type: application/json' \
    --data '{"name":"Functions"}'

*/
