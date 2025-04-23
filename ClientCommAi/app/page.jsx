'use client';

import React from 'react';
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import { MessageSquareText, Calendar, BarChart3, Zap } from "lucide-react"
import { AnimatedFeatures } from "@/components/animated-features"
import { OnboardingCarousel } from "@/components/onboarding-carousel"
import Image from "next/image"
import { motion } from "framer-motion"

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="py-32">
        <div className="container mx-auto px-4">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-5xl font-bold mb-6">
              Welcome to ClientComm
            </h1>
            <p className="text-xl text-muted-foreground mb-12 max-w-2xl mx-auto">
              Seamlessly manage client communications and grow your business with smart automation
            </p>
            <motion.div
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button size="lg" className="text-lg px-8" asChild>
                  <Link href="/download">Download</Link>
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button variant="ghost" size="lg" className="text-lg px-8" asChild>
                  <Link href="/login">Log in</Link>
                </Button>
              </motion.div>
            </motion.div>
          </motion.div>

          <OnboardingCarousel />
        </div>
      </section>

      {/* Message Features Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            <h2 className="text-3xl font-bold mb-4">Powerful Communication Tools</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">Everything you need to manage client communications in one place</p>
          </motion.div>
          <motion.div
            className="overflow-hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
          >
            <div className="flex flex-nowrap gap-8 py-8 animate-scroll">
              <motion.div
                className="flex-none w-72 h-80 bg-card border border-border rounded-xl overflow-hidden relative"
                whileHover={{ y: -10, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
              >
                <Image
                  src="https://images.unsplash.com/photo-1611746869696-d09bce200020?q=80&w=800&auto=format&fit=crop"
                  alt="AI Messaging"
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-6">
                  <h3 className="text-xl font-semibold text-white mb-2">AI Messaging</h3>
                  <p className="text-white/80">Let AI handle routine client inquiries</p>
                </div>
              </motion.div>
              <motion.div
                className="flex-none w-72 h-80 bg-card border border-border rounded-xl overflow-hidden relative"
                whileHover={{ y: -10, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
              >
                <Image
                  src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=800&auto=format&fit=crop"
                  alt="Smart Scheduling"
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-6">
                  <h3 className="text-xl font-semibold text-white mb-2">Smart Scheduling</h3>
                  <p className="text-white/80">Effortlessly manage appointments</p>
                </div>
              </motion.div>
              <motion.div
                className="flex-none w-72 h-80 bg-card border border-border rounded-xl overflow-hidden relative"
                whileHover={{ y: -10, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
              >
                <Image
                  src="https://images.unsplash.com/photo-1600880292203-757bb62b4baf?q=80&w=800&auto=format&fit=crop"
                  alt="Automated Follow-ups"
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-6">
                  <h3 className="text-xl font-semibold text-white mb-2">Automated Follow-ups</h3>
                  <p className="text-white/80">Keep clients engaged with smart reminders</p>
                </div>
              </motion.div>
              <motion.div
                className="flex-none w-72 h-80 bg-card border border-border rounded-xl overflow-hidden relative"
                whileHover={{ y: -10, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
              >
                <Image
                  src="https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=800&auto=format&fit=crop"
                  alt="Multi-Company Management"
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-6">
                  <h3 className="text-xl font-semibold text-white mb-2">Multi-Company Management</h3>
                  <p className="text-white/80">Organize clients by company</p>
                </div>
              </motion.div>
              <motion.div
                className="flex-none w-72 h-80 bg-card border border-border rounded-xl overflow-hidden relative"
                whileHover={{ y: -10, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
              >
                <Image
                  src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=800&auto=format&fit=crop"
                  alt="Analytics"
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-6">
                  <h3 className="text-xl font-semibold text-white mb-2">Analytics</h3>
                  <p className="text-white/80">Track engagement and performance</p>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Connection Section */}
      <section className="py-24 bg-secondary/20">
        <div className="container mx-auto px-4">
          <motion.div
            className="max-w-4xl mx-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <motion.div
              className="relative aspect-video rounded-xl overflow-hidden mb-12"
              initial={{ y: 20 }}
              animate={{ y: 0 }}
              transition={{ delay: 0.5 }}
              whileHover={{ scale: 1.02 }}
            >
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
            </motion.div>
            <motion.h2
              className="text-3xl font-bold text-center mb-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
            >
              With ClientComm's powerful tools, you can grow your business, automate routine tasks, and build stronger client relationships.
            </motion.h2>
          </motion.div>
        </div>
      </section>

      {/* Video Calls Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <motion.div
            className="grid md:grid-cols-2 gap-16 items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
            >
              <h2 className="text-3xl font-bold mb-6">
                Smart Scheduling for Your Business
              </h2>
              <p className="text-xl text-muted-foreground mb-6">
                Let clients book appointments directly through AI-assisted scheduling that syncs with your calendar, eliminating the back-and-forth of finding the perfect time.
              </p>
              <motion.div whileHover={{ x: 5 }} whileTap={{ x: -2 }}>
                <Button variant="link" className="text-primary p-0" asChild>
                  <Link href="/features/scheduling">Learn more</Link>
                </Button>
              </motion.div>
            </motion.div>
            <motion.div
              className="relative aspect-square rounded-xl overflow-hidden"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.7 }}
              whileHover={{ scale: 1.03 }}
            >
              <Image
                src="https://images.unsplash.com/photo-1506784983877-45594efa4cbe?q=80&w=1000&auto=format&fit=crop"
                alt="Smart Scheduling"
                fill
                className="object-cover"
              />
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Privacy Section */}
      <section className="py-24 bg-secondary/20">
        <div className="container mx-auto px-4">
          <motion.div
            className="grid md:grid-cols-2 gap-16 items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <motion.div
              className="order-2 md:order-1 relative aspect-square rounded-xl overflow-hidden"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
              whileHover={{ scale: 1.03 }}
            >
              <Image
                src="https://images.unsplash.com/photo-1563013544-824ae1b704d3?q=80&w=1000&auto=format&fit=crop"
                alt="Data Security"
                fill
                className="object-cover"
              />
            </motion.div>
            <motion.div
              className="order-1 md:order-2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.7 }}
            >
              <h2 className="text-3xl font-bold mb-6">
                Secure <span className="block">& Private</span>
              </h2>
              <p className="text-xl text-muted-foreground mb-6">
                With enterprise-grade security, your client data and communications are protected. We implement strict data protection measures to ensure your business information remains confidential.
              </p>
              <motion.div whileHover={{ x: 5 }} whileTap={{ x: -2 }}>
                <Button variant="link" className="text-primary p-0" asChild>
                  <Link href="/privacy">Learn more</Link>
                </Button>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Groups Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <motion.div
            className="grid md:grid-cols-2 gap-16 items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
            >
              <h2 className="text-3xl font-bold mb-6">
                Manage Multiple <span className="block">Companies</span>
              </h2>
              <p className="text-xl text-muted-foreground mb-6">
                Organize your clients by company with separate databases, making it easy to manage multiple businesses all in one place.
              </p>
              <motion.div whileHover={{ x: 5 }} whileTap={{ x: -2 }}>
                <Button variant="link" className="text-primary p-0" asChild>
                  <Link href="/features/companies">Learn more</Link>
                </Button>
              </motion.div>
            </motion.div>
            <motion.div
              className="relative aspect-square rounded-xl overflow-hidden"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.7 }}
              whileHover={{ scale: 1.03 }}
            >
              <Image
                src="https://images.unsplash.com/photo-1556761175-5973dc0f32e7?q=80&w=1000&auto=format&fit=crop"
                alt="Multiple Companies Management"
                fill
                className="object-cover"
              />
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Expression Section */}
      <section className="py-24 bg-secondary/20">
        <div className="container mx-auto px-4">
          <motion.div
            className="grid md:grid-cols-2 gap-16 items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <motion.div
              className="order-2 md:order-1 relative aspect-square rounded-xl overflow-hidden"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
              whileHover={{ scale: 1.03 }}
            >
              <Image
                src="https://images.unsplash.com/photo-1600880292203-757bb62b4baf?q=80&w=1000&auto=format&fit=crop"
                alt="Automated Follow-ups"
                fill
                className="object-cover"
              />
            </motion.div>
            <motion.div
              className="order-1 md:order-2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.7 }}
            >
              <h2 className="text-3xl font-bold mb-6">
                Automated <span className="block">Follow-ups</span>
              </h2>
              <p className="text-xl text-muted-foreground mb-6">
                Create custom message generators for reminders, follow-ups, and promotions that keep your clients engaged and coming back.
              </p>
              <motion.div whileHover={{ x: 5 }} whileTap={{ x: -2 }}>
                <Button variant="link" className="text-primary p-0" asChild>
                  <Link href="/features/automation">Learn more</Link>
                </Button>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Business Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <motion.div
            className="grid md:grid-cols-2 gap-16 items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
            >
              <h2 className="text-3xl font-bold mb-6">
                Transform <span className="block">your business</span>
              </h2>
              <p className="text-xl text-muted-foreground mb-6">
                ClientComm helps you reach your customers globally to deliver compelling experiences at scale. Showcase your products and services, increase sales, and build relationships all with our smart automation tools.
              </p>
              <motion.div whileHover={{ x: 5 }} whileTap={{ x: -2 }}>
                <Button variant="link" className="text-primary p-0" asChild>
                  <Link href="/business">Learn more</Link>
                </Button>
              </motion.div>
            </motion.div>
            <motion.div
              className="relative aspect-square rounded-xl overflow-hidden"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.7 }}
              whileHover={{ scale: 1.03 }}
            >
              <Image
                src="https://images.unsplash.com/photo-1600880292089-90a7e086ee0c?q=80&w=1000&auto=format&fit=crop"
                alt="Business Growth"
                fill
                className="object-cover"
              />
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Download CTA */}
      <section className="py-16 bg-primary/10">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="py-12"
          >
            <motion.h2
              className="text-4xl font-bold mb-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              Ready to streamline your client communications?
            </motion.h2>
            <motion.p
              className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
            >
              Get started with ClientComm today and transform how you interact with your clients
            </motion.p>
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9 }}
            >
              <Button size="lg" className="text-lg px-8" asChild>
                <Link href="/download">Get Started Now</Link>
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
