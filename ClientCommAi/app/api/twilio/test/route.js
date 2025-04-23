import { NextResponse } from 'next/server';

// Tell Next.js this route should be dynamically rendered
export const dynamic = 'force-dynamic';

/**
 * This route is for testing the Twilio Connect integration.
 * It returns information about the request and environment.
 * 
 * @param {Request} request - The incoming request object
 * @returns {NextResponse} - The response object
 */
export async function GET(request) {
  // Get the URL and headers
  const url = new URL(request.url);
  const headers = Object.fromEntries(request.headers);
  
  // Get environment variables (redacted for security)
  const envVars = {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || 'not set',
    TWILIO_CLIENT_ID: process.env.TWILIO_CLIENT_ID ? 'set (redacted)' : 'not set',
    TWILIO_CLIENT_SECRET: process.env.TWILIO_CLIENT_SECRET ? 'set (redacted)' : 'not set',
  };
  
  // Return the information
  return NextResponse.json({
    message: 'Twilio Connect test endpoint is working',
    url: {
      href: url.href,
      origin: url.origin,
      pathname: url.pathname,
      searchParams: Object.fromEntries(url.searchParams),
    },
    headers: {
      host: headers.host,
      referer: headers.referer,
      'user-agent': headers['user-agent'],
    },
    environment: envVars,
    timestamp: new Date().toISOString(),
  });
}
