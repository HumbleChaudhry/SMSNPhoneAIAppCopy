import { NextResponse } from 'next/server';

// Tell Next.js this route should be dynamically rendered
export const dynamic = 'force-dynamic';

/**
 * This route provides information about the Twilio API endpoints.
 * 
 * @param {Request} request - The incoming request object
 * @returns {NextResponse} - The response object
 */
export async function GET(request) {
  const baseUrl = new URL(request.url).origin;
  
  // Return HTML by default
  return new NextResponse(
    `<!DOCTYPE html>
    <html>
      <head>
        <title>ClientComm Twilio API</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: system-ui, sans-serif; line-height: 1.5; padding: 2rem; max-width: 800px; margin: 0 auto; }
          h1 { color: #8F0B0B; }
          .card { border: 1px solid #ddd; border-radius: 8px; padding: 1.5rem; margin: 1.5rem 0; background-color: #f9f9f9; }
          .endpoint { background-color: #f0f0f0; padding: 0.5rem 1rem; border-radius: 4px; margin: 0.5rem 0; display: flex; justify-content: space-between; align-items: center; }
          .endpoint a { color: #8F0B0B; text-decoration: none; }
          .endpoint a:hover { text-decoration: underline; }
          .method { font-family: monospace; background-color: #8F0B0B; color: white; padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.8rem; }
          .button { display: inline-block; background-color: #8F0B0B; color: white; padding: 0.5rem 1rem; text-decoration: none; border-radius: 4px; margin-top: 1rem; }
        </style>
      </head>
      <body>
        <h1>ClientComm Twilio API</h1>
        
        <div class="card">
          <h2>Available Endpoints</h2>
          
          <div class="endpoint">
            <a href="${baseUrl}/api/twilio/callback">/api/twilio/callback</a>
            <span class="method">GET</span>
          </div>
          <p>The callback URL for Twilio Connect authorization. This should be set as the Authorize URL in your Twilio Connect application.</p>
          
          <div class="endpoint">
            <a href="${baseUrl}/api/twilio/deauthorize">/api/twilio/deauthorize</a>
            <span class="method">GET/POST</span>
          </div>
          <p>The deauthorization endpoint for Twilio Connect. This should be set as the Deauthorize URL in your Twilio Connect application.</p>
          
          <div class="endpoint">
            <a href="${baseUrl}/api/twilio/test">/api/twilio/test</a>
            <span class="method">GET</span>
          </div>
          <p>A test endpoint that returns information about your environment and request.</p>
        </div>
        
        <div class="card">
          <h2>Twilio Connect Setup</h2>
          <p>To set up Twilio Connect for your application, you need to:</p>
          <ol>
            <li>Create a Twilio Connect application in the Twilio Console</li>
            <li>Set the Authorize URL to <code>${baseUrl}/api/twilio/callback</code></li>
            <li>Set the Deauthorize URL to <code>${baseUrl}/api/twilio/deauthorize</code></li>
            <li>Configure the permissions your application needs</li>
            <li>Upload an image for your application</li>
          </ol>
          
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
