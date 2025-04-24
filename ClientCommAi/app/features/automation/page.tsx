'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Zap, Bell, MessageSquare, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { ParticlesBackground } from '@/components/particles-background';
import { ScrollReveal, StaggeredScrollReveal } from '@/components/scroll-reveal';
import { GradientText, ShimmerText } from '@/components/gradient-text';
import { AnimatedButton } from '@/components/animated-button';
import { Card3D } from '@/components/card-3d';
import { InteractiveFeatureCard } from '@/components/interactive-feature-card';
import { CursorSpotlight } from '@/components/cursor-spotlight';

export default function AutomationFeaturePage() {
  return (
    <div className="min-h-screen bg-background pt-32 relative">
      {/* Background Effects */}
      <ParticlesBackground />
      <CursorSpotlight />

      <div className="container mx-auto px-4 relative z-10">
        {/* Hero Section */}
        <ScrollReveal className="max-w-4xl mx-auto text-center mb-16">
          <h1 className="text-6xl font-bold mb-6">
            <GradientText>Automated</GradientText> Follow-ups
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Create custom message generators for reminders, follow-ups and promotions that keep your clients engaged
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
            title="Custom Automations"
            description="Create personalized follow-up sequences based on client actions and timelines."
            icon={Zap}
            color="#8F0B0B"
          />
          
          <InteractiveFeatureCard
            title="Smart Reminders"
            description="Send timely reminders for appointments, payments, and important deadlines."
            icon={Bell}
            color="#FF5757"
          />
          
          <InteractiveFeatureCard
            title="Promotional Campaigns"
            description="Schedule and send targeted promotional messages to specific client segments."
            icon={MessageSquare}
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
                    src="https://images.unsplash.com/photo-1586892477838-2b96e85e0f96?q=80&w=800&auto=format&fit=crop"
                    alt="Message Templates"
                    fill
                    className="object-cover"
                  />
                </Card3D>
                <div>
                  <h3 className="text-2xl font-semibold mb-3">
                    <GradientText>Create Message Templates</GradientText>
                  </h3>
                  <p className="text-muted-foreground text-lg">
                    Design reusable message templates with personalization variables that automatically fill in with client information.
                  </p>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="left">
              <div className="flex flex-col md:flex-row gap-8 items-center">
                <div className="md:order-last">
                  <Card3D className="md:w-full flex-shrink-0 rounded-xl aspect-square overflow-hidden">
                    <Image
                      src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=800&auto=format&fit=crop"
                      alt="Workflow Setup"
                      fill
                      className="object-cover"
                    />
                  </Card3D>
                </div>
                <div>
                  <h3 className="text-2xl font-semibold mb-3">
                    <GradientText from="#FF5757" to="#8F0B0B">Set Up Workflows</GradientText>
                  </h3>
                  <p className="text-muted-foreground text-lg">
                    Define triggers and conditions for when messages should be sent. For example, send a follow-up 3 days after an appointment or a reminder 24 hours before.
                  </p>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="right">
              <div className="flex flex-col md:flex-row gap-8 items-center">
                <Card3D className="md:w-1/3 flex-shrink-0 rounded-xl aspect-square overflow-hidden">
                  <Image
                    src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=800&auto=format&fit=crop"
                    alt="Analytics Dashboard"
                    fill
                    className="object-cover"
                  />
                </Card3D>
                <div>
                  <h3 className="text-2xl font-semibold mb-3">
                    <GradientText>Track Engagement</GradientText>
                  </h3>
                  <p className="text-muted-foreground text-lg">
                    Monitor which automated messages are most effective with detailed analytics on open rates, response rates, and client actions.
                  </p>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>

        {/* Example Automations */}
        <div className="max-w-4xl mx-auto mb-16">
          <ScrollReveal>
            <h2 className="text-3xl font-bold text-center mb-8">
              <ShimmerText>Example Automations</ShimmerText>
            </h2>
          </ScrollReveal>

          <div className="grid md:grid-cols-2 gap-8">
            <ScrollReveal delay={0.1}>
              <Card3D className="bg-card border border-border rounded-xl p-6 h-full">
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
              </Card3D>
            </ScrollReveal>

            <ScrollReveal delay={0.2}>
              <Card3D className="bg-card border border-border rounded-xl p-6 h-full">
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
              </Card3D>
            </ScrollReveal>
          </div>
        </div>

        {/* CTA Section */}
        <div className="bg-secondary/20 rounded-xl p-12 text-center mb-16 relative overflow-hidden">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#8F0B0B_0%,transparent_70%)]" />
          </div>

          <ScrollReveal className="relative z-10">
            <h2 className="text-4xl font-bold mb-6">
              Ready to <GradientText>automate</GradientText> your client follow-ups?
            </h2>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Get started with ClientComm today and keep your clients engaged with smart, automated messaging.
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
