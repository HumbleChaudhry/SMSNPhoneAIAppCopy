'use client';

import React from 'react';
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import { MessageSquareText, Calendar, BarChart3, Zap, ArrowRight, Brain, Bell, Users } from "lucide-react"
import { AnimatedFeatures } from "@/components/animated-features"
import { OnboardingCarousel } from "@/components/onboarding-carousel"
import Image from "next/image"
import { motion } from "framer-motion"
import { ParticlesBackground } from "@/components/particles-background"
import { FloatingElements } from "@/components/floating-elements"
import { InteractiveFeatureCard } from "@/components/interactive-feature-card"
import { StatsRow } from "@/components/animated-counter"
import { ScrollReveal, StaggeredScrollReveal } from "@/components/scroll-reveal"
import { GradientText, ShimmerText } from "@/components/gradient-text"
import { AnimatedButton } from "@/components/animated-button"
import { CursorSpotlight } from "@/components/cursor-spotlight"
import { Card3D } from "@/components/card-3d"
import { TypingAnimation } from "@/components/typing-animation"

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* Background Effects */}
      <ParticlesBackground />
      <FloatingElements />
      <CursorSpotlight />

      {/* Hero Section */}
      <section className="py-32 relative overflow-hidden">
        <div className="container mx-auto px-4 relative z-10">
          <ScrollReveal>
            <div className="text-center mb-16">
              <h1 className="text-6xl font-bold mb-6">
                Welcome to <GradientText>ClientComm</GradientText>
              </h1>
              <div className="h-16 mb-8">
                <TypingAnimation
                  texts={[
                    "Seamlessly manage client communications",
                    "Grow your business with smart automation",
                    "Let AI handle routine client inquiries",
                    "Schedule appointments automatically"
                  ]}
                  className="text-xl text-muted-foreground max-w-2xl mx-auto"
                />
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <AnimatedButton
                  href="/download"
                  variant="glow"
                  size="lg"
                  icon={<ArrowRight />}
                >
                  Get Started
                </AnimatedButton>
                <AnimatedButton
                  href="/login"
                  variant="outline"
                  size="lg"
                >
                  Log in
                </AnimatedButton>
              </div>
            </div>
          </ScrollReveal>

          <Card3D className="p-2 bg-black/40 backdrop-blur-sm">
            <OnboardingCarousel />
          </Card3D>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-secondary/10">
        <div className="container mx-auto px-4">
          <ScrollReveal>
            <div className="text-center mb-8">
              <ShimmerText className="text-3xl font-bold mb-4">
                Trusted by Businesses Worldwide
              </ShimmerText>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Join thousands of professionals who rely on ClientComm
              </p>
            </div>
          </ScrollReveal>

          <StatsRow
            stats={[
              { value: 5000, label: 'Active Users', suffix: '+' },
              { value: 1000000, label: 'Messages Sent', suffix: '+' },
              { value: 98, label: 'Customer Satisfaction', suffix: '%' },
              { value: 24, label: 'Support', suffix: '/7' }
            ]}
          />
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <ScrollReveal>
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold mb-4">
                <GradientText from="#8F0B0B" to="#FF5757">
                  Powerful Communication Tools
                </GradientText>
              </h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Everything you need to manage client communications in one place
              </p>
            </div>
          </ScrollReveal>

          <div className="grid md:grid-cols-3 gap-8">
            <InteractiveFeatureCard
              title="AI Messaging"
              description="Let our AI handle routine client inquiries, provide information, and even schedule appointments automatically."
              icon={Brain}
              color="#8F0B0B"
              link="/features/ai-messaging"
            />

            <InteractiveFeatureCard
              title="Smart Scheduling"
              description="Effortlessly manage appointments with AI-assisted scheduling that syncs with your calendar."
              icon={Calendar}
              color="#FF5757"
              link="/features/scheduling"
            />

            <InteractiveFeatureCard
              title="Automated Follow-ups"
              description="Create custom message generators for reminders, follow-ups, and promotions that keep your clients engaged."
              icon={Bell}
              color="#8F0B0B"
              link="/features/automation"
            />

            <InteractiveFeatureCard
              title="Multi-Company Management"
              description="Organize your clients by company with separate databases, making it easy to manage multiple businesses."
              icon={Users}
              color="#FF5757"
              link="/features/companies"
            />

            <InteractiveFeatureCard
              title="Analytics"
              description="Track engagement and performance with detailed analytics and reporting tools."
              icon={BarChart3}
              color="#8F0B0B"
              link="/features/analytics"
            />

            <InteractiveFeatureCard
              title="Quick Integration"
              description="Set up in minutes with our no-code integration tools that connect with your existing systems."
              icon={Zap}
              color="#FF5757"
              link="/features/integration"
            />
          </div>
        </div>
      </section>

      {/* Connection Section */}
      <section className="py-24 bg-secondary/20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_30%,#8F0B0B_0%,transparent_20%)]" />
          <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(circle_at_70%_70%,#8F0B0B_0%,transparent_20%)]" />
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto">
            <ScrollReveal>
              <Card3D className="mb-12 bg-black/40 backdrop-blur-sm rounded-xl overflow-hidden">
                <div className="relative aspect-video">
                  <Image
                    src="https://images.unsplash.com/photo-1573164574572-cb89e39749b4?q=80&w=1200&auto=format&fit=crop"
                    alt="Client Communication"
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col justify-end p-8">
                    <h3 className="text-2xl font-semibold text-white mb-2">Seamless Client Communication</h3>
                    <p className="text-white/80 max-w-lg">Connect with your clients through multiple channels, all in one platform</p>
                  </div>
                </div>
              </Card3D>
            </ScrollReveal>

            <ScrollReveal direction="up" delay={0.3}>
              <div className="text-3xl font-bold text-center mb-6">
                With ClientComm's powerful tools, you can <GradientText>grow your business</GradientText>, <GradientText from="#FF5757" to="#8F0B0B">automate routine tasks</GradientText>, and <GradientText>build stronger client relationships</GradientText>.
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Feature Showcase Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <ScrollReveal direction="right">
              <div>
                <ShimmerText className="text-3xl font-bold mb-6">
                  Smart Scheduling for Your Business
                </ShimmerText>
                <p className="text-xl text-muted-foreground mb-6">
                  Let clients book appointments directly through AI-assisted scheduling that syncs with your calendar, eliminating the back-and-forth of finding the perfect time.
                </p>
                <AnimatedButton
                  href="/features/scheduling"
                  variant="outline"
                  icon={<ArrowRight />}
                >
                  Learn more
                </AnimatedButton>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="left">
              <Card3D className="relative aspect-square rounded-xl overflow-hidden">
                <Image
                  src="https://images.unsplash.com/photo-1506784983877-45594efa4cbe?q=80&w=1000&auto=format&fit=crop"
                  alt="Smart Scheduling"
                  fill
                  className="object-cover"
                />
              </Card3D>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Privacy Section */}
      <section className="py-24 bg-secondary/20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-full h-full bg-[radial-gradient(circle_at_70%_30%,#8F0B0B_0%,transparent_20%)]" />
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <ScrollReveal direction="right" className="order-2 md:order-1">
              <Card3D className="relative aspect-square rounded-xl overflow-hidden">
                <Image
                  src="https://images.unsplash.com/photo-1563013544-824ae1b704d3?q=80&w=1000&auto=format&fit=crop"
                  alt="Data Security"
                  fill
                  className="object-cover"
                />
              </Card3D>
            </ScrollReveal>

            <ScrollReveal direction="left" className="order-1 md:order-2">
              <div>
                <h2 className="text-3xl font-bold mb-6">
                  <GradientText from="#FF5757" to="#8F0B0B">Secure</GradientText> <span className="block">& Private</span>
                </h2>
                <p className="text-xl text-muted-foreground mb-6">
                  With enterprise-grade security, your client data and communications are protected. We implement strict data protection measures to ensure your business information remains confidential.
                </p>
                <AnimatedButton
                  href="/privacy"
                  variant="outline"
                  icon={<ArrowRight />}
                >
                  Learn more
                </AnimatedButton>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Companies Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <ScrollReveal direction="right">
              <div>
                <ShimmerText className="text-3xl font-bold mb-6">
                  Manage Multiple <span className="block">Companies</span>
                </ShimmerText>
                <p className="text-xl text-muted-foreground mb-6">
                  Organize your clients by company with separate databases, making it easy to manage multiple businesses all in one place.
                </p>
                <AnimatedButton
                  href="/features/companies"
                  variant="outline"
                  icon={<ArrowRight />}
                >
                  Learn more
                </AnimatedButton>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="left">
              <Card3D className="relative aspect-square rounded-xl overflow-hidden">
                <Image
                  src="https://images.unsplash.com/photo-1556761175-5973dc0f32e7?q=80&w=1000&auto=format&fit=crop"
                  alt="Multiple Companies Management"
                  fill
                  className="object-cover"
                />
              </Card3D>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Automation Section */}
      <section className="py-24 bg-secondary/20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute bottom-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_70%,#8F0B0B_0%,transparent_20%)]" />
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <ScrollReveal direction="right" className="order-2 md:order-1">
              <Card3D className="relative aspect-square rounded-xl overflow-hidden">
                <Image
                  src="https://images.unsplash.com/photo-1600880292203-757bb62b4baf?q=80&w=1000&auto=format&fit=crop"
                  alt="Automated Follow-ups"
                  fill
                  className="object-cover"
                />
              </Card3D>
            </ScrollReveal>

            <ScrollReveal direction="left" className="order-1 md:order-2">
              <div>
                <h2 className="text-3xl font-bold mb-6">
                  <GradientText from="#FF5757" to="#8F0B0B">Automated</GradientText> <span className="block">Follow-ups</span>
                </h2>
                <p className="text-xl text-muted-foreground mb-6">
                  Create custom message generators for reminders, follow-ups, and promotions that keep your clients engaged and coming back.
                </p>
                <AnimatedButton
                  href="/features/automation"
                  variant="outline"
                  icon={<ArrowRight />}
                >
                  Learn more
                </AnimatedButton>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Business Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <ScrollReveal direction="right">
              <div>
                <ShimmerText className="text-3xl font-bold mb-6">
                  Transform <span className="block">your business</span>
                </ShimmerText>
                <p className="text-xl text-muted-foreground mb-6">
                  ClientComm helps you reach your customers globally to deliver compelling experiences at scale. Showcase your products and services, increase sales, and build relationships all with our smart automation tools.
                </p>
                <AnimatedButton
                  href="/business"
                  variant="outline"
                  icon={<ArrowRight />}
                >
                  Learn more
                </AnimatedButton>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="left">
              <Card3D className="relative aspect-square rounded-xl overflow-hidden">
                <Image
                  src="https://images.unsplash.com/photo-1600880292089-90a7e086ee0c?q=80&w=1000&auto=format&fit=crop"
                  alt="Business Growth"
                  fill
                  className="object-cover"
                />
              </Card3D>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Download CTA */}
      <section className="py-24 bg-primary/10 relative overflow-hidden">
        <div className="absolute inset-0 opacity-30">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#8F0B0B_0%,transparent_50%)]" />
        </div>

        <div className="container mx-auto px-4 text-center relative z-10">
          <ScrollReveal className="py-12">
            <h2 className="text-5xl font-bold mb-6">
              Ready to <GradientText>streamline</GradientText> your client communications?
            </h2>
            <p className="text-xl text-muted-foreground mb-12 max-w-2xl mx-auto">
              Get started with ClientComm today and transform how you interact with your clients
            </p>
            <AnimatedButton
              href="/download"
              variant="glow"
              size="lg"
              icon={<ArrowRight />}
              className="text-lg px-8"
            >
              Get Started Now
            </AnimatedButton>
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
}
