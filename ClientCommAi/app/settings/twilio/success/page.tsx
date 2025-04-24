'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Tell Next.js this page should be dynamically rendered
export const dynamic = 'force-dynamic';

export default function TwilioConnectSuccessPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isVerified, setIsVerified] = useState(false);
  const [isVerifying, setIsVerifying] = useState(true);

  useEffect(() => {
    // Get the state parameter from the URL
    const stateParam = searchParams.get('state');

    // Get the stored state from localStorage
    const storedState = localStorage.getItem('twilioConnectState');

    // Verify that the state parameter matches the stored state
    if (stateParam && storedState && stateParam === storedState) {
      setIsVerified(true);
      // Clear the stored state
      localStorage.removeItem('twilioConnectState');
    } else {
      // If verification fails, redirect to the error page
      if (stateParam !== storedState) {
        router.push('/settings/twilio/error?error=state_mismatch&description=The state parameter did not match the expected value.');
        return;
      }
    }

    setIsVerifying(false);
  }, [searchParams, router]);

  if (isVerifying) {
    return (
      <div className="min-h-screen bg-background pt-32">
        <div className="container mx-auto px-4 pb-16">
          <div className="max-w-md mx-auto text-center">
            <p>Verifying your connection...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4 pb-16">
        <div className="max-w-md mx-auto text-center">
          <div className="flex justify-center mb-6">
            <CheckCircle className="h-16 w-16 text-green-500" />
          </div>

          <h1 className="text-3xl font-bold mb-4">Twilio Connected Successfully!</h1>

          <p className="text-lg text-muted-foreground mb-8">
            Your Twilio account has been successfully connected to ClientComm. You can now use SMS messaging features.
          </p>

          <div className="space-y-4">
            <Button className="w-full" asChild>
              <Link href="/dashboard">Go to Dashboard</Link>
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
