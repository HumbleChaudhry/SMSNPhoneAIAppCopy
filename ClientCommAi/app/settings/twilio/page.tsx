'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

// Tell Next.js this page should be dynamically rendered
export const dynamic = 'force-dynamic';

export default function TwilioConnectPage() {
  const [isConnecting, setIsConnecting] = useState(false);

  // Function to generate a random state parameter for security
  const generateState = () => {
    return Math.random().toString(36).substring(2, 15) +
           Math.random().toString(36).substring(2, 15);
  };

  // Function to initiate the Twilio Connect authorization flow
  const connectTwilio = () => {
    setIsConnecting(true);

    // In a real implementation, you would store this state in a session or database
    // to verify it when Twilio redirects back to your callback URL
    const state = generateState();

    // Store the state in localStorage to verify when the user returns
    // In a production app, you would use a more secure method
    localStorage.setItem('twilioConnectState', state);

    // Get the current hostname for the redirect URI
    // Use the current origin (works for both localhost and production)
    const redirectUri = `${window.location.origin}/api/twilio/callback`;

    // Twilio Connect authorization URL
    const twilioConnectUrl = new URL('https://www.twilio.com/oauth2/authorize');
    // Use the client ID from environment variables if available, otherwise use the one from .env
    const clientId = process.env.NEXT_PUBLIC_TWILIO_CLIENT_ID || 'AC88b889cbe17c168bc76622bd1d0283ae';
    twilioConnectUrl.searchParams.append('client_id', clientId);
    twilioConnectUrl.searchParams.append('redirect_uri', redirectUri);
    twilioConnectUrl.searchParams.append('response_type', 'code');
    twilioConnectUrl.searchParams.append('scope', 'sms');
    twilioConnectUrl.searchParams.append('state', state);

    // Redirect the user to the Twilio authorization page
    window.location.href = twilioConnectUrl.toString();
  };

  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4 pb-16">
        <div className="max-w-2xl mx-auto">
          <div className="mb-8">
            <Button variant="ghost" className="mb-4" asChild>
              <Link href="/settings" className="flex items-center">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Settings
              </Link>
            </Button>

            <h1 className="text-3xl font-bold mb-2">Connect Twilio</h1>
            <p className="text-muted-foreground">
              Connect your Twilio account to enable SMS messaging features in ClientComm.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Twilio Integration</CardTitle>
              <CardDescription>
                ClientComm uses Twilio to send and receive SMS messages. You'll need to connect your Twilio account to use these features.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <div className="space-y-4">
                <div className="bg-primary/10 rounded-lg p-4">
                  <h3 className="font-medium mb-2">What you'll need:</h3>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>A Twilio account (you can create one if you don't have it)</li>
                    <li>Admin access to your Twilio account</li>
                  </ul>
                </div>

                <div>
                  <h3 className="font-medium mb-2">What happens when you connect:</h3>
                  <p className="text-sm text-muted-foreground">
                    When you click "Connect Twilio", you'll be redirected to Twilio's website to authorize ClientComm to access your Twilio account. After authorization, you'll be redirected back to ClientComm.
                  </p>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 my-4">
                  <h3 className="font-medium text-yellow-800 mb-2">Important Note:</h3>
                  <p className="text-sm text-yellow-700">
                    This integration requires a Twilio Connect application to be approved by Twilio. If you're testing this feature, you may see errors from Twilio about the Connect application not being available.
                  </p>
                </div>

                <div className="flex items-center">
                  <a
                    href="https://www.twilio.com/docs/sms/tutorials"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary flex items-center"
                  >
                    Learn more about Twilio SMS
                    <ExternalLink className="ml-1 h-3 w-3" />
                  </a>
                </div>
              </div>
            </CardContent>

            <CardFooter>
              <Button
                onClick={connectTwilio}
                disabled={isConnecting}
                className="w-full"
              >
                {isConnecting ? 'Connecting...' : 'Connect Twilio'}
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
