'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { ChevronRight, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { useState } from 'react';

// FAQ Item component with toggle functionality
const FAQItem = ({ question, answer }) => {
  const [isOpen, setIsOpen] = useState(false);
  
  return (
    <div className="border-b border-border py-4">
      <button 
        className="flex justify-between items-center w-full text-left font-semibold text-lg py-2"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span>{question}</span>
        {isOpen ? <ChevronUp className="h-5 w-5 flex-shrink-0" /> : <ChevronDown className="h-5 w-5 flex-shrink-0" />}
      </button>
      <div className={`mt-2 text-muted-foreground ${isOpen ? 'block' : 'hidden'}`}>
        {answer}
      </div>
    </div>
  );
};

export default function BillingFAQsPage() {
  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4 pb-16">
        <div className="max-w-3xl mx-auto">
          {/* Breadcrumb */}
          <div className="flex items-center text-sm text-muted-foreground mb-8">
            <Link href="/help" className="hover:text-primary">Help Center</Link>
            <ChevronRight className="h-4 w-4 mx-2" />
            <Link href="/help/faqs" className="hover:text-primary">FAQs</Link>
            <ChevronRight className="h-4 w-4 mx-2" />
            <span>Billing & Subscription</span>
          </div>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl font-bold mb-6">Billing & Subscription FAQs</h1>
            <p className="text-xl text-muted-foreground mb-12">
              Find answers to common questions about billing, subscriptions, and pricing for ClientComm.
            </p>
            
            <div className="space-y-2 mb-12">
              <FAQItem 
                question="What pricing plans does ClientComm offer?"
                answer={
                  <div className="space-y-2">
                    <p>ClientComm offers three main pricing tiers:</p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li><strong>Basic Plan ($29/month):</strong> For individuals or small businesses with up to 500 contacts and 1,000 messages per month.</li>
                      <li><strong>Professional Plan ($79/month):</strong> For growing businesses with up to 2,500 contacts, 5,000 messages per month, and multi-company support (up to 5 companies).</li>
                      <li><strong>Enterprise Plan (Custom pricing):</strong> For larger organizations with unlimited contacts, custom message volumes, and advanced features.</li>
                    </ul>
                    <p>All plans include core features like AI messaging, automated follow-ups, and scheduling. Higher-tier plans include additional features and higher usage limits.</p>
                    <p>Visit our <Link href="/pricing" className="text-primary hover:underline">pricing page</Link> for detailed information.</p>
                  </div>
                }
              />
              
              <FAQItem 
                question="How does message billing work?"
                answer={
                  <div className="space-y-2">
                    <p>Messages are counted as follows:</p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>Each SMS segment (up to 160 characters) counts as one message</li>
                      <li>Longer SMS messages are split into multiple segments</li>
                      <li>Both incoming and outgoing messages count toward your monthly limit</li>
                      <li>Media messages (MMS) count as 3 message segments</li>
                      <li>AI-generated responses count toward your message limit</li>
                    </ul>
                    <p>If you exceed your monthly message limit, additional messages are billed at $0.015 per message. You can monitor your usage in Settings > Billing > Usage.</p>
                  </div>
                }
              />
              
              <FAQItem 
                question="How am I billed for ClientComm?"
                answer={
                  <div className="space-y-2">
                    <p>ClientComm offers both monthly and annual billing options:</p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li><strong>Monthly billing:</strong> Your credit card is charged at the beginning of each billing cycle.</li>
                      <li><strong>Annual billing:</strong> Pay for a full year upfront and receive a 20% discount compared to monthly billing.</li>
                    </ul>
                    <p>All plans come with a 14-day free trial. You won't be charged until your trial period ends, and you can cancel anytime during the trial.</p>
                    <p>Any overage charges for exceeding your message limits will be billed at the end of your billing cycle.</p>
                  </div>
                }
              />
              
              <FAQItem 
                question="What payment methods do you accept?"
                answer={
                  <div className="space-y-2">
                    <p>ClientComm accepts the following payment methods:</p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>All major credit cards (Visa, Mastercard, American Express, Discover)</li>
                      <li>PayPal</li>
                      <li>ACH bank transfers (US only)</li>
                      <li>Wire transfers (for annual Enterprise plans only)</li>
                    </ul>
                    <p>All payments are processed securely through our payment processor, Stripe.</p>
                  </div>
                }
              />
              
              <FAQItem 
                question="How do I upgrade or downgrade my plan?"
                answer={
                  <div className="space-y-2">
                    <p>You can change your subscription plan at any time:</p>
                    <ol className="list-decimal pl-5 space-y-1">
                      <li>Go to Settings > Billing > Subscription</li>
                      <li>Click "Change Plan"</li>
                      <li>Select your new plan</li>
                      <li>Review the changes and confirm</li>
                    </ol>
                    <p><strong>When upgrading:</strong> You'll be charged the prorated difference for the remainder of your current billing cycle.</p>
                    <p><strong>When downgrading:</strong> The change will take effect at the end of your current billing cycle. You'll continue to have access to your current plan's features until then.</p>
                  </div>
                }
              />
              
              <FAQItem 
                question="Can I add more messages to my plan?"
                answer={
                  <div className="space-y-2">
                    <p>Yes, you can purchase additional message packs without upgrading your entire plan:</p>
                    <ol className="list-decimal pl-5 space-y-1">
                      <li>Go to Settings > Billing > Usage</li>
                      <li>Click "Add Message Pack"</li>
                      <li>Select the size of the message pack you want to purchase</li>
                      <li>Complete the payment</li>
                    </ol>
                    <p>Message packs are available in the following sizes:</p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>1,000 messages for $12</li>
                      <li>5,000 messages for $50</li>
                      <li>10,000 messages for $90</li>
                    </ul>
                    <p>Message packs never expire and will be used once you exceed your monthly limit.</p>
                  </div>
                }
              />
              
              <FAQItem 
                question="How do I update my billing information?"
                answer={
                  <div className="space-y-2">
                    <p>To update your payment method or billing details:</p>
                    <ol className="list-decimal pl-5 space-y-1">
                      <li>Go to Settings > Billing > Payment Methods</li>
                      <li>To add a new payment method, click "Add Payment Method"</li>
                      <li>To update an existing method, click "Edit" next to the payment method</li>
                      <li>To update your billing address or company information, go to the "Billing Details" tab</li>
                    </ol>
                    <p>Changes to your billing information take effect immediately.</p>
                  </div>
                }
              />
              
              <FAQItem 
                question="How do I get an invoice or receipt?"
                answer={
                  <div className="space-y-2">
                    <p>All invoices and receipts are automatically generated and can be accessed in your account:</p>
                    <ol className="list-decimal pl-5 space-y-1">
                      <li>Go to Settings > Billing > Invoices</li>
                      <li>You'll see a list of all past invoices</li>
                      <li>Click "Download" to get a PDF copy of any invoice</li>
                      <li>Click "Send by Email" to have the invoice sent to your email address</li>
                    </ol>
                    <p>If you need a specific format or additional information on your invoices (like PO numbers), contact our billing support team at billing@clientcomm.ai.</p>
                  </div>
                }
              />
              
              <FAQItem 
                question="What happens if I cancel my subscription?"
                answer={
                  <div className="space-y-2">
                    <p>When you cancel your subscription:</p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>You'll continue to have access to your account until the end of your current billing period</li>
                      <li>You won't be charged again after cancellation</li>
                      <li>Your account will be downgraded to a limited free version at the end of your billing period</li>
                      <li>In the free version, you can still access your data but can't send new messages or use premium features</li>
                      <li>Your data is retained for 90 days after cancellation, after which it may be deleted</li>
                    </ul>
                    <p>To cancel your subscription, go to Settings > Billing > Subscription and click "Cancel Subscription."</p>
                  </div>
                }
              />
              
              <FAQItem 
                question="Do you offer refunds?"
                answer={
                  <div className="space-y-2">
                    <p>Our refund policy is as follows:</p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>If you cancel during your 14-day free trial, you won't be charged at all</li>
                      <li>For monthly subscriptions, we don't offer prorated refunds for partial months</li>
                      <li>For annual subscriptions, we may offer a prorated refund for the unused portion at our discretion</li>
                      <li>If you experience a service outage or technical issue that significantly impacts your ability to use ClientComm, contact our support team to discuss potential credits</li>
                    </ul>
                    <p>For refund requests or billing disputes, please contact our billing team at billing@clientcomm.ai.</p>
                  </div>
                }
              />
              
              <FAQItem 
                question="Do you offer discounts for nonprofits or educational institutions?"
                answer={
                  <div className="space-y-2">
                    <p>Yes, we offer special pricing for qualifying organizations:</p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li><strong>Nonprofit organizations:</strong> 30% discount on any plan with valid 501(c)(3) documentation</li>
                      <li><strong>Educational institutions:</strong> 25% discount for K-12 schools, colleges, and universities</li>
                      <li><strong>Startups:</strong> Special startup pricing for companies less than 2 years old with less than $1M in funding</li>
                    </ul>
                    <p>To apply for special pricing, contact our sales team at sales@clientcomm.ai with documentation verifying your organization's status.</p>
                  </div>
                }
              />
              
              <FAQItem 
                question="What are the costs for additional phone numbers?"
                answer={
                  <div className="space-y-2">
                    <p>Each ClientComm plan includes one phone number. Additional phone numbers are priced as follows:</p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>Local numbers: $5/month per number</li>
                      <li>Toll-free numbers: $10/month per number</li>
                      <li>Vanity numbers: $15/month per number (plus one-time setup fee)</li>
                    </ul>
                    <p>To add a phone number, go to Settings > Phone Numbers > Add Number.</p>
                    <p>If you need to port an existing number to ClientComm, there's a one-time porting fee of $20 per number.</p>
                  </div>
                }
              />
            </div>
            
            <div className="bg-secondary/20 rounded-xl p-8 text-center">
              <h2 className="text-2xl font-bold mb-4">Still have questions?</h2>
              <p className="text-lg text-muted-foreground mb-6">
                Our billing support team is here to help with any questions about your subscription, invoices, or payment issues.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-4">
                <Button size="lg" asChild>
                  <Link href="mailto:billing@clientcomm.ai">Email Billing Support</Link>
                </Button>
                <Button variant="outline" size="lg" asChild>
                  <Link href="/help/support/contact">Contact Support</Link>
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
