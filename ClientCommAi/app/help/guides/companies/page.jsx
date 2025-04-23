'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { Button } from "@/components/ui/button";

export default function CompaniesGuidePage() {
  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4 pb-16">
        <div className="max-w-3xl mx-auto">
          {/* Breadcrumb */}
          <div className="flex items-center text-sm text-muted-foreground mb-8">
            <Link href="/help" className="hover:text-primary">Help Center</Link>
            <ChevronRight className="h-4 w-4 mx-2" />
            <Link href="/help/guides" className="hover:text-primary">User Guides</Link>
            <ChevronRight className="h-4 w-4 mx-2" />
            <span>Companies</span>
          </div>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl font-bold mb-6">Multi-Company Management Guide</h1>
            <div className="text-muted-foreground mb-8 flex items-center">
              <span>Last updated: April 24, 2025</span>
              <span className="mx-2">•</span>
              <span>8 min read</span>
            </div>
            
            <div className="prose prose-lg max-w-none">
              <p className="lead">
                ClientComm's multi-company management feature allows you to organize your clients by company with separate databases, making it easy to manage multiple businesses all in one place. This guide will help you set up and efficiently manage multiple company profiles.
              </p>
              
              <h2>Understanding Multi-Company Management</h2>
              <p>
                The multi-company feature is designed for users who:
              </p>
              <ul>
                <li>Manage communications for multiple businesses</li>
                <li>Work with clients from different companies that need separate branding</li>
                <li>Need to keep client data separate between different business entities</li>
                <li>Want to track metrics and performance separately for each business</li>
              </ul>
              
              <div className="not-prose bg-muted rounded-xl p-6 my-8 flex gap-4">
                <Info className="h-6 w-6 text-primary flex-shrink-0 mt-1" />
                <div>
                  <h3 className="text-xl font-semibold mb-2">Note</h3>
                  <p className="mb-0">
                    Multi-company management is available on Professional and Enterprise plans. If you're on the Basic plan, you'll need to upgrade to access this feature.
                  </p>
                </div>
              </div>
              
              <h2>Creating Company Profiles</h2>
              <p>
                Let's start by setting up your company profiles:
              </p>
              
              <h3>Creating Your First Company</h3>
              <ol>
                <li>Go to Settings > Companies</li>
                <li>Click "Create New Company"</li>
                <li>Enter the company details:
                  <ul>
                    <li><strong>Company Name:</strong> The business name</li>
                    <li><strong>Description:</strong> Brief description of the business</li>
                    <li><strong>Industry:</strong> Select the appropriate industry</li>
                    <li><strong>Logo:</strong> Upload the company logo (recommended size: 512x512 pixels)</li>
                    <li><strong>Primary Color:</strong> Select the brand's primary color</li>
                  </ul>
                </li>
                <li>Enter contact information (address, phone, email, website)</li>
                <li>Set business hours and time zone</li>
                <li>Click "Create Company" to save</li>
              </ol>
              
              <div className="my-8 rounded-xl overflow-hidden border border-border">
                <div className="relative aspect-video">
                  <Image 
                    src="https://images.unsplash.com/photo-1556761175-5973dc0f32e7?q=80&w=1200&auto=format&fit=crop" 
                    alt="Company Profile Setup" 
                    fill 
                    className="object-cover" 
                  />
                </div>
                <div className="p-4 bg-card">
                  <p className="text-sm text-muted-foreground mb-0">
                    Setting up a company profile in ClientComm
                  </p>
                </div>
              </div>
              
              <h3>Adding Additional Companies</h3>
              <p>
                To add more companies to your account:
              </p>
              <ol>
                <li>Go to Settings > Companies</li>
                <li>Click "Add Company"</li>
                <li>Follow the same steps as above to enter company details</li>
                <li>Repeat for each company you need to manage</li>
              </ol>
              
              <p>
                You can create up to 5 companies on the Professional plan and unlimited companies on the Enterprise plan.
              </p>
              
              <h2>Company-Specific Settings</h2>
              <p>
                Each company can have its own unique settings:
              </p>
              
              <h3>Communication Settings</h3>
              <ol>
                <li>Select a company from the company dropdown in the top navigation</li>
                <li>Go to Settings > Communication</li>
                <li>Configure company-specific settings:
                  <ul>
                    <li><strong>Phone Numbers:</strong> Assign different phone numbers to each company</li>
                    <li><strong>Message Templates:</strong> Create branded templates for this company</li>
                    <li><strong>Automated Responses:</strong> Set up company-specific auto-replies</li>
                    <li><strong>Signature:</strong> Create a unique message signature</li>
                  </ul>
                </li>
              </ol>
              
              <h3>AI Assistant Configuration</h3>
              <p>
                Each company can have its own AI assistant:
              </p>
              <ol>
                <li>Select the company from the dropdown</li>
                <li>Go to Settings > AI Assistant</li>
                <li>Train the AI with company-specific information</li>
                <li>Configure response rules and personality settings</li>
                <li>The AI will use this training when responding to clients of this company</li>
              </ol>
              
              <h3>Branding Elements</h3>
              <p>
                Customize the client-facing elements for each company:
              </p>
              <ol>
                <li>Select the company from the dropdown</li>
                <li>Go to Settings > Branding</li>
                <li>Configure:
                  <ul>
                    <li><strong>Colors:</strong> Primary and secondary brand colors</li>
                    <li><strong>Logo:</strong> For client-facing materials</li>
                    <li><strong>Email Templates:</strong> Branded email designs</li>
                    <li><strong>Booking Page:</strong> Customized scheduling pages</li>
                  </ul>
                </li>
              </ol>
              
              <h2>Managing Clients Across Companies</h2>
              <p>
                Organize your clients by assigning them to specific companies:
              </p>
              
              <h3>Assigning Clients to Companies</h3>
              <ol>
                <li>Go to Contacts</li>
                <li>Select a client (or create a new one)</li>
                <li>In the client profile, click "Edit"</li>
                <li>In the "Company" dropdown, select the appropriate company</li>
                <li>Save the changes</li>
              </ol>
              
              <p>
                You can also assign multiple clients to a company at once:
              </p>
              <ol>
                <li>Go to Contacts</li>
                <li>Select multiple clients using the checkboxes</li>
                <li>Click "Bulk Actions" > "Assign to Company"</li>
                <li>Select the company from the dropdown</li>
                <li>Click "Assign"</li>
              </ol>
              
              <div className="my-8 rounded-xl overflow-hidden border border-border">
                <div className="relative aspect-video">
                  <Image 
                    src="https://images.unsplash.com/photo-1600880292089-90a7e086ee0c?q=80&w=1200&auto=format&fit=crop" 
                    alt="Client Assignment" 
                    fill 
                    className="object-cover" 
                  />
                </div>
                <div className="p-4 bg-card">
                  <p className="text-sm text-muted-foreground mb-0">
                    Assigning clients to companies in ClientComm
                  </p>
                </div>
              </div>
              
              <h3>Importing Clients with Company Assignment</h3>
              <p>
                When importing clients, you can assign them to companies:
              </p>
              <ol>
                <li>Go to Contacts > Import</li>
                <li>Download the CSV template</li>
                <li>Add a "Company" column to the template</li>
                <li>Enter the company name for each client</li>
                <li>Upload the completed CSV</li>
                <li>Map the "Company" column during import</li>
                <li>Complete the import</li>
              </ol>
              
              <h2>Switching Between Companies</h2>
              <p>
                You can easily toggle between different company profiles:
              </p>
              
              <h3>Using the Company Selector</h3>
              <ol>
                <li>Click on the company dropdown in the top navigation bar</li>
                <li>Select the company you want to switch to</li>
                <li>The interface will update to show data for the selected company</li>
              </ol>
              
              <h3>Company-Specific Views</h3>
              <p>
                When you switch companies, these elements will change:
              </p>
              <ul>
                <li>Contacts list (showing only clients assigned to this company)</li>
                <li>Messages (conversations with clients of this company)</li>
                <li>Calendar (appointments for this company)</li>
                <li>Automations (sequences specific to this company)</li>
                <li>Analytics (performance metrics for this company only)</li>
                <li>Settings (company-specific configurations)</li>
              </ul>
              
              <div className="my-8 rounded-xl overflow-hidden border border-border">
                <div className="relative aspect-video">
                  <Image 
                    src="https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=1200&auto=format&fit=crop" 
                    alt="Company Switching" 
                    fill 
                    className="object-cover" 
                  />
                </div>
                <div className="p-4 bg-card">
                  <p className="text-sm text-muted-foreground mb-0">
                    Switching between companies in ClientComm
                  </p>
                </div>
              </div>
              
              <h2>Team Management Across Companies</h2>
              <p>
                You can assign team members to specific companies:
              </p>
              
              <h3>Setting Team Member Access</h3>
              <ol>
                <li>Go to Settings > Team</li>
                <li>Select a team member (or add a new one)</li>
                <li>Under "Company Access," select which companies this person can access</li>
                <li>Set role and permissions for each company (can be different per company)</li>
                <li>Save the changes</li>
              </ol>
              
              <p>
                This allows you to have different team structures for each company, with some team members having access to all companies and others limited to specific ones.
              </p>
              
              <h2>Company Analytics and Reporting</h2>
              <p>
                Track performance metrics separately for each company:
              </p>
              
              <h3>Viewing Company-Specific Analytics</h3>
              <ol>
                <li>Select the company from the dropdown</li>
                <li>Go to Analytics</li>
                <li>View metrics specific to this company:
                  <ul>
                    <li>Message volume and response rates</li>
                    <li>Client engagement statistics</li>
                    <li>Appointment booking metrics</li>
                    <li>AI assistant performance</li>
                    <li>Automation effectiveness</li>
                  </ul>
                </li>
              </ol>
              
              <h3>Comparative Reporting</h3>
              <p>
                Compare performance across companies:
              </p>
              <ol>
                <li>Go to Analytics > Multi-Company Report</li>
                <li>Select the companies to compare</li>
                <li>Choose the metrics to include</li>
                <li>Set the date range</li>
                <li>Generate the report</li>
              </ol>
              
              <p>
                This allows you to identify which companies are performing best and where improvements are needed.
              </p>
              
              <h2>Best Practices for Multi-Company Management</h2>
              
              <h3>Organization Tips</h3>
              <ul>
                <li>Use consistent naming conventions across companies</li>
                <li>Assign clear, descriptive names to distinguish companies</li>
                <li>Regularly audit client assignments to ensure accuracy</li>
                <li>Use tags to further organize clients within companies</li>
                <li>Create company-specific templates for common communications</li>
              </ul>
              
              <h3>Workflow Efficiency</h3>
              <ul>
                <li>Set up company-specific automations to streamline processes</li>
                <li>Use the "All Companies" view for tasks that span multiple companies</li>
                <li>Schedule dedicated time for each company rather than constantly switching</li>
                <li>Create dashboard shortcuts for frequently accessed companies</li>
                <li>Use the mobile app for quick company switching on the go</li>
              </ul>
              
              <div className="bg-secondary/20 rounded-xl p-6 my-8">
                <h3 className="text-xl font-semibold mb-2">Need More Help?</h3>
                <p className="mb-4">
                  If you're managing a large number of companies or need advanced multi-company features, our Enterprise plan offers additional capabilities and dedicated support.
                </p>
                <Button asChild>
                  <Link href="/pricing">Explore Enterprise Plan</Link>
                </Button>
              </div>
            </div>
          </motion.div>
          
          {/* Navigation */}
          <div className="flex justify-between items-center mt-12 pt-8 border-t">
            <Button variant="outline" asChild>
              <Link href="/help/guides/scheduling" className="flex items-center">
                <ChevronLeft className="mr-2 h-4 w-4" />
                Scheduling Guide
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/help/faqs/billing" className="flex items-center">
                Billing FAQs
                <ChevronRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
