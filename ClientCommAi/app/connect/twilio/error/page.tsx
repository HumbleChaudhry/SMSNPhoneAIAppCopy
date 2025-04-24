'use client';

import React from 'react';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function TwilioConnectErrorExplanationPage() {
  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4 pb-16">
        <div className="max-w-3xl mx-auto">
          <div className="bg-red-50 border border-red-200 rounded-xl p-8 mb-8">
            <div className="flex items-center gap-4 mb-4">
              <AlertTriangle className="h-8 w-8 text-red-500" />
              <h1 className="text-2xl font-bold text-red-800">Twilio Connect Error</h1>
            </div>
            
            <h2 className="text-xl font-semibold mb-4">Why am I seeing this error?</h2>
            
            <div className="space-y-4 text-red-700">
              <p>
                You're seeing the "Missing Parameters" error because you're trying to access the Twilio callback URL directly. 
                This URL is meant to be accessed only by Twilio during the OAuth flow, not directly by users.
              </p>
              
              <p>
                The proper flow is:
              </p>
              
              <ol className="list-decimal pl-5 space-y-2">
                <li>User clicks "Connect Twilio" on the settings page</li>
                <li>User is redirected to Twilio's authorization page</li>
                <li>After authorizing, Twilio redirects back to our callback URL with the necessary parameters</li>
                <li>Our system processes these parameters and completes the connection</li>
              </ol>
              
              <p className="mt-4 font-medium">
                If you're a developer testing this integration:
              </p>
              
              <ul className="list-disc pl-5 space-y-2">
                <li>Make sure your Twilio Connect application is properly configured</li>
                <li>Ensure the Authorize URL is set to <code className="bg-red-100 px-2 py-1 rounded">{`${process.env.NEXT_PUBLIC_APP_URL || 'https://www.clientcomm.app'}/api/twilio/callback`}</code></li>
                <li>Ensure the Deauthorize URL is set to <code className="bg-red-100 px-2 py-1 rounded">{`${process.env.NEXT_PUBLIC_APP_URL || 'https://www.clientcomm.app'}/api/twilio/deauthorize`}</code></li>
                <li>Start the flow from the settings page, not by accessing the callback URL directly</li>
              </ul>
            </div>
          </div>
          
          <div className="flex flex-col md:flex-row gap-4 justify-center">
            <Button asChild>
              <Link href="/settings/twilio">Go to Twilio Settings</Link>
            </Button>
            
            <Button variant="outline" asChild>
              <Link href="/connect/twilio">Learn About Twilio Connect</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
