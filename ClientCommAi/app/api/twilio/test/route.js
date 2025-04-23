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
  // Check if the request wants HTML (based on Accept header)
  const acceptHeader = request.headers.get('accept') || '';
  const wantsHtml = acceptHeader.includes('text/html');

  // Get the URL and headers
  const url = new URL(request.url);
  const headers = Object.fromEntries(request.headers);

  // Get environment variables (redacted for security)
  const envVars = {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || 'not set',
    TWILIO_CLIENT_ID: process.env.TWILIO_CLIENT_ID ? 'set (redacted)' : 'not set',
    TWILIO_CLIENT_SECRET: process.env.TWILIO_CLIENT_SECRET ? 'set (redacted)' : 'not set',
  };

  // Prepare the data
  const data = {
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
  };

  // If the request wants HTML, return an HTML page
  if (wantsHtml) {
    return new NextResponse(
      `<!DOCTYPE html>
      <html>
        <head>
          <title>Twilio Connect Test</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { font-family: system-ui, sans-serif; line-height: 1.5; padding: 2rem; max-width: 800px; margin: 0 auto; }
            h1 { color: #8F0B0B; }
            .card { border: 1px solid #ddd; border-radius: 8px; padding: 1.5rem; margin: 1.5rem 0; background-color: #f9f9f9; }
            pre { background-color: #f0f0f0; padding: 1rem; border-radius: 4px; overflow-x: auto; }
            .success { color: green; }
          </style>
        </head>
        <body>
          <h1>Twilio Connect Test</h1>
          <div class="card">
            <h2 class="success">✓ Endpoint is working!</h2>
            <p>This endpoint is for testing the Twilio Connect integration. It shows information about your environment and request.</p>
            <h3>Environment:</h3>
            <ul>
              <li>NEXT_PUBLIC_APP_URL: ${envVars.NEXT_PUBLIC_APP_URL}</li>
              <li>TWILIO_CLIENT_ID: ${envVars.TWILIO_CLIENT_ID}</li>
              <li>TWILIO_CLIENT_SECRET: ${envVars.TWILIO_CLIENT_SECRET}</li>
            </ul>
            <h3>Request Information:</h3>
            <pre>${JSON.stringify(data, null, 2)}</pre>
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

  // Otherwise, return JSON
  return NextResponse.json(data);
}
