'use client';

import React from 'react';
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { Zap, Bell, MessageSquare } from "lucide-react";
import { motion } from "framer-motion";

export default function AutomationFeaturePage() {
  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4">
        {/* Hero Section */}
        <div className="max-w-4xl mx-auto text-center mb-16">
          <h1 className="text-5xl font-bold mb-6">Automated Follow-ups</h1>
          <p className="text-xl text-muted-foreground mb-8">
            Create custom message generators for reminders, follow-ups and promotions that keep your clients engaged
          </p>
          <Button size="lg" className="text-lg px-8" asChild>
            <Link href="/download">Get Started</Link>
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <div className="bg-card border border-border rounded-xl p-8">
            <Zap className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">Custom Automations</h3>
            <p className="text-muted-foreground">
              Create personalized follow-up sequences based on client actions and timelines.
            </p>
          </div>

          <div className="bg-card border border-border rounded-xl p-8">
            <Bell className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">Smart Reminders</h3>
            <p className="text-muted-foreground">
              Send timely reminders for appointments, payments, and important deadlines.
            </p>
          </div>

          <div className="bg-card border border-border rounded-xl p-8">
            <MessageSquare className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">Promotional Campaigns</h3>
            <p className="text-muted-foreground">
              Schedule and send targeted promotional messages to specific client segments.
            </p>
          </div>
        </div>

        {/* How It Works */}
        <div className="max-w-4xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-center mb-8">How It Works</h2>

          <div className="space-y-8">
            <div className="flex flex-col md:flex-row gap-6 items-center">
              <div className="md:w-1/3 flex-shrink-0 rounded-xl aspect-square overflow-hidden relative">
                <Image
                  src="https://images.unsplash.com/photo-1586892477838-2b96e85e0f96?q=80&w=800&auto=format&fit=crop"
                  alt="Message Templates"
                  fill
                  className="object-cover"
                />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Create Message Templates</h3>
                <p className="text-muted-foreground">
                  Design reusable message templates with personalization variables that automatically fill in with client information.
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-6 items-center">
              <div className="md:w-1/3 flex-shrink-0 rounded-xl aspect-square overflow-hidden relative md:order-last">
                <Image
                  src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=800&auto=format&fit=crop"
                  alt="Workflow Setup"
                  fill
                  className="object-cover"
                />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Set Up Workflows</h3>
                <p className="text-muted-foreground">
                  Define triggers and conditions for when messages should be sent. For example, send a follow-up 3 days after an appointment or a reminder 24 hours before.
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-6 items-center">
              <div className="md:w-1/3 flex-shrink-0 rounded-xl aspect-square overflow-hidden relative">
                <Image
                  src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=800&auto=format&fit=crop"
                  alt="Analytics Dashboard"
                  fill
                  className="object-cover"
                />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Track Engagement</h3>
                <p className="text-muted-foreground">
                  Monitor which automated messages are most effective with detailed analytics on open rates, response rates, and client actions.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Example Automations */}
        <div className="max-w-4xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-center mb-8">Example Automations</h2>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="text-xl font-semibold mb-4">Appointment Follow-up</h3>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-medium">1</span>
                  </div>
                  <p>Appointment completed</p>
                </div>
                <div className="w-0.5 h-6 bg-border ml-4"></div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-medium">2</span>
                  </div>
                  <p>Wait 24 hours</p>
                </div>
                <div className="w-0.5 h-6 bg-border ml-4"></div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-medium">3</span>
                  </div>
                  <p>Send thank you message</p>
                </div>
                <div className="w-0.5 h-6 bg-border ml-4"></div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-medium">4</span>
                  </div>
                  <p>Wait 7 days</p>
                </div>
                <div className="w-0.5 h-6 bg-border ml-4"></div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-medium">5</span>
                  </div>
                  <p>Send feedback request</p>
                </div>
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="text-xl font-semibold mb-4">Birthday Promotion</h3>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-medium">1</span>
                  </div>
                  <p>Client birthday is 7 days away</p>
                </div>
                <div className="w-0.5 h-6 bg-border ml-4"></div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-medium">2</span>
                  </div>
                  <p>Send special offer message</p>
                </div>
                <div className="w-0.5 h-6 bg-border ml-4"></div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-medium">3</span>
                  </div>
                  <p>If no response after 3 days</p>
                </div>
                <div className="w-0.5 h-6 bg-border ml-4"></div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-medium">4</span>
                  </div>
                  <p>Send gentle reminder</p>
                </div>
                <div className="w-0.5 h-6 bg-border ml-4"></div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-medium">5</span>
                  </div>
                  <p>On birthday, send birthday wishes</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="bg-secondary/20 rounded-xl p-8 text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">Ready to automate your client follow-ups?</h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Get started with ClientComm today and keep your clients engaged with smart, automated messaging.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Button size="lg" className="text-lg px-8" asChild>
              <Link href="/download">Download Now</Link>
            </Button>
            <Button variant="outline" size="lg" className="text-lg px-8" asChild>
              <Link href="/demo">Book a Demo</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
