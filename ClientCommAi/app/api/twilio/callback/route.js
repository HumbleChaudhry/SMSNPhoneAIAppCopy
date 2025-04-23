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
  // Redirect them to an explanation page
  return NextResponse.redirect(new URL('/connect/twilio/error', request.url));
}
