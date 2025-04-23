'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from "@/components/ui/button";

export default function AccountSetupPage() {
  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4 pb-16">
        <div className="max-w-3xl mx-auto">
          {/* Breadcrumb */}
          <div className="flex items-center text-sm text-muted-foreground mb-8">
            <Link href="/help" className="hover:text-primary">Help Center</Link>
            <ChevronRight className="h-4 w-4 mx-2" />
            <Link href="/help/getting-started" className="hover:text-primary">Getting Started</Link>
            <ChevronRight className="h-4 w-4 mx-2" />
            <span>Account Setup</span>
          </div>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl font-bold mb-6">Account Setup</h1>
            <div className="text-muted-foreground mb-8 flex items-center">
              <span>Last updated: April 24, 2025</span>
              <span className="mx-2">•</span>
              <span>5 min read</span>
            </div>
            
            <div className="prose prose-lg max-w-none">
              <p className="lead">
                Setting up your ClientComm account is quick and easy. Follow these steps to get started with managing your client communications.
              </p>
              
              <h2>Step 1: Create Your Account</h2>
              <p>
                To create a ClientComm account, visit our <Link href="/signup" className="text-primary hover:underline">signup page</Link> and follow these steps:
              </p>
              <ol>
                <li>Enter your email address and create a secure password</li>
                <li>Verify your email address by clicking the link sent to your inbox</li>
                <li>Complete your profile by adding your name and business information</li>
              </ol>
              
              <div className="bg-muted rounded-xl p-6 my-8">
                <h3 className="text-xl font-semibold mb-2">Pro Tip</h3>
                <p className="mb-0">
                  Use a business email rather than a personal email for your account. This makes it easier to manage access if you need to transfer account ownership in the future.
                </p>
              </div>
              
              <h2>Step 2: Set Up Your Business Profile</h2>
              <p>
                After creating your account, you'll need to set up your business profile:
              </p>
              <ol>
                <li>Add your business name, address, and contact information</li>
                <li>Upload your business logo (recommended size: 512x512 pixels)</li>
                <li>Set your business hours and time zone</li>
                <li>Add a brief description of your services</li>
              </ol>
              
              <div className="my-8 rounded-xl overflow-hidden border border-border">
                <div className="relative aspect-video">
                  <Image 
                    src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=1200&auto=format&fit=crop" 
                    alt="Business Profile Setup" 
                    fill 
                    className="object-cover" 
                  />
                </div>
                <div className="p-4 bg-card">
                  <p className="text-sm text-muted-foreground mb-0">
                    The business profile setup screen in ClientComm
                  </p>
                </div>
              </div>
              
              <h2>Step 3: Connect Your Phone Number</h2>
              <p>
                To send and receive SMS messages, you'll need to connect a phone number:
              </p>
              <ol>
                <li>Go to Settings > Phone Numbers</li>
                <li>Click "Add a Phone Number"</li>
                <li>Choose between using your existing business number or getting a new number through ClientComm</li>
                <li>Follow the verification steps to complete the setup</li>
              </ol>
              
              <div className="bg-primary/10 rounded-xl p-6 my-8">
                <h3 className="text-xl font-semibold mb-2">Important Note</h3>
                <p className="mb-0">
                  If you choose to use your existing business number, you'll need to complete a number porting process, which typically takes 5-7 business days. During this time, you can use a temporary number provided by ClientComm.
                </p>
              </div>
              
              <h2>Step 4: Import Your Contacts</h2>
              <p>
                You can import your existing client contacts into ClientComm:
              </p>
              <ol>
                <li>Go to Contacts > Import</li>
                <li>Download our CSV template</li>
                <li>Fill in your contacts' information using the template</li>
                <li>Upload the completed CSV file</li>
                <li>Review and confirm the import</li>
              </ol>
              
              <p>
                ClientComm supports importing contacts from various CRM systems, including Salesforce, HubSpot, and Zoho CRM. You can find specific import instructions for each platform in our <Link href="/help/guides/importing-contacts" className="text-primary hover:underline">Importing Contacts guide</Link>.
              </p>
              
              <h2>Step 5: Set Up Your First Automation</h2>
              <p>
                Once your account is set up, you can create your first automated message sequence:
              </p>
              <ol>
                <li>Go to Automation > Create New</li>
                <li>Choose a template or start from scratch</li>
                <li>Set up your trigger conditions (e.g., new client added, appointment scheduled)</li>
                <li>Create your message content</li>
                <li>Set the timing for your messages</li>
                <li>Save and activate your automation</li>
              </ol>
              
              <p>
                For detailed instructions on creating effective automations, check out our <Link href="/help/guides/automation" className="text-primary hover:underline">Automation guide</Link>.
              </p>
              
              <h2>Next Steps</h2>
              <p>
                After completing your account setup, we recommend:
              </p>
              <ul>
                <li>Exploring the dashboard to familiarize yourself with the interface</li>
                <li>Setting up your AI messaging preferences</li>
                <li>Connecting your calendar for scheduling features</li>
                <li>Creating message templates for common communications</li>
                <li>Setting up team members if you have multiple staff</li>
              </ul>
              
              <div className="bg-secondary/20 rounded-xl p-6 my-8">
                <h3 className="text-xl font-semibold mb-2">Need Help?</h3>
                <p className="mb-4">
                  If you encounter any issues during the setup process, our support team is here to help.
                </p>
                <Button asChild>
                  <Link href="/help/support/contact">Contact Support</Link>
                </Button>
              </div>
            </div>
          </motion.div>
          
          {/* Navigation */}
          <div className="flex justify-between items-center mt-12 pt-8 border-t">
            <Button variant="outline" asChild>
              <Link href="/help/getting-started" className="flex items-center">
                <ChevronLeft className="mr-2 h-4 w-4" />
                Getting Started
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/help/getting-started/first-steps" className="flex items-center">
                First Steps
                <ChevronRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
