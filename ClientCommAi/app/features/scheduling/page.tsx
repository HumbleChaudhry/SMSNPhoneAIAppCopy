'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Calendar, Brain, Clock, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { ParticlesBackground } from '@/components/particles-background';
import { ScrollReveal, StaggeredScrollReveal } from '@/components/scroll-reveal';
import { GradientText, ShimmerText } from '@/components/gradient-text';
import { AnimatedButton } from '@/components/animated-button';
import { Card3D } from '@/components/card-3d';
import { InteractiveFeatureCard } from '@/components/interactive-feature-card';
import { CursorSpotlight } from '@/components/cursor-spotlight';

export default function SchedulingFeaturePage() {
  return (
    <div className="min-h-screen bg-background pt-32 relative">
      {/* Background Effects */}
      <ParticlesBackground />
      <CursorSpotlight />

      <div className="container mx-auto px-4 relative z-10">
        {/* Hero Section */}
        <ScrollReveal className="max-w-4xl mx-auto text-center mb-16">
          <h1 className="text-6xl font-bold mb-6">
            <GradientText>Smart</GradientText> Scheduling
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Effortlessly manage appointments with AI-assisted scheduling that syncs with your calendar
          </p>
          <AnimatedButton 
            href="/download" 
            variant="glow" 
            size="lg"
            icon={<ArrowRight />}
            className="text-lg px-8"
          >
            Get Started
          </AnimatedButton>
        </ScrollReveal>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <InteractiveFeatureCard
            title="Calendar Integration"
            description="Seamlessly sync with Google Calendar, Outlook, and other popular calendar services."
            icon={Calendar}
            color="#8F0B0B"
          />
          
          <InteractiveFeatureCard
            title="AI Scheduling"
            description="Let AI handle the back-and-forth of finding the perfect time for appointments."
            icon={Brain}
            color="#FF5757"
          />
          
          <InteractiveFeatureCard
            title="Automated Reminders"
            description="Send automatic reminders to reduce no-shows and keep clients informed."
            icon={Clock}
            color="#8F0B0B"
          />
        </div>

        {/* How It Works */}
        <div className="max-w-4xl mx-auto mb-16">
          <ScrollReveal>
            <h2 className="text-3xl font-bold text-center mb-8">
              <ShimmerText>How It Works</ShimmerText>
            </h2>
          </ScrollReveal>

          <div className="space-y-12">
            <ScrollReveal direction="right">
              <div className="flex flex-col md:flex-row gap-8 items-center">
                <Card3D className="md:w-1/3 flex-shrink-0 rounded-xl aspect-square overflow-hidden">
                  <Image
                    src="https://images.unsplash.com/photo-1506784983877-45594efa4cbe?q=80&w=800&auto=format&fit=crop"
                    alt="Calendar Integration"
                    fill
                    className="object-cover"
                  />
                </Card3D>
                <div>
                  <h3 className="text-2xl font-semibold mb-3">
                    <GradientText>Connect Your Calendar</GradientText>
                  </h3>
                  <p className="text-muted-foreground text-lg">
                    Link your existing calendar to ClientComm to automatically sync your availability and prevent double-bookings.
                  </p>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="left">
              <div className="flex flex-col md:flex-row gap-8 items-center">
                <div className="md:order-last">
                  <Card3D className="md:w-full flex-shrink-0 rounded-xl aspect-square overflow-hidden">
                    <Image
                      src="https://images.unsplash.com/photo-1611224885990-ab7363d1f2a9?q=80&w=800&auto=format&fit=crop"
                      alt="Set Availability"
                      fill
                      className="object-cover"
                    />
                  </Card3D>
                </div>
                <div>
                  <h3 className="text-2xl font-semibold mb-3">
                    <GradientText from="#FF5757" to="#8F0B0B">Set Your Availability</GradientText>
                  </h3>
                  <p className="text-muted-foreground text-lg">
                    Define your working hours, buffer times between appointments, and any recurring unavailability.
                  </p>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="right">
              <div className="flex flex-col md:flex-row gap-8 items-center">
                <Card3D className="md:w-1/3 flex-shrink-0 rounded-xl aspect-square overflow-hidden">
                  <Image
                    src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=800&auto=format&fit=crop"
                    alt="Client Booking"
                    fill
                    className="object-cover"
                  />
                </Card3D>
                <div>
                  <h3 className="text-2xl font-semibold mb-3">
                    <GradientText>Client Booking</GradientText>
                  </h3>
                  <p className="text-muted-foreground text-lg">
                    Clients can book appointments directly through text messages, with AI suggesting available times based on your calendar.
                  </p>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>

        {/* Example Interaction */}
        <div className="max-w-4xl mx-auto mb-16">
          <ScrollReveal>
            <h2 className="text-3xl font-bold text-center mb-8">
              <ShimmerText>See It In Action</ShimmerText>
            </h2>
          </ScrollReveal>

          <ScrollReveal>
            <Card3D className="bg-black/40 backdrop-blur-sm rounded-xl p-8">
              <div className="space-y-6">
                <StaggeredScrollReveal
                  children={[
                    <div className="flex gap-4" key="message-1">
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
                    </div>,

                    <div className="flex gap-4 justify-end" key="message-2">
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
                    </div>,

                    <div className="flex gap-4" key="message-3">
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
                    </div>,

                    <div className="flex gap-4 justify-end" key="message-4">
                      <div className="bg-primary/10 rounded-xl p-4 max-w-[80%]">
                        <p>Great! I've scheduled your haircut for Friday, April 28 at 11:15 AM with your stylist. You'll receive a confirmation email shortly, and I'll send you a reminder 24 hours before your appointment. Is there anything else you need?</p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-primary/20 flex-shrink-0 flex items-center justify-center">
                        <Brain className="h-6 w-6 text-primary" />
                      </div>
                    </div>
                  ]}
                  baseDelay={0.1}
                  staggerDelay={0.2}
                />
              </div>
            </Card3D>
          </ScrollReveal>
        </div>

        {/* CTA Section */}
        <div className="bg-secondary/20 rounded-xl p-12 text-center mb-16 relative overflow-hidden">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#8F0B0B_0%,transparent_70%)]" />
          </div>

          <ScrollReveal className="relative z-10">
            <h2 className="text-4xl font-bold mb-6">
              Ready to <GradientText>simplify</GradientText> your scheduling?
            </h2>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Get started with ClientComm today and let our AI handle appointment scheduling while you focus on serving your clients.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <AnimatedButton 
                href="/download" 
                variant="glow" 
                size="lg"
                icon={<ArrowRight />}
                className="text-lg px-8"
              >
                Download Now
              </AnimatedButton>
              <AnimatedButton 
                href="/demo" 
                variant="outline" 
                size="lg"
                className="text-lg px-8"
              >
                Book a Demo
              </AnimatedButton>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </div>
  );
}
