'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Tell Next.js this page should be dynamically rendered
export const dynamic = 'force-dynamic';

export default function TwilioConnectErrorPage() {
  const searchParams = useSearchParams();
  const [error, setError] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    // Get error details from URL parameters
    const errorParam = searchParams.get('error');
    const descriptionParam = searchParams.get('description');

    setError(errorParam || 'unknown_error');
    setDescription(descriptionParam || 'An unknown error occurred while connecting to Twilio.');
  }, [searchParams]);

  // Function to get a user-friendly error message
  const getErrorMessage = () => {
    switch (error) {
      case 'access_denied':
        return 'You denied access to your Twilio account.';
      case 'invalid_request':
        return 'The authorization request was invalid.';
      case 'token_exchange_failed':
        return 'Failed to exchange the authorization code for an access token.';
      case 'missing_parameters':
        return 'Required parameters were missing from the authorization response.';
      case 'state_mismatch':
        return 'Security verification failed. Please try connecting again.';
      default:
        return description || 'An error occurred while connecting to Twilio.';
    }
  };

  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4 pb-16">
        <div className="max-w-md mx-auto text-center">
          <div className="flex justify-center mb-6">
            <AlertCircle className="h-16 w-16 text-red-500" />
          </div>

          <h1 className="text-3xl font-bold mb-4">Connection Failed</h1>

          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8">
            <p className="text-red-800">{getErrorMessage()}</p>
            {error && <p className="text-sm text-red-600 mt-2">Error code: {error}</p>}
          </div>

          <div className="space-y-4">
            <Button className="w-full" asChild>
              <Link href="/settings/twilio">Try Again</Link>
            </Button>

            <Button variant="outline" className="w-full" asChild>
              <Link href="/settings">Back to Settings</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
