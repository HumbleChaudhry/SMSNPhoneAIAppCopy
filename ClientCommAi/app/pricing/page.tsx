'use client';

import React from 'react';
import { Check, HelpCircle, ArrowRight } from 'lucide-react';
import { ParticlesBackground } from '@/components/particles-background';
import { ScrollReveal } from '@/components/scroll-reveal';
import { GradientText, ShimmerText } from '@/components/gradient-text';
import { AnimatedButton } from '@/components/animated-button';
import { Card3D } from '@/components/card-3d';
import { CursorSpotlight } from '@/components/cursor-spotlight';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// Feature item with optional tooltip
interface FeatureItemProps {
  feature: string;
  tooltip?: string;
  textColor?: string;
}

const FeatureItem = ({ feature, tooltip, textColor = "inherit" }: FeatureItemProps) => {
  if (tooltip) {
    return (
      <TooltipProvider>
        <div className="flex items-start gap-2">
          <Check className="h-5 w-5 text-[#8F0B0B] flex-shrink-0 mt-0.5" />
          <div className="flex items-center gap-1">
            <span style={{ color: textColor }}>{feature}</span>
            <Tooltip>
              <TooltipTrigger asChild>
                <HelpCircle className="h-4 w-4 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs">{tooltip}</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </TooltipProvider>
    );
  }

  return (
    <div className="flex items-start gap-2">
      <Check className="h-5 w-5 text-[#8F0B0B] flex-shrink-0 mt-0.5" />
      <span style={{ color: textColor }}>{feature}</span>
    </div>
  );
};

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-background pt-32 relative">
      {/* Background Effects */}
      <ParticlesBackground />
      <CursorSpotlight />

      <div className="container mx-auto px-4 pb-16 relative z-10">
        <ScrollReveal className="max-w-4xl mx-auto text-center mb-16">
          <h1 className="text-6xl font-bold mb-6">
            <GradientText>Simple, Transparent</GradientText> Pricing
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Choose the plan that's right for your business. All plans include access to our core features.
          </p>
        </ScrollReveal>

        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {/* Free Plan */}
          <ScrollReveal delay={0.1}>
            <Card3D className="bg-black/40 backdrop-blur-sm rounded-xl p-8 border border-border flex flex-col h-full"
                    faceClassName=" flex flex-col h-full">
              <div>
                <h2 className="text-3xl font-bold text-[#8F0B0B] mb-2">Free</h2>
                <div className="flex items-end gap-1 mb-4">
                  <span className="text-4xl font-bold">$0</span>
                  <span className="text-muted-foreground mb-1">/month</span>
                </div>
                <p className="text-muted-foreground">
                  Perfect for individuals just getting started with client communications.
                </p>
              </div>

              <div className="flex-grow">
                <h3 className="font-semibold text-lg mb-4">Included Features</h3>
                <div className="space-y-3">
                  <FeatureItem feature="Basic messaging" tooltip="Send and receive text messages with clients" />
                  <FeatureItem feature="Limited AI responses" tooltip="Up to 50 AI-generated responses per month" />
                  <FeatureItem feature="Standard support" tooltip="Email support with 48-hour response time" />
                  <FeatureItem feature="1 phone number" />
                  <FeatureItem feature="Up to 100 contacts" />
                  <FeatureItem feature="500 messages per month" />
                  <FeatureItem feature="Basic scheduling" />
                </div>
              </div>

              <div className="mt-auto pt-8">
                <AnimatedButton
                  href="/signup"
                  variant="outline"
                  size="lg"
                  icon={<ArrowRight />}
                  className="w-full text-[#8F0B0B] border-[#8F0B0B]"
                >
                  Get Started
                </AnimatedButton>
              </div>
            </Card3D>
          </ScrollReveal>

          {/* Pro Plan */}
          <ScrollReveal delay={0.2} className="relative z-10">
            <Card3D className="bg-white rounded-xl p-8 border border-[#8F0B0B] flex flex-col h-full relative">
              <div className="absolute -top-4 right-8 bg-[#8F0B0B] text-white px-4 py-1 rounded-full text-sm font-medium">
                MOST POPULAR
              </div>

              <div>
                <h2 className="text-3xl font-bold text-[#8F0B0B] mb-2">Pro</h2>
                <div className="flex items-end gap-1 mb-4">
                  <span className="text-4xl font-bold text-[#8F0B0B]">$5</span>
                  <span className="text-muted-foreground mb-2 text-black">/month</span>
                </div>
                <p className="text-muted-foreground text-black">
                  Unlock all features with our Pro plan!
                </p>
              </div>

              <div className="my-8">
                <h3 className="font-semibold text-lg mb-4 text-[#8F0B0B]">Pro Plan Benefits</h3>
                <div className="space-y-3" >
                  <FeatureItem feature="Unlimited messaging" tooltip="No limits on the number of messages you can send" textColor="#8F0B0B" />
                  <FeatureItem feature="Advanced AI capabilities" tooltip="Full access to our AI assistant with custom training" textColor="#8F0B0B" />
                  <FeatureItem feature="Priority support" tooltip="Email and chat support with 4-hour response time" textColor="#8F0B0B" />
                  <FeatureItem feature="Custom company knowledge base" tooltip="Train the AI with your specific business information" textColor="#8F0B0B" />
                  <FeatureItem feature="Additional team members" tooltip="Add up to 5 team members to your account" textColor="#8F0B0B" />
                  <FeatureItem feature="Unlimited contacts" textColor="#8F0B0B" />
                  <FeatureItem feature="Multi-company management" tooltip="Manage up to 3 different company profiles" textColor="#8F0B0B" />
                  <FeatureItem feature="Advanced automation" tooltip="Create complex automated sequences and workflows" textColor="#8F0B0B" />
                  <FeatureItem feature="Custom branding" textColor="#8F0B0B" />
                  <FeatureItem feature="API access" textColor="#8F0B0B" />
                </div>
              </div>

              <div className="mt-auto pt-4">
                <AnimatedButton
                  href="/signup"
                  variant="glow"
                  size="lg"
                  icon={<ArrowRight />}
                  className="w-full bg-[#8F0B0B] hover:bg-[#7a0909] text-white"
                >
                  Upgrade to Pro
                </AnimatedButton>
              </div>
            </Card3D>
          </ScrollReveal>
        </div>

        {/* Enterprise */}
        <ScrollReveal delay={0.3} className="max-w-5xl mx-auto mt-12">
          <Card3D className="bg-secondary/20 rounded-xl p-8">
            <div className="flex flex-col md:flex-row justify-between items-center gap-8">
              <div>
                <h2 className="text-2xl font-bold mb-2">Need a custom solution?</h2>
                <p className="text-muted-foreground max-w-xl">
                  Contact our sales team to discuss custom pricing, dedicated support, and tailored features for your enterprise.
                </p>
              </div>
              <AnimatedButton
                href="/contact"
                variant="glow"
                size="lg"
                className="whitespace-nowrap bg-[#8F0B0B] hover:bg-[#7a0909] text-white"
              >
                Contact Sales
              </AnimatedButton>
            </div>
          </Card3D>
        </ScrollReveal>

        {/* FAQ Section */}
        <div className="max-w-3xl mx-auto mt-24">
          <ScrollReveal>
            <h2 className="text-3xl font-bold text-center mb-12">
              <ShimmerText>Frequently Asked Questions</ShimmerText>
            </h2>
          </ScrollReveal>

          <div className="space-y-6">
            <ScrollReveal delay={0.1}>
              <Card3D className="bg-card border border-border rounded-lg p-6">
                <h3 className="text-xl font-semibold mb-2">Can I switch between plans?</h3>
                <p className="text-muted-foreground">
                  Yes, you can upgrade or downgrade your plan at any time. When upgrading, you'll get immediate access to all Pro features. When downgrading, you'll retain Pro features until the end of your current billing period.
                </p>
              </Card3D>
            </ScrollReveal>

            <ScrollReveal delay={0.2}>
              <Card3D className="bg-card border border-border rounded-lg p-6">
                <h3 className="text-xl font-semibold mb-2">What happens if I exceed my message limit on the Free plan?</h3>
                <p className="text-muted-foreground">
                  If you exceed your monthly message limit on the Free plan, you'll need to upgrade to the Pro plan to continue sending messages, or wait until your limit resets at the beginning of the next month.
                </p>
              </Card3D>
            </ScrollReveal>

            <ScrollReveal delay={0.3}>
              <Card3D className="bg-card border border-border rounded-lg p-6">
                <h3 className="text-xl font-semibold mb-2">Do you offer a free trial of the Pro plan?</h3>
                <p className="text-muted-foreground">
                  Yes, we offer a 14-day free trial of the Pro plan. You can try all Pro features without any commitment, and you won't be charged until the trial period ends.
                </p>
              </Card3D>
            </ScrollReveal>

            <ScrollReveal delay={0.4}>
              <Card3D className="bg-card border border-border rounded-lg p-6">
                <h3 className="text-xl font-semibold mb-2">How does billing work?</h3>
                <p className="text-muted-foreground">
                  The Pro plan is billed monthly. You can cancel at any time, and you'll retain access to Pro features until the end of your current billing period. We accept all major credit cards and PayPal.
                </p>
              </Card3D>
            </ScrollReveal>

            <ScrollReveal delay={0.5}>
              <Card3D className="bg-card border border-border rounded-lg p-6">
                <h3 className="text-xl font-semibold mb-2">Do you offer discounts for nonprofits or educational institutions?</h3>
                <p className="text-muted-foreground">
                  Yes, we offer special pricing for qualifying nonprofits, educational institutions, and startups. Contact our sales team to learn more about our discount programs.
                </p>
              </Card3D>
            </ScrollReveal>
          </div>
        </div>

        {/* CTA Section */}
        <div className="bg-secondary/20 rounded-xl p-12 text-center mt-24 mb-16 relative overflow-hidden">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#8F0B0B_0%,transparent_70%)]" />
          </div>

          <ScrollReveal className="relative z-10">
            <h2 className="text-4xl font-bold mb-6">
              Ready to <GradientText>transform</GradientText> your client communications?
            </h2>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Get started with ClientComm today and experience the power of AI-assisted client communication.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <AnimatedButton
                href="/signup"
                variant="glow"
                size="lg"
                icon={<ArrowRight />}
                className="text-lg px-8 bg-[#8F0B0B] hover:bg-[#7a0909] text-white"
              >
                Get Started for Free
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
