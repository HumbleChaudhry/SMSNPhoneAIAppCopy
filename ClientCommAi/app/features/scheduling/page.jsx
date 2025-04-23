'use client';

import React from 'react';
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { Calendar, Brain, Clock } from "lucide-react";
import { motion } from "framer-motion";

export default function SchedulingFeaturePage() {
  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4">
        {/* Hero Section */}
        <div className="max-w-4xl mx-auto text-center mb-16">
          <h1 className="text-5xl font-bold mb-6">Smart Scheduling</h1>
          <p className="text-xl text-muted-foreground mb-8">
            Effortlessly manage appointments with AI-assisted scheduling that syncs with your calendar
          </p>
          <Button size="lg" className="text-lg px-8" asChild>
            <Link href="/download">Get Started</Link>
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <div className="bg-card border border-border rounded-xl p-8">
            <Calendar className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">Calendar Integration</h3>
            <p className="text-muted-foreground">
              Seamlessly sync with Google Calendar, Outlook, and other popular calendar services.
            </p>
          </div>

          <div className="bg-card border border-border rounded-xl p-8">
            <Brain className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">AI Scheduling</h3>
            <p className="text-muted-foreground">
              Let AI handle the back-and-forth of finding the perfect time for appointments.
            </p>
          </div>

          <div className="bg-card border border-border rounded-xl p-8">
            <Clock className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">Automated Reminders</h3>
            <p className="text-muted-foreground">
              Send automatic reminders to reduce no-shows and keep clients informed.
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
                  src="https://images.unsplash.com/photo-1506784983877-45594efa4cbe?q=80&w=800&auto=format&fit=crop"
                  alt="Calendar Integration"
                  fill
                  className="object-cover"
                />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Connect Your Calendar</h3>
                <p className="text-muted-foreground">
                  Link your existing calendar to ClientComm to automatically sync your availability and prevent double-bookings.
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-6 items-center">
              <div className="md:w-1/3 flex-shrink-0 rounded-xl aspect-square overflow-hidden relative md:order-last">
                <Image
                  src="https://images.unsplash.com/photo-1611224885990-ab7363d1f2a9?q=80&w=800&auto=format&fit=crop"
                  alt="Set Availability"
                  fill
                  className="object-cover"
                />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Set Your Availability</h3>
                <p className="text-muted-foreground">
                  Define your working hours, buffer times between appointments, and any recurring unavailability.
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-6 items-center">
              <div className="md:w-1/3 flex-shrink-0 rounded-xl aspect-square overflow-hidden relative">
                <Image
                  src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=800&auto=format&fit=crop"
                  alt="Client Booking"
                  fill
                  className="object-cover"
                />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Client Booking</h3>
                <p className="text-muted-foreground">
                  Clients can book appointments directly through text messages, with AI suggesting available times based on your calendar.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Example Interaction */}
        <div className="max-w-4xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-center mb-8">See It In Action</h2>

          <div className="bg-card border border-border rounded-xl p-8">
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-full bg-muted flex-shrink-0 overflow-hidden relative">
                  <Image
                    src="https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=200&auto=format&fit=crop"
                    alt="Client Avatar"
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="bg-muted rounded-xl p-4 max-w-[80%]">
                  <p>I need to schedule a haircut sometime next week.</p>
                </div>
              </div>

              <div className="flex gap-4 justify-end">
                <div className="bg-primary/10 rounded-xl p-4 max-w-[80%]">
                  <p>I'd be happy to help you schedule a haircut for next week. Based on your stylist's availability, here are some options:</p>
                  <ul className="list-disc pl-5 mt-2">
                    <li>Tuesday, April 25 at 10:00 AM</li>
                    <li>Wednesday, April 26 at 2:30 PM</li>
                    <li>Friday, April 28 at 11:15 AM</li>
                  </ul>
                  <p className="mt-2">Would any of these times work for you?</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-primary/20 flex-shrink-0 flex items-center justify-center">
                  <Brain className="h-6 w-6 text-primary" />
                </div>
              </div>

              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-full bg-muted flex-shrink-0 overflow-hidden relative">
                  <Image
                    src="https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=200&auto=format&fit=crop"
                    alt="Client Avatar"
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="bg-muted rounded-xl p-4 max-w-[80%]">
                  <p>Friday at 11:15 works for me.</p>
                </div>
              </div>

              <div className="flex gap-4 justify-end">
                <div className="bg-primary/10 rounded-xl p-4 max-w-[80%]">
                  <p>Great! I've scheduled your haircut for Friday, April 28 at 11:15 AM with your stylist. You'll receive a confirmation email shortly, and I'll send you a reminder 24 hours before your appointment. Is there anything else you need?</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-primary/20 flex-shrink-0 flex items-center justify-center">
                  <Brain className="h-6 w-6 text-primary" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="bg-secondary/20 rounded-xl p-8 text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">Ready to simplify your scheduling?</h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Get started with ClientComm today and let our AI handle appointment scheduling while you focus on serving your clients.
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
