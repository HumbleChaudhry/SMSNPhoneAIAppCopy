'use client';

import React from 'react';
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { Building2, Users, Database } from "lucide-react";
import { motion } from "framer-motion";

export default function CompaniesFeaturePage() {
  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4">
        {/* Hero Section */}
        <div className="max-w-4xl mx-auto text-center mb-16">
          <h1 className="text-5xl font-bold mb-6">Manage Multiple Companies</h1>
          <p className="text-xl text-muted-foreground mb-8">
            Organize your clients by company with separate databases, making it easy to manage multiple businesses all in one place
          </p>
          <Button size="lg" className="text-lg px-8" asChild>
            <Link href="/download">Get Started</Link>
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <div className="bg-card border border-border rounded-xl p-8">
            <Building2 className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">Company Profiles</h3>
            <p className="text-muted-foreground">
              Create separate profiles for each company you manage with custom settings and branding.
            </p>
          </div>

          <div className="bg-card border border-border rounded-xl p-8">
            <Users className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">Client Organization</h3>
            <p className="text-muted-foreground">
              Organize clients by company for better segmentation and targeted communications.
            </p>
          </div>

          <div className="bg-card border border-border rounded-xl p-8">
            <Database className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">Separate Databases</h3>
            <p className="text-muted-foreground">
              Keep client data separate between companies for better organization and privacy.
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
                  src="https://images.unsplash.com/photo-1556761175-5973dc0f32e7?q=80&w=800&auto=format&fit=crop"
                  alt="Company Profiles"
                  fill
                  className="object-cover"
                />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Create Company Profiles</h3>
                <p className="text-muted-foreground">
                  Set up separate profiles for each business you manage, with custom settings, branding, and messaging templates.
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-6 items-center">
              <div className="md:w-1/3 flex-shrink-0 rounded-xl aspect-square overflow-hidden relative md:order-last">
                <Image
                  src="https://images.unsplash.com/photo-1600880292089-90a7e086ee0c?q=80&w=800&auto=format&fit=crop"
                  alt="Client Assignment"
                  fill
                  className="object-cover"
                />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Assign Clients to Companies</h3>
                <p className="text-muted-foreground">
                  Organize your client database by assigning each client to their respective company for better segmentation.
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-6 items-center">
              <div className="md:w-1/3 flex-shrink-0 rounded-xl aspect-square overflow-hidden relative">
                <Image
                  src="https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=800&auto=format&fit=crop"
                  alt="Switch Between Companies"
                  fill
                  className="object-cover"
                />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Switch Between Companies</h3>
                <p className="text-muted-foreground">
                  Easily toggle between different company profiles to manage communications for each business separately.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Benefits Section */}
        <div className="max-w-4xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-center mb-8">Benefits</h2>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="text-xl font-semibold mb-4">Better Organization</h3>
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-primary">✓</span>
                  <span>Keep client data organized by company</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">✓</span>
                  <span>Avoid mixing communications between different businesses</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">✓</span>
                  <span>Maintain separate contact lists for each company</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">✓</span>
                  <span>Track performance metrics separately for each business</span>
                </li>
              </ul>
            </div>

            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="text-xl font-semibold mb-4">Streamlined Management</h3>
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-primary">✓</span>
                  <span>Manage multiple businesses from a single platform</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">✓</span>
                  <span>Create company-specific message templates</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">✓</span>
                  <span>Set different automation rules for each company</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">✓</span>
                  <span>Customize branding for each business</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="bg-secondary/20 rounded-xl p-8 text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">Ready to organize your client communications?</h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Get started with ClientComm today and manage multiple companies with ease.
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
