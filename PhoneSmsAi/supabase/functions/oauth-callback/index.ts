import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

// Define provider endpoints
const PROVIDER_CONFIG = {
  google_calendar: {
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scopes: [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/calendar.events',
    ],
  },
  outlook: {
    tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    scopes: ['offline_access', 'User.Read', 'Calendars.ReadWrite'],
  },
  calendly: {
    tokenUrl: 'https://auth.calendly.com/oauth/token',
    scopes: [],
  },
  setmore: {
    tokenUrl: 'https://my.setmore.com/oauth/token',
    scopes: ['appointments'],
  },
  square: {
    tokenUrl: 'https://connect.squareup.com/oauth2/token',
    scopes: ['APPOINTMENTS_READ', 'APPOINTMENTS_WRITE'],
  },
};

serve(async (req) => {
  try {
    // Parse URL and query parameters
    const url = new URL(req.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const provider = url.searchParams.get('provider');
    const error = url.searchParams.get('error');

    // Create a Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Handle errors from the OAuth provider
    if (error) {
      return new Response(
        JSON.stringify({
          error: `Authorization failed: ${error}`,
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Validate required parameters
    if (!code || !state || !provider) {
      return new Response(
        JSON.stringify({
          error: 'Missing required parameters (code, state, or provider)',
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Parse state parameter (which should contain company_id and redirect_uri)
    let stateData;
    try {
      stateData = JSON.parse(atob(state));
    } catch (e) {
      return new Response(
        JSON.stringify({
          error: 'Invalid state parameter',
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    const { company_id, redirect_uri, code_verifier } = stateData;

    if (!company_id || !redirect_uri) {
      return new Response(
        JSON.stringify({
          error: 'Invalid state data (missing company_id or redirect_uri)',
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Verify provider is supported
    if (!PROVIDER_CONFIG[provider]) {
      return new Response(
        JSON.stringify({
          error: `Unsupported provider: ${provider}`,
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Get client credentials from environment variables
    const clientId = Deno.env.get(`${provider.toUpperCase()}_CLIENT_ID`);
    const clientSecret = Deno.env.get(`${provider.toUpperCase()}_CLIENT_SECRET`);

    if (!clientId || !clientSecret) {
      return new Response(
        JSON.stringify({
          error: `Missing client credentials for provider: ${provider}`,
        }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Exchange authorization code for access token
    const formData = new URLSearchParams();
    formData.append('grant_type', 'authorization_code');
    formData.append('code', code);
    formData.append('client_id', clientId);
    formData.append('client_secret', clientSecret);
    formData.append('redirect_uri', redirect_uri);

    // Add code_verifier if available (for PKCE)
    if (code_verifier) {
      formData.append('code_verifier', code_verifier);
    }

    const tokenResponse = await fetch(PROVIDER_CONFIG[provider].tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    });

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || tokenData.error) {
      return new Response(
        JSON.stringify({
          error: `Failed to exchange code for token: ${tokenData.error_description || tokenData.error || 'Unknown error'}`,
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Calculate token expiration date
    const expiresInSeconds = tokenData.expires_in || 3600;
    const expiresAt = new Date(Date.now() + expiresInSeconds * 1000).toISOString();

    // Store the tokens securely in the database
    const { error: insertError } = await supabase
      .from('oauth_tokens')
      .upsert(
        {
          company_id,
          provider,
          access_token: tokenData.access_token,
          refresh_token: tokenData.refresh_token,
          expires_at: expiresAt,
          token_type: tokenData.token_type,
          scope: tokenData.scope,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'company_id,provider' }
      );

    if (insertError) {
      return new Response(
        JSON.stringify({
          error: `Failed to store token: ${insertError.message}`,
        }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Update or create scheduling provider record
    const { data: existingProvider, error: providerFetchError } = await supabase
      .from('scheduling_providers')
      .select('id')
      .eq('company_id', company_id)
      .eq('provider_type', provider)
      .single();

    if (providerFetchError && providerFetchError.code !== 'PGRST116') {
      // PGRST116 is "not found" error, which is expected if provider doesn't exist
      return new Response(
        JSON.stringify({
          error: `Failed to check for existing provider: ${providerFetchError.message}`,
        }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    if (existingProvider) {
      // Update existing provider
      const { error: updateError } = await supabase
        .from('scheduling_providers')
        .update({
          is_active: true,
          config: {
            connected: true,
            providerName: getProviderName(provider),
            token_expiry: expiresAt,
          },
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingProvider.id);

      if (updateError) {
        return new Response(
          JSON.stringify({
            error: `Failed to update provider: ${updateError.message}`,
          }),
          {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }
    } else {
      // Create new provider
      const { error: createError } = await supabase.from('scheduling_providers').insert({
        company_id,
        provider_type: provider,
        name: getProviderName(provider),
        is_active: true,
        is_default: false,
        config: {
          connected: true,
          providerName: getProviderName(provider),
          token_expiry: expiresAt,
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      if (createError) {
        return new Response(
          JSON.stringify({
            error: `Failed to create provider: ${createError.message}`,
          }),
          {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }
    }

    // Return success message and token info (access token redacted for security)
    return new Response(
      JSON.stringify({
        success: true,
        provider,
        token_type: tokenData.token_type,
        expires_at: expiresAt,
        message: `Successfully authenticated with ${getProviderName(provider)}`,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        error: `Unexpected error: ${error.message}`,
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
});

// Helper function to get human-readable provider name
function getProviderName(provider: string): string {
  const names = {
    google_calendar: 'Google Calendar',
    outlook: 'Microsoft Outlook',
    calendly: 'Calendly',
    setmore: 'Setmore',
    square: 'Square Appointments',
  };
  return names[provider] || provider;
} 