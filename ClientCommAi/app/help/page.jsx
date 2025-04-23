'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Search, MessageSquare, Book, FileQuestion, LifeBuoy, Mail } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function HelpCenterPage() {
  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4 pb-16">
        <motion.div
          className="max-w-4xl mx-auto text-center mb-12"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-4xl font-bold mb-4">Help Center</h1>
          <p className="text-xl text-muted-foreground mb-8">
            Find answers to your questions and learn how to get the most out of ClientComm
          </p>

          <div className="relative max-w-2xl mx-auto">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search for help articles..."
              className="pl-10 py-6 text-lg"
            />
            <Button className="absolute right-1 top-1/2 transform -translate-y-1/2">
              Search
            </Button>
          </div>
        </motion.div>

        <motion.div
          className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, staggerChildren: 0.1 }}
        >
          <motion.div
            className="bg-card border border-border rounded-xl p-6 hover:shadow-md transition-shadow"
            whileHover={{ y: -5 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <div className="flex items-start gap-4">
              <div className="bg-primary/10 p-3 rounded-lg">
                <MessageSquare className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Getting Started</h3>
                <p className="text-muted-foreground mb-4">Learn the basics of ClientComm and set up your account</p>
                <ul className="space-y-2">
                  <li>
                    <Link href="/help/getting-started/account-setup" className="text-primary hover:underline">
                      Account Setup
                    </Link>
                  </li>
                  <li>
                    <Link href="/help/getting-started/first-steps" className="text-primary hover:underline">
                      First Steps
                    </Link>
                  </li>
                  <li>
                    <Link href="/help/getting-started/navigation" className="text-primary hover:underline">
                      Navigating the Dashboard
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </motion.div>

          <motion.div
            className="bg-card border border-border rounded-xl p-6 hover:shadow-md transition-shadow"
            whileHover={{ y: -5 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <div className="flex items-start gap-4">
              <div className="bg-primary/10 p-3 rounded-lg">
                <Book className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">User Guides</h3>
                <p className="text-muted-foreground mb-4">Detailed guides for all ClientComm features</p>
                <ul className="space-y-2">
                  <li>
                    <Link href="/help/guides/ai-messaging" className="text-primary hover:underline">
                      AI Messaging
                    </Link>
                  </li>
                  <li>
                    <Link href="/help/guides/automation" className="text-primary hover:underline">
                      Automation
                    </Link>
                  </li>
                  <li>
                    <Link href="/help/guides/scheduling" className="text-primary hover:underline">
                      Scheduling
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </motion.div>

          <motion.div
            className="bg-card border border-border rounded-xl p-6 hover:shadow-md transition-shadow"
            whileHover={{ y: -5 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
          >
            <div className="flex items-start gap-4">
              <div className="bg-primary/10 p-3 rounded-lg">
                <FileQuestion className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">FAQs</h3>
                <p className="text-muted-foreground mb-4">Answers to commonly asked questions</p>
                <ul className="space-y-2">
                  <li>
                    <Link href="/help/faqs/billing" className="text-primary hover:underline">
                      Billing & Subscription
                    </Link>
                  </li>
                  <li>
                    <Link href="/help/faqs/security" className="text-primary hover:underline">
                      Security & Privacy
                    </Link>
                  </li>
                  <li>
                    <Link href="/help/faqs/troubleshooting" className="text-primary hover:underline">
                      Troubleshooting
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </motion.div>

          <motion.div
            className="bg-card border border-border rounded-xl p-6 hover:shadow-md transition-shadow"
            whileHover={{ y: -5 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
          >
            <div className="flex items-start gap-4">
              <div className="bg-primary/10 p-3 rounded-lg">
                <LifeBuoy className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Support</h3>
                <p className="text-muted-foreground mb-4">Get help from our support team</p>
                <ul className="space-y-2">
                  <li>
                    <Link href="/help/support/contact" className="text-primary hover:underline">
                      Contact Support
                    </Link>
                  </li>
                  <li>
                    <Link href="/help/support/live-chat" className="text-primary hover:underline">
                      Live Chat
                    </Link>
                  </li>
                  <li>
                    <Link href="/help/support/ticket" className="text-primary hover:underline">
                      Submit a Ticket
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </motion.div>

          <motion.div
            className="bg-card border border-border rounded-xl p-6 hover:shadow-md transition-shadow md:col-span-2 lg:col-span-2"
            whileHover={{ y: -5 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
          >
            <div className="flex items-start gap-4">
              <div className="bg-primary/10 p-3 rounded-lg">
                <Mail className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Can't find what you're looking for?</h3>
                <p className="text-muted-foreground mb-4">
                  Our support team is here to help. Contact us and we'll get back to you as soon as possible.
                </p>
                <div className="flex flex-col sm:flex-row gap-4">
                  <Button className="flex-1">
                    <Mail className="mr-2 h-4 w-4" /> Email Support
                  </Button>
                  <Button variant="outline" className="flex-1">
                    <MessageSquare className="mr-2 h-4 w-4" /> Live Chat
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>

        <motion.div
          className="max-w-4xl mx-auto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
        >
          <h2 className="text-2xl font-bold mb-6">Popular Articles</h2>

          <div className="space-y-4">
            <div className="bg-card border border-border rounded-xl p-4 hover:bg-secondary/10 transition-colors">
              <Link href="/help/articles/getting-started" className="block">
                <h3 className="font-semibold mb-1">Getting Started with ClientComm</h3>
                <p className="text-muted-foreground">Learn how to set up your account and start communicating with clients</p>
              </Link>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 hover:bg-secondary/10 transition-colors">
              <Link href="/help/articles/ai-messaging" className="block">
                <h3 className="font-semibold mb-1">How to Use AI Messaging</h3>
                <p className="text-muted-foreground">A complete guide to setting up and using AI-powered messaging</p>
              </Link>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 hover:bg-secondary/10 transition-colors">
              <Link href="/help/articles/automation" className="block">
                <h3 className="font-semibold mb-1">Creating Automated Follow-ups</h3>
                <p className="text-muted-foreground">Learn how to create effective automated follow-up sequences</p>
              </Link>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 hover:bg-secondary/10 transition-colors">
              <Link href="/help/articles/scheduling" className="block">
                <h3 className="font-semibold mb-1">Smart Scheduling Guide</h3>
                <p className="text-muted-foreground">How to connect your calendar and set up AI-assisted scheduling</p>
              </Link>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 hover:bg-secondary/10 transition-colors">
              <Link href="/help/articles/companies" className="block">
                <h3 className="font-semibold mb-1">Managing Multiple Companies</h3>
                <p className="text-muted-foreground">Tips for effectively managing multiple companies in ClientComm</p>
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
