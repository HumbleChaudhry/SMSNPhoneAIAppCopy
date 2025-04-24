'use client';

import React from 'react';
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { Brain, MessageSquare, Calendar, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { ParticlesBackground } from "@/components/particles-background";
import { ScrollReveal, StaggeredScrollReveal } from "@/components/scroll-reveal";
import { GradientText, ShimmerText } from "@/components/gradient-text";
import { AnimatedButton } from "@/components/animated-button";
import { Card3D } from "@/components/card-3d";
import { InteractiveFeatureCard } from "@/components/interactive-feature-card";
import { CursorSpotlight } from "@/components/cursor-spotlight";
import { TypingAnimation } from "@/components/typing-animation";

export default function AIMessagingFeaturePage() {
  return (
    <div className="min-h-screen bg-background pt-32 relative">
      {/* Background Effects */}
      <ParticlesBackground />
      <CursorSpotlight />

      <div className="container mx-auto px-4 relative z-10">
        {/* Hero Section */}
        <ScrollReveal className="max-w-4xl mx-auto text-center mb-16">
          <h1 className="text-6xl font-bold mb-6">
            <GradientText>AI-Powered</GradientText> Messaging
          </h1>
          <div className="h-16 mb-8">
            <TypingAnimation
              texts={[
                "Let our AI handle client inquiries automatically",
                "Provide information 24/7 without your intervention",
                "Schedule appointments while you focus on your business",
                "Respond to clients instantly at any time of day"
              ]}
              className="text-xl text-muted-foreground max-w-2xl mx-auto"
            />
          </div>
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
            title="Smart Responses"
            description="AI automatically responds to common client questions with accurate, personalized information."
            icon={Brain}
            color="#8F0B0B"
          />

          <InteractiveFeatureCard
            title="24/7 Availability"
            description="Your business is always available to respond to clients, even when you're not at your desk."
            icon={MessageSquare}
            color="#FF5757"
          />

          <InteractiveFeatureCard
            title="Automated Scheduling"
            description="AI can schedule appointments based on your availability without your intervention."
            icon={Calendar}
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
                    src="https://images.unsplash.com/photo-1677442135136-760c813a6f14?q=80&w=800&auto=format&fit=crop"
                    alt="AI Training"
                    fill
                    className="object-cover"
                  />
                </Card3D>
                <div>
                  <h3 className="text-2xl font-semibold mb-3">
                    <GradientText>Train Your AI</GradientText>
                  </h3>
                  <p className="text-muted-foreground text-lg">
                    Provide information about your business, services, and common client questions. The more information you provide, the smarter your AI becomes.
                  </p>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="left">
              <div className="flex flex-col md:flex-row gap-8 items-center">
                <div className="md:order-last">
                  <Card3D className="md:w-full flex-shrink-0 rounded-xl aspect-square overflow-hidden">
                    <Image
                      src="https://images.unsplash.com/photo-1682687982107-14943b4e2f1d?q=80&w=800&auto=format&fit=crop"
                      alt="AI Automation"
                      fill
                      className="object-cover"
                    />
                  </Card3D>
                </div>
                <div>
                  <h3 className="text-2xl font-semibold mb-3">
                    <GradientText from="#FF5757" to="#8F0B0B">Set Up Automations</GradientText>
                  </h3>
                  <p className="text-muted-foreground text-lg">
                    Configure which types of messages the AI should handle automatically and which should be escalated to you. Connect your calendar for scheduling capabilities.
                  </p>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="right">
              <div className="flex flex-col md:flex-row gap-8 items-center">
                <Card3D className="md:w-1/3 flex-shrink-0 rounded-xl aspect-square overflow-hidden">
                  <Image
                    src="https://images.unsplash.com/photo-1679083216051-aa510a1a2c0e?q=80&w=800&auto=format&fit=crop"
                    alt="AI Monitoring"
                    fill
                    className="object-cover"
                  />
                </Card3D>
                <div>
                  <h3 className="text-2xl font-semibold mb-3">
                    <GradientText>Monitor and Improve</GradientText>
                  </h3>
                  <p className="text-muted-foreground text-lg">
                    Review AI interactions with clients and provide feedback to improve responses. The AI learns from each interaction to get better over time.
                  </p>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>

        {/* Example Section */}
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
                        <p>Hi, I'd like to schedule a consultation for next week. What times do you have available?</p>
                      </div>
                    </div>,

                    <div className="flex gap-4 justify-end" key="message-2">
                      <div className="bg-primary/10 rounded-xl p-4 max-w-[80%]">
                        <p>Hello! I'd be happy to help you schedule a consultation. Looking at next week's availability, we have openings on:</p>
                        <ul className="list-disc pl-5 mt-2">
                          <li>Monday: 10am, 2pm</li>
                          <li>Wednesday: 11am, 3pm</li>
                          <li>Friday: 9am, 1pm</li>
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
                        <p>Wednesday at 3pm works for me.</p>
                      </div>
                    </div>,

                    <div className="flex gap-4 justify-end" key="message-4">
                      <div className="bg-primary/10 rounded-xl p-4 max-w-[80%]">
                        <p>Great! I've scheduled your consultation for Wednesday at 3pm. You'll receive a confirmation email shortly with all the details. Is there anything specific you'd like to discuss during the consultation so we can be prepared?</p>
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
              Ready to <GradientText>automate</GradientText> your client communications?
            </h2>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Get started with ClientComm today and let our AI handle routine client inquiries while you focus on growing your business.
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
