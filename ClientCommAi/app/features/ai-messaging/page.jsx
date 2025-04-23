'use client';

import React from 'react';
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { Brain, MessageSquare, Calendar } from "lucide-react";
import { motion } from "framer-motion";

export default function AIMessagingFeaturePage() {
  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4">
        {/* Hero Section */}
        <motion.div 
          className="max-w-4xl mx-auto text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-5xl font-bold mb-6">AI-Powered Messaging</h1>
          <p className="text-xl text-muted-foreground mb-8">
            Let our AI handle client inquiries, provide information, and even schedule appointments automatically
          </p>
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button size="lg" className="text-lg px-8" asChild>
              <Link href="/download">Get Started</Link>
            </Button>
          </motion.div>
        </motion.div>

        {/* Features Grid */}
        <motion.div 
          className="grid md:grid-cols-3 gap-8 mb-16"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, staggerChildren: 0.2 }}
        >
          <motion.div 
            className="bg-card border border-border rounded-xl p-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            whileHover={{ y: -5, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
          >
            <Brain className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">Smart Responses</h3>
            <p className="text-muted-foreground">
              AI automatically responds to common client questions with accurate, personalized information.
            </p>
          </motion.div>
          
          <motion.div 
            className="bg-card border border-border rounded-xl p-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            whileHover={{ y: -5, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
          >
            <MessageSquare className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">24/7 Availability</h3>
            <p className="text-muted-foreground">
              Your business is always available to respond to clients, even when you're not at your desk.
            </p>
          </motion.div>
          
          <motion.div 
            className="bg-card border border-border rounded-xl p-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            whileHover={{ y: -5, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
          >
            <Calendar className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">Automated Scheduling</h3>
            <p className="text-muted-foreground">
              AI can schedule appointments based on your availability without your intervention.
            </p>
          </motion.div>
        </motion.div>

        {/* How It Works */}
        <motion.div 
          className="max-w-4xl mx-auto mb-16"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.0 }}
        >
          <h2 className="text-3xl font-bold text-center mb-8">How It Works</h2>
          
          <motion.div className="space-y-8">
            <motion.div 
              className="flex flex-col md:flex-row gap-6 items-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              whileHover={{ y: -5 }}
            >
              <div className="md:w-1/3 flex-shrink-0 rounded-xl aspect-square overflow-hidden relative">
                <Image 
                  src="https://images.unsplash.com/photo-1677442135136-760c813a6f14?q=80&w=800&auto=format&fit=crop" 
                  alt="AI Training" 
                  fill 
                  className="object-cover" 
                />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Train Your AI</h3>
                <p className="text-muted-foreground">
                  Provide information about your business, services, and common client questions. The more information you provide, the smarter your AI becomes.
                </p>
              </div>
            </motion.div>
            
            <motion.div 
              className="flex flex-col md:flex-row gap-6 items-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              whileHover={{ y: -5 }}
            >
              <div className="md:w-1/3 flex-shrink-0 rounded-xl aspect-square overflow-hidden relative md:order-last">
                <Image 
                  src="https://images.unsplash.com/photo-1682687982107-14943b4e2f1d?q=80&w=800&auto=format&fit=crop" 
                  alt="AI Automation" 
                  fill 
                  className="object-cover" 
                />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Set Up Automations</h3>
                <p className="text-muted-foreground">
                  Configure which types of messages the AI should handle automatically and which should be escalated to you. Connect your calendar for scheduling capabilities.
                </p>
              </div>
            </motion.div>
            
            <motion.div 
              className="flex flex-col md:flex-row gap-6 items-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              whileHover={{ y: -5 }}
            >
              <div className="md:w-1/3 flex-shrink-0 rounded-xl aspect-square overflow-hidden relative">
                <Image 
                  src="https://images.unsplash.com/photo-1679083216051-aa510a1a2c0e?q=80&w=800&auto=format&fit=crop" 
                  alt="AI Monitoring" 
                  fill 
                  className="object-cover" 
                />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Monitor and Improve</h3>
                <p className="text-muted-foreground">
                  Review AI interactions with clients and provide feedback to improve responses. The AI learns from each interaction to get better over time.
                </p>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Example Section */}
        <motion.div 
          className="max-w-4xl mx-auto mb-16"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
        >
          <h2 className="text-3xl font-bold text-center mb-8">See It In Action</h2>
          
          <motion.div 
            className="bg-card border border-border rounded-xl p-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            whileHover={{ boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
          >
            <div className="space-y-4">
              <motion.div 
                className="flex gap-4"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
              >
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
              </motion.div>
              
              <motion.div 
                className="flex gap-4 justify-end"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 }}
              >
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
              </motion.div>
              
              <motion.div 
                className="flex gap-4"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.8 }}
              >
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
              </motion.div>
              
              <motion.div 
                className="flex gap-4 justify-end"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 1.0 }}
              >
                <div className="bg-primary/10 rounded-xl p-4 max-w-[80%]">
                  <p>Great! I've scheduled your consultation for Wednesday at 3pm. You'll receive a confirmation email shortly with all the details. Is there anything specific you'd like to discuss during the consultation so we can be prepared?</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-primary/20 flex-shrink-0 flex items-center justify-center">
                  <Brain className="h-6 w-6 text-primary" />
                </div>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>

        {/* CTA Section */}
        <motion.div 
          className="bg-secondary/20 rounded-xl p-8 text-center mb-16"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.4 }}
          whileHover={{ scale: 1.02 }}
        >
          <h2 className="text-3xl font-bold mb-4">Ready to automate your client communications?</h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Get started with ClientComm today and let our AI handle routine client inquiries while you focus on growing your business.
          </p>
          <motion.div 
            className="flex flex-col sm:flex-row justify-center gap-4"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button size="lg" className="text-lg px-8" asChild>
                <Link href="/download">Download Now</Link>
              </Button>
            </motion.div>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button variant="outline" size="lg" className="text-lg px-8" asChild>
                <Link href="/demo">Book a Demo</Link>
              </Button>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
