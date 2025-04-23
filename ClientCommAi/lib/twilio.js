/**
 * Utility functions for interacting with the Twilio API
 */

/**
 * Exchange an authorization code for an access token
 *
 * @param {string} code - The authorization code received from Twilio
 * @returns {Promise<Object>} - The token response object
 */
export async function exchangeCodeForToken(code) {
  // In a real implementation, you would make a POST request to Twilio's token endpoint
  // with your client ID, client secret, and the authorization code

  // Example implementation:
  const tokenEndpoint = 'https://www.twilio.com/oauth2/token';
  // Use the request origin or the environment variable as fallback
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const redirectUri = `${appUrl}/api/twilio/callback`;

  const response = await fetch(tokenEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: process.env.TWILIO_CLIENT_ID,
      client_secret: process.env.TWILIO_CLIENT_SECRET,
      redirect_uri: redirectUri,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error_description || 'Failed to exchange code for token');
  }

  return await response.json();
}

/**
 * Store a Twilio access token for a user
 *
 * @param {string} userId - The ID of the user
 * @param {Object} tokenResponse - The token response from Twilio
 * @returns {Promise<void>}
 */
export async function storeTokenForUser(userId, tokenResponse) {
  // In a real implementation, you would securely store the token in your database
  // associated with the user's account

  // Example implementation (pseudo-code):
  // await db.twilioTokens.upsert({
  //   userId,
  //   accessToken: tokenResponse.access_token,
  //   refreshToken: tokenResponse.refresh_token,
  //   expiresAt: new Date(Date.now() + tokenResponse.expires_in * 1000),
  //   scope: tokenResponse.scope,
  // });

  console.log(`Storing token for user ${userId}:`, tokenResponse);
}

/**
 * Get a user's Twilio access token
 *
 * @param {string} userId - The ID of the user
 * @returns {Promise<Object|null>} - The token object or null if not found
 */
export async function getTokenForUser(userId) {
  // In a real implementation, you would retrieve the token from your database

  // Example implementation (pseudo-code):
  // const tokenRecord = await db.twilioTokens.findUnique({
  //   where: { userId },
  // });
  //
  // if (!tokenRecord) {
  //   return null;
  // }
  //
  // // Check if the token is expired and refresh if needed
  // if (new Date() > tokenRecord.expiresAt) {
  //   const refreshedToken = await refreshToken(tokenRecord.refreshToken);
  //   await storeTokenForUser(userId, refreshedToken);
  //   return refreshedToken;
  // }
  //
  // return {
  //   access_token: tokenRecord.accessToken,
  //   refresh_token: tokenRecord.refreshToken,
  //   expires_at: tokenRecord.expiresAt,
  //   scope: tokenRecord.scope,
  // };

  console.log(`Getting token for user ${userId}`);
  return null; // Placeholder
}

/**
 * Refresh an expired Twilio access token
 *
 * @param {string} refreshToken - The refresh token
 * @returns {Promise<Object>} - The new token response
 */
export async function refreshToken(refreshToken) {
  // In a real implementation, you would make a POST request to Twilio's token endpoint
  // with your client ID, client secret, and the refresh token

  // Example implementation:
  const tokenEndpoint = 'https://www.twilio.com/oauth2/token';

  const response = await fetch(tokenEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: process.env.TWILIO_CLIENT_ID,
      client_secret: process.env.TWILIO_CLIENT_SECRET,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error_description || 'Failed to refresh token');
  }

  return await response.json();
}
