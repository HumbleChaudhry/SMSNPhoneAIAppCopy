'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { Button } from "@/components/ui/button";

export default function SchedulingGuidePage() {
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
            <span>Scheduling</span>
          </div>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl font-bold mb-6">Smart Scheduling Guide</h1>
            <div className="text-muted-foreground mb-8 flex items-center">
              <span>Last updated: April 24, 2025</span>
              <span className="mx-2">•</span>
              <span>9 min read</span>
            </div>
            
            <div className="prose prose-lg max-w-none">
              <p className="lead">
                ClientComm's smart scheduling features allow clients to book appointments directly through AI-assisted scheduling that syncs with your calendar. This guide will help you set up and optimize your scheduling system.
              </p>
              
              <h2>Setting Up Your Calendar</h2>
              <p>
                The first step is connecting your existing calendar to ClientComm:
              </p>
              
              <h3>Connecting Calendar Services</h3>
              <ol>
                <li>Go to Settings > Integrations > Calendar</li>
                <li>Click "Connect Calendar"</li>
                <li>Choose your calendar provider:
                  <ul>
                    <li>Google Calendar</li>
                    <li>Microsoft Outlook</li>
                    <li>Apple Calendar</li>
                    <li>Other (CalDAV)</li>
                  </ul>
                </li>
                <li>Follow the authentication steps for your chosen provider</li>
                <li>Select which calendars to sync (you can choose multiple calendars)</li>
                <li>Set the sync direction (two-way sync is recommended)</li>
              </ol>
              
              <div className="my-8 rounded-xl overflow-hidden border border-border">
                <div className="relative aspect-video">
                  <Image 
                    src="https://images.unsplash.com/photo-1506784983877-45594efa4cbe?q=80&w=1200&auto=format&fit=crop" 
                    alt="Calendar Integration" 
                    fill 
                    className="object-cover" 
                  />
                </div>
                <div className="p-4 bg-card">
                  <p className="text-sm text-muted-foreground mb-0">
                    Calendar integration settings in ClientComm
                  </p>
                </div>
              </div>
              
              <h3>Setting Your Availability</h3>
              <p>
                Define when you're available for appointments:
              </p>
              <ol>
                <li>Go to Settings > Scheduling > Availability</li>
                <li>Set your regular business hours for each day of the week</li>
                <li>Add any recurring unavailability (e.g., lunch breaks, staff meetings)</li>
                <li>Set your time zone</li>
                <li>Configure how far in advance clients can book (e.g., 2 hours to 30 days)</li>
                <li>Set how far into the future your calendar is visible</li>
              </ol>
              
              <div className="not-prose bg-muted rounded-xl p-6 my-8 flex gap-4">
                <Clock className="h-6 w-6 text-primary flex-shrink-0 mt-1" />
                <div>
                  <h3 className="text-xl font-semibold mb-2">Pro Tip</h3>
                  <p className="mb-0">
                    Create buffer times between appointments to give yourself breathing room. Go to Settings > Scheduling > Buffer Times and set time before and after appointments (e.g., 15 minutes).
                  </p>
                </div>
              </div>
              
              <h2>Creating Appointment Types</h2>
              <p>
                Appointment types define the different kinds of meetings clients can book:
              </p>
              
              <h3>Basic Appointment Setup</h3>
              <ol>
                <li>Go to Settings > Scheduling > Appointment Types</li>
                <li>Click "Create New Appointment Type"</li>
                <li>Configure the basic details:
                  <ul>
                    <li><strong>Name:</strong> What clients will see (e.g., "Initial Consultation")</li>
                    <li><strong>Duration:</strong> How long the appointment will last</li>
                    <li><strong>Color:</strong> For visual identification in your calendar</li>
                    <li><strong>Description:</strong> Details about what the appointment includes</li>
                  </ul>
                </li>
                <li>Set pricing information if applicable</li>
                <li>Configure availability (use default or set custom availability for this type)</li>
                <li>Save your appointment type</li>
              </ol>
              
              <h3>Advanced Appointment Settings</h3>
              <p>
                Fine-tune your appointment types with these additional options:
              </p>
              <ul>
                <li><strong>Location Options:</strong> In-person, phone, video call (with integration options for Zoom, Teams, etc.)</li>
                <li><strong>Booking Form:</strong> Custom questions to collect information from clients when they book</li>
                <li><strong>Booking Limits:</strong> Maximum appointments per day/week for this type</li>
                <li><strong>Minimum Notice:</strong> How far in advance clients must book</li>
                <li><strong>Cancellation Policy:</strong> Rules and deadlines for cancellations</li>
                <li><strong>Booking Window:</strong> How far in the future clients can book this type</li>
              </ul>
              
              <h2>AI-Assisted Scheduling</h2>
              <p>
                ClientComm's AI can handle the back-and-forth of scheduling with clients:
              </p>
              
              <h3>Enabling AI Scheduling</h3>
              <ol>
                <li>Go to Settings > AI Assistant > Scheduling</li>
                <li>Toggle "Enable AI Scheduling" to ON</li>
                <li>Select which appointment types the AI can book</li>
                <li>Configure scheduling preferences:
                  <ul>
                    <li><strong>Confirmation Required:</strong> Whether you need to approve AI-scheduled appointments</li>
                    <li><strong>Suggestion Style:</strong> How many options the AI should offer (e.g., 3 options, next available, etc.)</li>
                    <li><strong>Time Preferences:</strong> Prioritize mornings, afternoons, or evenings when suggesting times</li>
                  </ul>
                </li>
              </ol>
              
              <h3>How AI Scheduling Works</h3>
              <p>
                When a client asks about booking an appointment via text:
              </p>
              <ol>
                <li>The AI recognizes the scheduling intent</li>
                <li>It asks for any necessary details (service type, preferred time frame)</li>
                <li>It checks your calendar for available slots based on your settings</li>
                <li>It suggests available times to the client</li>
                <li>Once the client confirms a time, the AI books the appointment</li>
                <li>The AI sends a confirmation message with appointment details</li>
                <li>The appointment is added to your calendar</li>
                <li>Reminders are automatically scheduled</li>
              </ol>
              
              <div className="my-8 rounded-xl overflow-hidden border border-border">
                <div className="relative aspect-video">
                  <Image 
                    src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=1200&auto=format&fit=crop" 
                    alt="AI Scheduling Conversation" 
                    fill 
                    className="object-cover" 
                  />
                </div>
                <div className="p-4 bg-card">
                  <p className="text-sm text-muted-foreground mb-0">
                    Example of an AI-assisted scheduling conversation
                  </p>
                </div>
              </div>
              
              <h2>Booking Links and Widgets</h2>
              <p>
                In addition to AI scheduling, you can provide direct booking options:
              </p>
              
              <h3>Creating Booking Links</h3>
              <ol>
                <li>Go to Settings > Scheduling > Booking Links</li>
                <li>Click "Create New Booking Link"</li>
                <li>Choose which appointment types to include</li>
                <li>Configure link settings:
                  <ul>
                    <li><strong>Link Name:</strong> For your reference</li>
                    <li><strong>Custom URL:</strong> Personalized link path</li>
                    <li><strong>Availability:</strong> Default or custom for this link</li>
                    <li><strong>Expiration:</strong> Whether the link should expire</li>
                  </ul>
                </li>
                <li>Customize the booking page appearance</li>
                <li>Save and copy your booking link</li>
              </ol>
              
              <p>
                You can share this link directly with clients, include it in your email signature, or add it to your website.
              </p>
              
              <h3>Embedding Booking Widgets</h3>
              <p>
                Add scheduling functionality directly to your website:
              </p>
              <ol>
                <li>Go to Settings > Scheduling > Booking Widgets</li>
                <li>Click "Create New Widget"</li>
                <li>Choose the widget type:
                  <ul>
                    <li><strong>Inline Calendar:</strong> Full booking calendar embedded in your page</li>
                    <li><strong>Popup Button:</strong> Button that opens a booking popup when clicked</li>
                    <li><strong>Sidebar Widget:</strong> Calendar that slides in from the side of your page</li>
                  </ul>
                </li>
                <li>Configure widget settings and appearance</li>
                <li>Copy the generated code and add it to your website</li>
              </ol>
              
              <h2>Managing Appointments</h2>
              <p>
                Once appointments are booked, you'll need to manage them:
              </p>
              
              <h3>Viewing Your Schedule</h3>
              <ul>
                <li>Go to Calendar in the main navigation</li>
                <li>Switch between day, week, and month views</li>
                <li>Click on any appointment to view details</li>
                <li>Use the agenda view for a list-based view of upcoming appointments</li>
                <li>Filter by appointment type or client</li>
              </ul>
              
              <h3>Handling Changes and Cancellations</h3>
              <p>
                When you need to modify appointments:
              </p>
              <ol>
                <li>Click on the appointment in your calendar</li>
                <li>Select "Reschedule" or "Cancel"</li>
                <li>For rescheduling, select a new time</li>
                <li>Add a note explaining the change if needed</li>
                <li>Choose whether to notify the client</li>
                <li>Confirm the change</li>
              </ol>
              
              <p>
                When clients need to change appointments, they can:
              </p>
              <ul>
                <li>Reply to their confirmation or reminder message</li>
                <li>Click the reschedule/cancel link in their confirmation email</li>
                <li>Text a request to reschedule (the AI can handle this)</li>
              </ul>
              
              <h2>Automated Reminders</h2>
              <p>
                Reduce no-shows with automated appointment reminders:
              </p>
              
              <h3>Setting Up Reminders</h3>
              <ol>
                <li>Go to Settings > Scheduling > Reminders</li>
                <li>Click "Create New Reminder"</li>
                <li>Configure when the reminder should be sent (e.g., 24 hours before appointment)</li>
                <li>Create the reminder message (use variables like {"{appointment_time}"} and {"{appointment_type}"})</li>
                <li>Choose which appointment types this reminder applies to</li>
                <li>Set the delivery method (SMS, email, or both)</li>
                <li>Save your reminder</li>
              </ol>
              
              <p>
                You can create multiple reminders for each appointment (e.g., 1 week before, 1 day before, and 1 hour before).
              </p>
              
              <h3>Follow-up Messages</h3>
              <p>
                You can also set up automatic messages after appointments:
              </p>
              <ol>
                <li>Go to Settings > Scheduling > Follow-ups</li>
                <li>Click "Create New Follow-up"</li>
                <li>Configure when the message should be sent (e.g., 1 day after appointment)</li>
                <li>Create the follow-up message (thank you, feedback request, etc.)</li>
                <li>Choose which appointment types this follow-up applies to</li>
                <li>Save your follow-up</li>
              </ol>
              
              <div className="bg-secondary/20 rounded-xl p-6 my-8">
                <h3 className="text-xl font-semibold mb-2">Scheduling Analytics</h3>
                <p className="mb-4">
                  Track your scheduling performance in Analytics > Appointments. Monitor metrics like booking rate, cancellation rate, and popular appointment times to optimize your availability.
                </p>
                <Button asChild>
                  <Link href="/help/guides/analytics">Learn About Analytics</Link>
                </Button>
              </div>
              
              <h2>Team Scheduling</h2>
              <p>
                If you have multiple team members, you can set up team scheduling:
              </p>
              
              <h3>Adding Team Members</h3>
              <ol>
                <li>Go to Settings > Team</li>
                <li>Click "Add Team Member"</li>
                <li>Enter their email address and set their role</li>
                <li>Configure their permissions</li>
                <li>Have them accept the invitation and connect their calendar</li>
              </ol>
              
              <h3>Team Scheduling Options</h3>
              <p>
                ClientComm offers several team scheduling configurations:
              </p>
              <ul>
                <li><strong>Round Robin:</strong> Distribute appointments evenly among team members</li>
                <li><strong>Client Choice:</strong> Let clients choose which team member to book with</li>
                <li><strong>Skill-Based:</strong> Assign appointments based on service type and team member skills</li>
                <li><strong>Availability-Based:</strong> Book with whoever has the next available slot</li>
              </ul>
              
              <p>
                To configure team scheduling, go to Settings > Scheduling > Team Scheduling and select your preferred option.
              </p>
              
              <h2>Scheduling Best Practices</h2>
              <ul>
                <li>Block off preparation time before important appointments</li>
                <li>Set realistic buffer times between appointments</li>
                <li>Use different colors for different appointment types</li>
                <li>Create clear, descriptive appointment names</li>
                <li>Set boundaries on how far in advance clients can book</li>
                <li>Regularly review and update your availability</li>
                <li>Use multiple reminders to reduce no-shows</li>
                <li>Collect necessary information during booking to prepare effectively</li>
              </ul>
            </div>
          </motion.div>
          
          {/* Navigation */}
          <div className="flex justify-between items-center mt-12 pt-8 border-t">
            <Button variant="outline" asChild>
              <Link href="/help/guides/automation" className="flex items-center">
                <ChevronLeft className="mr-2 h-4 w-4" />
                Automation Guide
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/help/guides/companies" className="flex items-center">
                Companies Guide
                <ChevronRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
