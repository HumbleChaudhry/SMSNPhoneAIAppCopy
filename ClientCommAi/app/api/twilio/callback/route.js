import { NextResponse } from 'next/server';
import { exchangeCodeForToken, storeTokenForUser } from '@/lib/twilio';

// Tell Next.js this route should be dynamically rendered
export const dynamic = 'force-dynamic';

/**
 * This route handles the callback from Twilio Connect after a user authorizes your application.
 * Twilio will redirect to this URL with authorization code or error information.
 *
 * @param {Request} request - The incoming request object
 * @returns {NextResponse} - The response object
 */
export async function GET(request) {
  // Get the URL parameters
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const error = url.searchParams.get('error');
  const error_description = url.searchParams.get('error_description');

  // If there's an error, handle it
  if (error) {
    console.error('Twilio Connect authorization error:', error, error_description);
    // Redirect to an error page with the error information
    return NextResponse.redirect(new URL(`/settings/twilio/error?error=${error}&description=${error_description}`, request.url));
  }

  // If we have a code, exchange it for an access token
  if (code) {
    try {
      // In a production environment, you would:
      // 1. Verify the state parameter to prevent CSRF attacks by comparing with stored state
      // 2. Get the current user ID from the session
      // 3. Exchange the code for an access token
      // 4. Store the token securely in your database

      // For demonstration purposes, we'll log the code but not make the actual API call
      console.log('Received authorization code:', code);
      console.log('State parameter:', state);

      // Note: In a real implementation, you would verify the state parameter here
      // The state verification would happen server-side using a secure session or database
      // For this example, the verification happens on the client side in the success page

      // In a real implementation, uncomment these lines:
      // const userId = 'current-user-id'; // Get this from your auth system
      // const tokenResponse = await exchangeCodeForToken(code);
      // await storeTokenForUser(userId, tokenResponse);

      // Redirect to a success page, passing the state for verification
      return NextResponse.redirect(new URL(`/settings/twilio/success?state=${state}`, request.url));
    } catch (error) {
      console.error('Error exchanging code for token:', error);
      return NextResponse.redirect(new URL(`/settings/twilio/error?error=token_exchange_failed&description=${encodeURIComponent(error.message)}`, request.url));
    }
  }

  // If we don't have a code or an error, the user is probably trying to access this URL directly
  // Return a simple HTML response with information
  return new NextResponse(
    `<!DOCTYPE html>
    <html>
      <head>
        <title>Twilio Connect Callback</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: system-ui, sans-serif; line-height: 1.5; padding: 2rem; max-width: 800px; margin: 0 auto; }
          h1 { color: #8F0B0B; }
          .card { border: 1px solid #ddd; border-radius: 8px; padding: 1.5rem; margin: 1.5rem 0; background-color: #f9f9f9; }
          .warning { background-color: #fff5f5; border-color: #feb2b2; }
          .button { display: inline-block; background-color: #8F0B0B; color: white; padding: 0.5rem 1rem; text-decoration: none; border-radius: 4px; margin-top: 1rem; }
        </style>
      </head>
      <body>
        <h1>Twilio Connect Callback</h1>
        <div class="card warning">
          <h2>Direct Access Detected</h2>
          <p>This URL is meant to be accessed by Twilio during the OAuth flow, not directly by users.</p>
          <p>If you're trying to connect your Twilio account, please go to the Twilio settings page and click the "Connect Twilio" button.</p>
          <a href="/settings/twilio" class="button">Go to Twilio Settings</a>
        </div>
        <div class="card">
          <h2>For Developers</h2>
          <p>This endpoint expects the following query parameters from Twilio:</p>
          <ul>
            <li><code>code</code> - The authorization code</li>
            <li><code>state</code> - The state parameter for CSRF protection</li>
          </ul>
          <p>If you're setting up a Twilio Connect application, use this URL as your Authorize URL.</p>
        </div>
      </body>
    </html>`,
    {
      status: 200,
      headers: {
        'Content-Type': 'text/html',
      },
    }
  );
}
