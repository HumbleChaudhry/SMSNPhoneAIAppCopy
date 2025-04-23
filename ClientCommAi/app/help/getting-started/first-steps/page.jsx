'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, CheckCircle } from 'lucide-react';
import { Button } from "@/components/ui/button";

export default function FirstStepsPage() {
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
            <span>First Steps</span>
          </div>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl font-bold mb-6">First Steps with ClientComm</h1>
            <div className="text-muted-foreground mb-8 flex items-center">
              <span>Last updated: April 24, 2025</span>
              <span className="mx-2">•</span>
              <span>7 min read</span>
            </div>
            
            <div className="prose prose-lg max-w-none">
              <p className="lead">
                Now that you've set up your ClientComm account, it's time to take your first steps with the platform. This guide will walk you through the essential actions to get the most out of ClientComm right from the start.
              </p>
              
              <h2>Your First-Day Checklist</h2>
              <p>
                Here's a quick checklist of tasks to complete on your first day with ClientComm:
              </p>
              
              <div className="not-prose bg-card border border-border rounded-xl p-6 my-8">
                <ul className="space-y-4">
                  <li className="flex items-start gap-3">
                    <CheckCircle className="h-6 w-6 text-primary flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-lg">Send your first message</h3>
                      <p className="text-muted-foreground">Test the system by sending a message to yourself or a team member</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="h-6 w-6 text-primary flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-lg">Create a message template</h3>
                      <p className="text-muted-foreground">Set up templates for messages you send frequently</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="h-6 w-6 text-primary flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-lg">Connect your calendar</h3>
                      <p className="text-muted-foreground">Integrate with Google Calendar, Outlook, or other calendar services</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="h-6 w-6 text-primary flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-lg">Set up your AI assistant</h3>
                      <p className="text-muted-foreground">Configure your AI to handle common client inquiries</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="h-6 w-6 text-primary flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-lg">Create your first automation</h3>
                      <p className="text-muted-foreground">Set up an automated follow-up sequence</p>
                    </div>
                  </li>
                </ul>
              </div>
              
              <h2>Sending Your First Message</h2>
              <p>
                Let's start by sending your first message through ClientComm:
              </p>
              <ol>
                <li>From your dashboard, click on "Messages" in the main navigation</li>
                <li>Click the "New Message" button in the top right corner</li>
                <li>Select a contact from your list or enter a new phone number</li>
                <li>Type your message in the text field</li>
                <li>Click "Send" to deliver your message</li>
              </ol>
              
              <div className="my-8 rounded-xl overflow-hidden border border-border">
                <div className="relative aspect-video">
                  <Image 
                    src="https://images.unsplash.com/photo-1611746869696-d09bce200020?q=80&w=1200&auto=format&fit=crop" 
                    alt="Sending a message in ClientComm" 
                    fill 
                    className="object-cover" 
                  />
                </div>
                <div className="p-4 bg-card">
                  <p className="text-sm text-muted-foreground mb-0">
                    The messaging interface in ClientComm
                  </p>
                </div>
              </div>
              
              <h2>Creating Message Templates</h2>
              <p>
                Message templates save time and ensure consistency in your communications:
              </p>
              <ol>
                <li>Go to Settings > Message Templates</li>
                <li>Click "Create New Template"</li>
                <li>Give your template a name (e.g., "Appointment Confirmation")</li>
                <li>Write your message, using variables like {"{client_name}"} or {"{appointment_time}"} where needed</li>
                <li>Save your template</li>
              </ol>
              
              <p>
                Now when composing a message, you can select this template from the dropdown menu, and ClientComm will automatically fill in the variables with the appropriate information.
              </p>
              
              <h2>Connecting Your Calendar</h2>
              <p>
                Integrating your calendar enables scheduling features:
              </p>
              <ol>
                <li>Go to Settings > Integrations</li>
                <li>Click on "Calendar"</li>
                <li>Select your calendar provider (Google Calendar, Outlook, etc.)</li>
                <li>Follow the authentication steps to connect your account</li>
                <li>Set your availability preferences</li>
              </ol>
              
              <div className="bg-muted rounded-xl p-6 my-8">
                <h3 className="text-xl font-semibold mb-2">Pro Tip</h3>
                <p className="mb-0">
                  After connecting your calendar, create buffer times between appointments to give yourself breathing room. You can set this up in Settings > Scheduling > Buffer Times.
                </p>
              </div>
              
              <h2>Setting Up Your AI Assistant</h2>
              <p>
                ClientComm's AI can handle routine client inquiries:
              </p>
              <ol>
                <li>Go to Settings > AI Assistant</li>
                <li>Click "Enable AI Assistant"</li>
                <li>Complete the AI training by providing information about your business, services, and common client questions</li>
                <li>Set up response rules (which messages the AI should handle vs. which should be escalated to you)</li>
                <li>Test your AI by sending it sample questions</li>
              </ol>
              
              <p>
                The more information you provide during setup, the more effective your AI assistant will be. You can always refine its responses over time.
              </p>
              
              <h2>Creating Your First Automation</h2>
              <p>
                Automations help you stay in touch with clients without manual effort:
              </p>
              <ol>
                <li>Go to Automation > Create New</li>
                <li>Select "Follow-up Sequence" from the template options</li>
                <li>Define your trigger event (e.g., "After appointment")</li>
                <li>Create messages for your sequence (e.g., thank you message 1 day after, feedback request 3 days after)</li>
                <li>Set conditions for when the automation should end</li>
                <li>Save and activate your automation</li>
              </ol>
              
              <div className="my-8 rounded-xl overflow-hidden border border-border">
                <div className="relative aspect-video">
                  <Image 
                    src="https://images.unsplash.com/photo-1600880292203-757bb62b4baf?q=80&w=1200&auto=format&fit=crop" 
                    alt="Automation workflow in ClientComm" 
                    fill 
                    className="object-cover" 
                  />
                </div>
                <div className="p-4 bg-card">
                  <p className="text-sm text-muted-foreground mb-0">
                    Creating an automation workflow in ClientComm
                  </p>
                </div>
              </div>
              
              <h2>Next Steps</h2>
              <p>
                After completing these first steps, you might want to explore:
              </p>
              <ul>
                <li>Setting up team members and permissions</li>
                <li>Creating multiple company profiles if you manage different businesses</li>
                <li>Customizing your notification preferences</li>
                <li>Exploring analytics to track client engagement</li>
                <li>Setting up integrations with your other business tools</li>
              </ul>
              
              <div className="bg-secondary/20 rounded-xl p-6 my-8">
                <h3 className="text-xl font-semibold mb-2">Weekly Webinars</h3>
                <p className="mb-4">
                  Join our weekly "Getting Started" webinar every Wednesday at 2 PM EST to learn more about ClientComm features and ask questions in real-time.
                </p>
                <Button asChild>
                  <Link href="/resources/webinars">Register for Webinar</Link>
                </Button>
              </div>
            </div>
          </motion.div>
          
          {/* Navigation */}
          <div className="flex justify-between items-center mt-12 pt-8 border-t">
            <Button variant="outline" asChild>
              <Link href="/help/getting-started/account-setup" className="flex items-center">
                <ChevronLeft className="mr-2 h-4 w-4" />
                Account Setup
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/help/getting-started/navigation" className="flex items-center">
                Navigation
                <ChevronRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
