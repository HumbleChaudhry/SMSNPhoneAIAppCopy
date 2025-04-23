'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from "@/components/ui/button";

export default function NavigationPage() {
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
            <span>Navigation</span>
          </div>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl font-bold mb-6">Navigating the Dashboard</h1>
            <div className="text-muted-foreground mb-8 flex items-center">
              <span>Last updated: April 24, 2025</span>
              <span className="mx-2">•</span>
              <span>6 min read</span>
            </div>
            
            <div className="prose prose-lg max-w-none">
              <p className="lead">
                Understanding how to navigate the ClientComm dashboard is essential for efficiently managing your client communications. This guide will walk you through the main sections of the interface and help you find what you need quickly.
              </p>
              
              <h2>Dashboard Overview</h2>
              <p>
                The ClientComm dashboard is designed to give you a quick overview of your communication activity and provide easy access to all features. Here's a breakdown of the main sections:
              </p>
              
              <div className="my-8 rounded-xl overflow-hidden border border-border">
                <div className="relative aspect-video">
                  <Image 
                    src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=1200&auto=format&fit=crop" 
                    alt="ClientComm Dashboard" 
                    fill 
                    className="object-cover" 
                  />
                </div>
                <div className="p-4 bg-card">
                  <p className="text-sm text-muted-foreground mb-0">
                    The main dashboard in ClientComm
                  </p>
                </div>
              </div>
              
              <h2>Main Navigation</h2>
              <p>
                The main navigation menu is located on the left side of the screen and includes these key sections:
              </p>
              
              <div className="not-prose bg-card border border-border rounded-xl p-6 my-8">
                <ul className="space-y-6">
                  <li>
                    <h3 className="font-semibold text-lg">Dashboard</h3>
                    <p className="text-muted-foreground">Your home screen with activity overview, key metrics, and quick actions</p>
                  </li>
                  <li>
                    <h3 className="font-semibold text-lg">Messages</h3>
                    <p className="text-muted-foreground">All your conversations with clients, organized by contact or company</p>
                  </li>
                  <li>
                    <h3 className="font-semibold text-lg">Contacts</h3>
                    <p className="text-muted-foreground">Your client database with contact information and communication history</p>
                  </li>
                  <li>
                    <h3 className="font-semibold text-lg">Calendar</h3>
                    <p className="text-muted-foreground">Your schedule with appointments and availability management</p>
                  </li>
                  <li>
                    <h3 className="font-semibold text-lg">Automation</h3>
                    <p className="text-muted-foreground">Create and manage automated message sequences and follow-ups</p>
                  </li>
                  <li>
                    <h3 className="font-semibold text-lg">Companies</h3>
                    <p className="text-muted-foreground">Manage multiple business profiles if you work with different companies</p>
                  </li>
                  <li>
                    <h3 className="font-semibold text-lg">Analytics</h3>
                    <p className="text-muted-foreground">Reports and insights on your messaging activity and client engagement</p>
                  </li>
                  <li>
                    <h3 className="font-semibold text-lg">Settings</h3>
                    <p className="text-muted-foreground">Configure your account, preferences, integrations, and team members</p>
                  </li>
                </ul>
              </div>
              
              <h2>Top Bar Navigation</h2>
              <p>
                The top bar of the dashboard contains several important elements:
              </p>
              <ul>
                <li><strong>Company Selector:</strong> Switch between different company profiles if you manage multiple businesses</li>
                <li><strong>Search:</strong> Quickly find contacts, messages, or other content</li>
                <li><strong>Notifications:</strong> View alerts about new messages, completed automations, etc.</li>
                <li><strong>Help:</strong> Access the help center and support options</li>
                <li><strong>Profile:</strong> Access your account settings and preferences</li>
              </ul>
              
              <h2>Dashboard Widgets</h2>
              <p>
                The main dashboard screen contains widgets that provide at-a-glance information:
              </p>
              <ul>
                <li><strong>Activity Feed:</strong> Recent messages and client interactions</li>
                <li><strong>Quick Stats:</strong> Key metrics like message volume, response rate, and active clients</li>
                <li><strong>Upcoming Appointments:</strong> Your schedule for the day or week</li>
                <li><strong>Active Automations:</strong> Currently running automated sequences</li>
                <li><strong>AI Assistant Status:</strong> Performance metrics for your AI messaging assistant</li>
              </ul>
              
              <div className="bg-muted rounded-xl p-6 my-8">
                <h3 className="text-xl font-semibold mb-2">Pro Tip</h3>
                <p className="mb-0">
                  You can customize your dashboard by clicking the "Customize" button in the top right corner. Drag and drop widgets to rearrange them, or add/remove widgets based on what's most important to your workflow.
                </p>
              </div>
              
              <h2>Messages Section</h2>
              <p>
                The Messages section is where you'll spend most of your time. It's organized into:
              </p>
              <ul>
                <li><strong>Inbox:</strong> All active conversations</li>
                <li><strong>Unread:</strong> Messages that need your attention</li>
                <li><strong>Starred:</strong> Important conversations you've marked</li>
                <li><strong>AI Handled:</strong> Conversations being managed by your AI assistant</li>
                <li><strong>Archived:</strong> Completed or inactive conversations</li>
              </ul>
              
              <p>
                The conversation view shows the message history with a client, with a text input field at the bottom for sending new messages. You can also access quick actions like scheduling, sending templates, or transferring the conversation to another team member.
              </p>
              
              <h2>Contacts Section</h2>
              <p>
                The Contacts section helps you manage your client database:
              </p>
              <ul>
                <li><strong>All Contacts:</strong> Your complete client list</li>
                <li><strong>Groups:</strong> Contacts organized by custom categories</li>
                <li><strong>Import/Export:</strong> Tools for adding or backing up contacts</li>
                <li><strong>Contact Profile:</strong> Detailed view of a client's information and communication history</li>
              </ul>
              
              <h2>Calendar Section</h2>
              <p>
                The Calendar section helps you manage your schedule:
              </p>
              <ul>
                <li><strong>Day/Week/Month Views:</strong> Different ways to visualize your schedule</li>
                <li><strong>Availability:</strong> Set your working hours and buffer times</li>
                <li><strong>Appointment Types:</strong> Configure different types of meetings with custom durations</li>
                <li><strong>Booking Links:</strong> Create shareable links for clients to book appointments</li>
              </ul>
              
              <h2>Keyboard Shortcuts</h2>
              <p>
                ClientComm offers keyboard shortcuts to help you navigate more efficiently:
              </p>
              
              <div className="not-prose bg-card border border-border rounded-xl p-6 my-8">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center justify-between">
                    <span>Go to Dashboard</span>
                    <kbd className="px-2 py-1 bg-muted rounded text-sm">G + D</kbd>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Go to Messages</span>
                    <kbd className="px-2 py-1 bg-muted rounded text-sm">G + M</kbd>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Go to Contacts</span>
                    <kbd className="px-2 py-1 bg-muted rounded text-sm">G + C</kbd>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Go to Calendar</span>
                    <kbd className="px-2 py-1 bg-muted rounded text-sm">G + A</kbd>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>New Message</span>
                    <kbd className="px-2 py-1 bg-muted rounded text-sm">N</kbd>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Search</span>
                    <kbd className="px-2 py-1 bg-muted rounded text-sm">/</kbd>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Help</span>
                    <kbd className="px-2 py-1 bg-muted rounded text-sm">?</kbd>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Settings</span>
                    <kbd className="px-2 py-1 bg-muted rounded text-sm">G + S</kbd>
                  </div>
                </div>
              </div>
              
              <p>
                To view a complete list of keyboard shortcuts, press <kbd>?</kbd> at any time while using ClientComm.
              </p>
              
              <h2>Mobile Navigation</h2>
              <p>
                The ClientComm mobile app has a simplified navigation structure:
              </p>
              <ul>
                <li><strong>Bottom Tabs:</strong> Quick access to Messages, Contacts, Calendar, and More</li>
                <li><strong>More Tab:</strong> Contains additional sections like Automation, Analytics, and Settings</li>
                <li><strong>Swipe Actions:</strong> Swipe on messages or contacts for quick actions</li>
                <li><strong>Pull to Refresh:</strong> Update your data by pulling down on any screen</li>
              </ul>
              
              <div className="bg-secondary/20 rounded-xl p-6 my-8">
                <h3 className="text-xl font-semibold mb-2">Need More Help?</h3>
                <p className="mb-4">
                  If you're having trouble finding something in the ClientComm interface, our support team is here to help.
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
              <Link href="/help/getting-started/first-steps" className="flex items-center">
                <ChevronLeft className="mr-2 h-4 w-4" />
                First Steps
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/help/guides/ai-messaging" className="flex items-center">
                AI Messaging Guide
                <ChevronRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
