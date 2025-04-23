import { NextResponse } from 'next/server';

// Tell Next.js this route should be dynamically rendered
export const dynamic = 'force-dynamic';

/**
 * This route handles deauthorization callbacks from Twilio Connect
 * when a user revokes access to your application.
 *
 * @param {Request} request - The incoming request object
 * @returns {NextResponse} - The response object
 */
// Handle POST requests from Twilio for deauthorization
export async function POST(request) {
  try {
    // Parse the request body
    const body = await request.json();

    // Log the deauthorization event
    console.log('Twilio Connect deauthorization:', body);

    // In a real implementation, you would:
    // 1. Verify the request is from Twilio using the signature
    // 2. Get the account_sid from the request
    // 3. Remove the associated tokens from your database
    // 4. Update the user's account to reflect the disconnected state

    // Example:
    // const accountSid = body.account_sid;
    // await removeTokensForAccount(accountSid);
    // await updateUserAccountStatus(accountSid, 'disconnected');

    // Return a success response
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error handling Twilio deauthorization:', error);
    return NextResponse.json(
      { error: 'Failed to process deauthorization' },
      { status: 500 }
    );
  }
}

// Handle GET requests for testing
export async function GET(request) {
  // Check if the request wants HTML (based on Accept header)
  const acceptHeader = request.headers.get('accept') || '';
  const wantsHtml = acceptHeader.includes('text/html');

  const data = {
    message: 'Twilio Connect deauthorize endpoint is working',
    info: 'This endpoint is meant to be called by Twilio when a user revokes access to your application.',
    method: 'POST',
    timestamp: new Date().toISOString(),
  };

  // If the request wants HTML, return an HTML page
  if (wantsHtml) {
    return new NextResponse(
      `<!DOCTYPE html>
      <html>
        <head>
          <title>Twilio Connect Deauthorize</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { font-family: system-ui, sans-serif; line-height: 1.5; padding: 2rem; max-width: 800px; margin: 0 auto; }
            h1 { color: #8F0B0B; }
            .card { border: 1px solid #ddd; border-radius: 8px; padding: 1.5rem; margin: 1.5rem 0; background-color: #f9f9f9; }
            pre { background-color: #f0f0f0; padding: 1rem; border-radius: 4px; overflow-x: auto; }
            .success { color: green; }
            .button { display: inline-block; background-color: #8F0B0B; color: white; padding: 0.5rem 1rem; text-decoration: none; border-radius: 4px; margin-top: 1rem; }
          </style>
        </head>
        <body>
          <h1>Twilio Connect Deauthorize Endpoint</h1>
          <div class="card">
            <h2 class="success">✓ Endpoint is working!</h2>
            <p>This endpoint is meant to be called by Twilio when a user revokes access to your application.</p>
            <p>It accepts POST requests with a JSON payload containing information about the deauthorization event.</p>
            <h3>For Developers:</h3>
            <p>When setting up your Twilio Connect application, use this URL as your Deauthorize URL.</p>
            <a href="/settings/twilio" class="button">Go to Twilio Settings</a>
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
