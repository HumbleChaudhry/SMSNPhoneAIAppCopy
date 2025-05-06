/**
 * Twilio API helper for consistent initialization
 */

import twilio from 'twilio';

/**
 * Creates and returns a Twilio client with the proper credentials
 * Prioritizes live credentials if available
 */
export function createTwilioClient() {
  // Use the LIVE credentials instead of regular ones
  const accountSid = process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE || 
                    process.env.TWILIO_ACCOUNT_SID;
  
  const authToken = process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE || 
                    process.env.TWILIO_AUTH_TOKEN_LIVE || 
                    process.env.TWILIO_AUTH_TOKEN;
  
  if (!accountSid || !authToken) {
    throw new Error('Missing Twilio credentials. TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN are required.');
  }
  
  return twilio(accountSid, authToken);
}

/**
 * Returns core Twilio credential information for logging/debugging
 */
export function getTwilioCredentialInfo() {
  const accountSid = process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE || 
                    process.env.TWILIO_ACCOUNT_SID;
  
  const authToken = process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE || 
                    process.env.TWILIO_AUTH_TOKEN_LIVE || 
                    process.env.TWILIO_AUTH_TOKEN;
  
  return {
    accountSidExists: !!accountSid,
    authTokenExists: !!authToken,
    usingLiveCredentials: !!(process.env.EXPO_PUBLIC_TWILIO_ACCOUNT_SID_LIVE && 
                           process.env.EXPO_PUBLIC_TWILIO_AUTH_TOKEN_LIVE),
    accountSidLength: accountSid ? accountSid.length : 0,
    authTokenFirstChar: authToken ? authToken.charAt(0) : 'none'
  };
} 