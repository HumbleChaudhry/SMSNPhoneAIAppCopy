'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Lightbulb } from 'lucide-react';
import { Button } from "@/components/ui/button";

export default function AutomationGuidePage() {
  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4 pb-16">
        <div className="max-w-3xl mx-auto">
          {/* Breadcrumb */}
          <div className="flex items-center text-sm text-muted-foreground mb-8">
            <Link href="/help" className="hover:text-primary">Help Center</Link>
            <ChevronRight className="h-4 w-4 mx-2" />
            <Link href="/help/guides" className="hover:text-primary">User Guides</Link>
            <ChevronRight className="h-4 w-4 mx-2" />
            <span>Automation</span>
          </div>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl font-bold mb-6">Automated Follow-ups Guide</h1>
            <div className="text-muted-foreground mb-8 flex items-center">
              <span>Last updated: April 24, 2025</span>
              <span className="mx-2">•</span>
              <span>12 min read</span>
            </div>
            
            <div className="prose prose-lg max-w-none">
              <p className="lead">
                ClientComm's automation features allow you to create custom message generators for reminders, follow-ups, and promotions that keep your clients engaged without requiring manual effort. This guide will help you set up effective automated sequences.
              </p>
              
              <h2>Understanding Automation Types</h2>
              <p>
                ClientComm offers several types of automations to suit different business needs:
              </p>
              
              <div className="not-prose bg-card border border-border rounded-xl p-6 my-8">
                <ul className="space-y-6">
                  <li>
                    <h3 className="font-semibold text-lg">Follow-up Sequences</h3>
                    <p className="text-muted-foreground">Series of messages sent after a specific event (appointment, purchase, inquiry)</p>
                  </li>
                  <li>
                    <h3 className="font-semibold text-lg">Appointment Reminders</h3>
                    <p className="text-muted-foreground">Messages sent before and after scheduled appointments</p>
                  </li>
                  <li>
                    <h3 className="font-semibold text-lg">Drip Campaigns</h3>
                    <p className="text-muted-foreground">Scheduled series of messages sent over time to nurture leads or educate clients</p>
                  </li>
                  <li>
                    <h3 className="font-semibold text-lg">Birthday/Anniversary Messages</h3>
                    <p className="text-muted-foreground">Automated greetings and special offers for client milestones</p>
                  </li>
                  <li>
                    <h3 className="font-semibold text-lg">Re-engagement Campaigns</h3>
                    <p className="text-muted-foreground">Messages to reconnect with inactive clients</p>
                  </li>
                </ul>
              </div>
              
              <h2>Creating Your First Automation</h2>
              <p>
                Let's walk through the process of creating a basic follow-up sequence:
              </p>
              
              <h3>Step 1: Access the Automation Builder</h3>
              <ol>
                <li>Go to Automation in the main navigation</li>
                <li>Click "Create New Automation"</li>
                <li>Choose "Follow-up Sequence" from the template options (or "Start from Scratch")</li>
              </ol>
              
              <h3>Step 2: Define Your Trigger</h3>
              <p>
                The trigger is the event that starts your automation:
              </p>
              <ol>
                <li>In the Automation Builder, click on the "Trigger" node</li>
                <li>Select a trigger type:
                  <ul>
                    <li><strong>Appointment:</strong> After an appointment is completed</li>
                    <li><strong>Form Submission:</strong> After a client submits a form</li>
                    <li><strong>Tag Applied:</strong> When a specific tag is added to a client</li>
                    <li><strong>Manual:</strong> When you manually add a client to the sequence</li>
                    <li><strong>Date Based:</strong> On a specific date or client birthday</li>
                  </ul>
                </li>
                <li>Configure the trigger settings (e.g., which appointment types, which tags, etc.)</li>
                <li>Set any conditions that must be met for the trigger to activate</li>
              </ol>
              
              <div className="my-8 rounded-xl overflow-hidden border border-border">
                <div className="relative aspect-video">
                  <Image 
                    src="https://images.unsplash.com/photo-1600880292203-757bb62b4baf?q=80&w=1200&auto=format&fit=crop" 
                    alt="Automation Trigger Setup" 
                    fill 
                    className="object-cover" 
                  />
                </div>
                <div className="p-4 bg-card">
                  <p className="text-sm text-muted-foreground mb-0">
                    Setting up a trigger in the Automation Builder
                  </p>
                </div>
              </div>
              
              <h3>Step 3: Build Your Message Sequence</h3>
              <p>
                Now you'll create the series of messages to be sent:
              </p>
              <ol>
                <li>Click "Add Step" after your trigger</li>
                <li>Select "Send Message" as the step type</li>
                <li>Compose your message:
                  <ul>
                    <li>Write your message text</li>
                    <li>Use variables like {"{client_name}"} or {"{appointment_date}"} to personalize</li>
                    <li>Add media or attachments if needed</li>
                  </ul>
                </li>
                <li>Set the timing for this message (e.g., 1 day after trigger, at a specific time of day)</li>
                <li>Click "Add Step" again to add more messages to your sequence</li>
                <li>For each additional message, set its content and timing relative to the previous step</li>
              </ol>
              
              <div className="not-prose bg-muted rounded-xl p-6 my-8 flex gap-4">
                <Lightbulb className="h-6 w-6 text-primary flex-shrink-0 mt-1" />
                <div>
                  <h3 className="text-xl font-semibold mb-2">Best Practice</h3>
                  <p className="mb-0">
                    For follow-up sequences, a good structure is: (1) Thank you message within 24 hours, (2) Feedback request 3-5 days later, and (3) Re-booking invitation or special offer 2-3 weeks later.
                  </p>
                </div>
              </div>
              
              <h3>Step 4: Add Conditional Logic (Optional)</h3>
              <p>
                Make your automation smarter with conditional branches:
              </p>
              <ol>
                <li>After any step, click "Add Condition"</li>
                <li>Define the condition (e.g., "If client replied" or "If link was clicked")</li>
                <li>Create different paths for different conditions</li>
                <li>Add appropriate steps to each path</li>
              </ol>
              
              <p>
                For example, you might send one follow-up to clients who opened but didn't respond to your first message, and a different follow-up to those who didn't open it at all.
              </p>
              
              <h3>Step 5: Set End Conditions</h3>
              <p>
                Define when a client should exit the automation:
              </p>
              <ol>
                <li>Click on the "End" node of your automation</li>
                <li>Configure exit conditions:
                  <ul>
                    <li><strong>Sequence Completed:</strong> Client has received all messages</li>
                    <li><strong>Client Replied:</strong> Stop automation if client responds</li>
                    <li><strong>Goal Achieved:</strong> Stop if a specific action occurs (booking, purchase, etc.)</li>
                    <li><strong>Manual Exit:</strong> Client opts out or is manually removed</li>
                  </ul>
                </li>
              </ol>
              
              <h3>Step 6: Review and Activate</h3>
              <ol>
                <li>Review your entire automation flow</li>
                <li>Use the "Test" feature to simulate how it will work</li>
                <li>Make any necessary adjustments</li>
                <li>Name your automation and add a description</li>
                <li>Click "Activate" to make it live</li>
              </ol>
              
              <h2>Advanced Automation Features</h2>
              <p>
                Once you're comfortable with basic automations, explore these advanced features:
              </p>
              
              <h3>Action Steps</h3>
              <p>
                Beyond sending messages, automations can perform various actions:
              </p>
              <ul>
                <li><strong>Apply Tag:</strong> Add a tag to the client for segmentation</li>
                <li><strong>Remove Tag:</strong> Remove an existing tag</li>
                <li><strong>Update Field:</strong> Change a value in the client's profile</li>
                <li><strong>Create Task:</strong> Generate a task for you or your team</li>
                <li><strong>Add to Group:</strong> Place the client in a specific group</li>
                <li><strong>Webhook:</strong> Trigger an action in another system</li>
              </ul>
              
              <h3>Complex Conditions</h3>
              <p>
                Create sophisticated logic with multiple conditions:
              </p>
              <ul>
                <li><strong>AND/OR Logic:</strong> Combine multiple conditions</li>
                <li><strong>Client Properties:</strong> Base conditions on client data</li>
                <li><strong>Interaction History:</strong> Consider past client behavior</li>
                <li><strong>Time-Based Conditions:</strong> Factor in timing elements</li>
              </ul>
              
              <div className="my-8 rounded-xl overflow-hidden border border-border">
                <div className="relative aspect-video">
                  <Image 
                    src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=1200&auto=format&fit=crop" 
                    alt="Complex Automation Flow" 
                    fill 
                    className="object-cover" 
                  />
                </div>
                <div className="p-4 bg-card">
                  <p className="text-sm text-muted-foreground mb-0">
                    An example of a complex automation flow with multiple conditions
                  </p>
                </div>
              </div>
              
              <h3>A/B Testing</h3>
              <p>
                Test different messages to see which performs better:
              </p>
              <ol>
                <li>In any "Send Message" step, click "Add Variation"</li>
                <li>Create alternative versions of your message</li>
                <li>Set the distribution percentage for each variation</li>
                <li>The system will automatically track which performs better</li>
                <li>After sufficient data is collected, you can select "Use Winner" to automatically use the best-performing version</li>
              </ol>
              
              <h2>Automation Templates</h2>
              <p>
                ClientComm includes several pre-built templates you can customize:
              </p>
              
              <div className="not-prose bg-card border border-border rounded-xl p-6 my-8">
                <ul className="space-y-4">
                  <li className="flex items-start gap-3">
                    <div className="bg-primary/10 p-2 rounded">
                      <Lightbulb className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold">Appointment Follow-up</h3>
                      <p className="text-muted-foreground">Thank you message, feedback request, and re-booking invitation</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="bg-primary/10 p-2 rounded">
                      <Lightbulb className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold">New Client Welcome</h3>
                      <p className="text-muted-foreground">Introduction series for new clients with educational content</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="bg-primary/10 p-2 rounded">
                      <Lightbulb className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold">Appointment Reminders</h3>
                      <p className="text-muted-foreground">Reminders sent 1 week, 1 day, and 1 hour before appointments</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="bg-primary/10 p-2 rounded">
                      <Lightbulb className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold">Re-engagement Campaign</h3>
                      <p className="text-muted-foreground">Series to reconnect with clients who haven't visited in 3+ months</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="bg-primary/10 p-2 rounded">
                      <Lightbulb className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold">Birthday Promotion</h3>
                      <p className="text-muted-foreground">Birthday greeting with special offer</p>
                    </div>
                  </li>
                </ul>
              </div>
              
              <h2>Monitoring Automation Performance</h2>
              <p>
                Track how your automations are performing:
              </p>
              <ul>
                <li>Go to Automation > Analytics to view performance metrics</li>
                <li>Monitor key stats like open rates, response rates, and goal completion</li>
                <li>View the number of clients currently in each automation</li>
                <li>Identify bottlenecks or drop-off points in your sequences</li>
                <li>Compare performance across different automations</li>
              </ul>
              
              <h2>Best Practices for Effective Automations</h2>
              
              <h3>Timing Considerations</h3>
              <ul>
                <li>Space out messages appropriately (not too frequent, not too sparse)</li>
                <li>Consider time zones when scheduling messages</li>
                <li>Avoid sending messages outside of business hours</li>
                <li>Allow sufficient time for clients to respond before following up</li>
              </ul>
              
              <h3>Message Content Tips</h3>
              <ul>
                <li>Keep messages concise and focused</li>
                <li>Personalize with client-specific information</li>
                <li>Include clear calls to action</li>
                <li>Vary your message types to maintain engagement</li>
                <li>Ensure each message adds value (don't just send reminders)</li>
              </ul>
              
              <h3>Automation Management</h3>
              <ul>
                <li>Regularly review and update your automations</li>
                <li>Test automations before activating them</li>
                <li>Don't overwhelm clients with too many automated sequences</li>
                <li>Always provide an easy way for clients to opt out</li>
                <li>Monitor performance and refine based on results</li>
              </ul>
              
              <div className="bg-secondary/20 rounded-xl p-6 my-8">
                <h3 className="text-xl font-semibold mb-2">Need Inspiration?</h3>
                <p className="mb-4">
                  Check out our library of automation templates and examples to get ideas for your business.
                </p>
                <Button asChild>
                  <Link href="/resources/automation-templates">Browse Templates</Link>
                </Button>
              </div>
            </div>
          </motion.div>
          
          {/* Navigation */}
          <div className="flex justify-between items-center mt-12 pt-8 border-t">
            <Button variant="outline" asChild>
              <Link href="/help/guides/ai-messaging" className="flex items-center">
                <ChevronLeft className="mr-2 h-4 w-4" />
                AI Messaging Guide
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/help/guides/scheduling" className="flex items-center">
                Scheduling Guide
                <ChevronRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
