'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';

export default function SitemapPage() {
  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4 pb-16">
        <motion.div 
          className="max-w-4xl mx-auto"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-4xl font-bold mb-8">Sitemap</h1>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-12">
            <div>
              <h2 className="text-2xl font-semibold mb-4 border-b pb-2">Main Pages</h2>
              <ul className="space-y-2">
                <li>
                  <Link href="/" className="text-primary hover:underline">Home</Link>
                </li>
                <li>
                  <Link href="/download" className="text-primary hover:underline">Download</Link>
                </li>
                <li>
                  <Link href="/login" className="text-primary hover:underline">Login</Link>
                </li>
                <li>
                  <Link href="/signup" className="text-primary hover:underline">Sign Up</Link>
                </li>
                <li>
                  <Link href="/demo" className="text-primary hover:underline">Book a Demo</Link>
                </li>
                <li>
                  <Link href="/help" className="text-primary hover:underline">Help Center</Link>
                </li>
              </ul>
            </div>
            
            <div>
              <h2 className="text-2xl font-semibold mb-4 border-b pb-2">Features</h2>
              <ul className="space-y-2">
                <li>
                  <Link href="/features/ai-messaging" className="text-primary hover:underline">AI Messaging</Link>
                </li>
                <li>
                  <Link href="/features/automation" className="text-primary hover:underline">Automated Follow-ups</Link>
                </li>
                <li>
                  <Link href="/features/scheduling" className="text-primary hover:underline">Smart Scheduling</Link>
                </li>
                <li>
                  <Link href="/features/companies" className="text-primary hover:underline">Multi-Company Management</Link>
                </li>
              </ul>
            </div>
            
            <div>
              <h2 className="text-2xl font-semibold mb-4 border-b pb-2">Legal</h2>
              <ul className="space-y-2">
                <li>
                  <Link href="/terms" className="text-primary hover:underline">Terms of Service</Link>
                </li>
                <li>
                  <Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
                </li>
              </ul>
            </div>
            
            <div>
              <h2 className="text-2xl font-semibold mb-4 border-b pb-2">Help & Support</h2>
              <ul className="space-y-2">
                <li>
                  <Link href="/help/getting-started" className="text-primary hover:underline">Getting Started</Link>
                </li>
                <li>
                  <Link href="/help/guides" className="text-primary hover:underline">User Guides</Link>
                </li>
                <li>
                  <Link href="/help/faqs" className="text-primary hover:underline">FAQs</Link>
                </li>
                <li>
                  <Link href="/help/support" className="text-primary hover:underline">Contact Support</Link>
                </li>
              </ul>
            </div>
            
            <div>
              <h2 className="text-2xl font-semibold mb-4 border-b pb-2">Account</h2>
              <ul className="space-y-2">
                <li>
                  <Link href="/account/profile" className="text-primary hover:underline">Profile</Link>
                </li>
                <li>
                  <Link href="/account/settings" className="text-primary hover:underline">Settings</Link>
                </li>
                <li>
                  <Link href="/account/billing" className="text-primary hover:underline">Billing</Link>
                </li>
                <li>
                  <Link href="/account/companies" className="text-primary hover:underline">My Companies</Link>
                </li>
              </ul>
            </div>
            
            <div>
              <h2 className="text-2xl font-semibold mb-4 border-b pb-2">Resources</h2>
              <ul className="space-y-2">
                <li>
                  <Link href="/blog" className="text-primary hover:underline">Blog</Link>
                </li>
                <li>
                  <Link href="/resources/case-studies" className="text-primary hover:underline">Case Studies</Link>
                </li>
                <li>
                  <Link href="/resources/webinars" className="text-primary hover:underline">Webinars</Link>
                </li>
                <li>
                  <Link href="/resources/api-docs" className="text-primary hover:underline">API Documentation</Link>
                </li>
              </ul>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
