'use client';

import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

export default function ConnectTwilioPage() {
  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4 pb-16">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-4xl font-bold mb-6">Connect with Twilio</h1>
          
          <p className="text-xl text-muted-foreground mb-8">
            ClientComm uses Twilio to power SMS messaging features. Connect your Twilio account to get started.
          </p>
          
          <div className="bg-card border border-border rounded-xl p-8 mb-8">
            <h2 className="text-2xl font-semibold mb-4">How it works</h2>
            
            <div className="grid gap-6 md:grid-cols-3 text-left mb-8">
              <div className="bg-background p-4 rounded-lg">
                <div className="bg-primary/10 text-primary rounded-full w-8 h-8 flex items-center justify-center mb-3">1</div>
                <h3 className="font-medium mb-2">Connect</h3>
                <p className="text-sm text-muted-foreground">Link your Twilio account to ClientComm securely</p>
              </div>
              
              <div className="bg-background p-4 rounded-lg">
                <div className="bg-primary/10 text-primary rounded-full w-8 h-8 flex items-center justify-center mb-3">2</div>
                <h3 className="font-medium mb-2">Authorize</h3>
                <p className="text-sm text-muted-foreground">Grant permission to send and receive messages</p>
              </div>
              
              <div className="bg-background p-4 rounded-lg">
                <div className="bg-primary/10 text-primary rounded-full w-8 h-8 flex items-center justify-center mb-3">3</div>
                <h3 className="font-medium mb-2">Start Messaging</h3>
                <p className="text-sm text-muted-foreground">Begin communicating with your clients</p>
              </div>
            </div>
            
            <Button size="lg" className="w-full md:w-auto" asChild>
              <Link href="/settings/twilio">
                Connect Twilio Account
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
          
          <div className="text-sm text-muted-foreground">
            <p>Don't have a Twilio account yet? <a href="https://www.twilio.com/try-twilio" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Sign up for Twilio</a> first.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
