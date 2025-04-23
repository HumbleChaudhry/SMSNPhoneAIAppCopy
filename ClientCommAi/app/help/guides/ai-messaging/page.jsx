'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react';
import { Button } from "@/components/ui/button";

export default function AIMessagingGuidePage() {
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
            <span>AI Messaging</span>
          </div>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl font-bold mb-6">AI-Powered Messaging Guide</h1>
            <div className="text-muted-foreground mb-8 flex items-center">
              <span>Last updated: April 24, 2025</span>
              <span className="mx-2">•</span>
              <span>10 min read</span>
            </div>
            
            <div className="prose prose-lg max-w-none">
              <p className="lead">
                ClientComm's AI-powered messaging system can handle routine client inquiries, provide information, and even schedule appointments automatically. This guide will help you set up and optimize your AI assistant for maximum efficiency.
              </p>
              
              <h2>How AI Messaging Works</h2>
              <p>
                ClientComm's AI assistant uses advanced natural language processing to understand client messages and respond appropriately. The system:
              </p>
              <ul>
                <li>Analyzes incoming messages to understand client intent</li>
                <li>Draws from your business information to provide accurate responses</li>
                <li>Handles routine inquiries automatically</li>
                <li>Escalates complex questions to you when necessary</li>
                <li>Learns from your corrections and feedback over time</li>
              </ul>
              
              <div className="my-8 rounded-xl overflow-hidden border border-border">
                <div className="relative aspect-video">
                  <Image 
                    src="https://images.unsplash.com/photo-1677442135136-760c813a6f14?q=80&w=1200&auto=format&fit=crop" 
                    alt="AI Messaging Flow" 
                    fill 
                    className="object-cover" 
                  />
                </div>
                <div className="p-4 bg-card">
                  <p className="text-sm text-muted-foreground mb-0">
                    How the AI messaging system processes client inquiries
                  </p>
                </div>
              </div>
              
              <h2>Setting Up Your AI Assistant</h2>
              <p>
                To get the most out of AI messaging, you'll need to properly train and configure your assistant:
              </p>
              
              <h3>Step 1: Enable AI Messaging</h3>
              <ol>
                <li>Go to Settings > AI Assistant</li>
                <li>Toggle "Enable AI Assistant" to ON</li>
                <li>Choose your AI response mode:
                  <ul>
                    <li><strong>Fully Automated:</strong> AI responds without your review</li>
                    <li><strong>Review Mode:</strong> AI suggests responses for your approval</li>
                    <li><strong>Learning Mode:</strong> AI drafts responses but doesn't send them (good for initial training)</li>
                  </ul>
                </li>
              </ol>
              
              <h3>Step 2: Train Your AI</h3>
              <p>
                The AI needs information about your business to provide accurate responses:
              </p>
              <ol>
                <li>Go to Settings > AI Assistant > Training</li>
                <li>Complete the Business Profile section with details about your services, hours, pricing, etc.</li>
                <li>Add FAQs that your clients commonly ask</li>
                <li>Upload any documents (brochures, service menus, etc.) that contain relevant information</li>
                <li>Review and approve the AI's knowledge summary</li>
              </ol>
              
              <div className="bg-muted rounded-xl p-6 my-8">
                <h3 className="text-xl font-semibold mb-2">Pro Tip</h3>
                <p className="mb-0">
                  The more comprehensive information you provide during training, the more accurate your AI's responses will be. Be especially thorough with pricing, service details, and business policies.
                </p>
              </div>
              
              <h3>Step 3: Configure Response Rules</h3>
              <p>
                Set guidelines for when the AI should handle messages vs. when to escalate to you:
              </p>
              <ol>
                <li>Go to Settings > AI Assistant > Response Rules</li>
                <li>Set up rules based on:
                  <ul>
                    <li><strong>Message Content:</strong> Keywords or topics the AI should or shouldn't handle</li>
                    <li><strong>Client Status:</strong> Whether to use AI for new vs. existing clients</li>
                    <li><strong>Time of Day:</strong> When the AI should be active</li>
                    <li><strong>Confidence Level:</strong> The minimum confidence threshold for AI responses</li>
                  </ul>
                </li>
                <li>Configure escalation settings (when and how to notify you)</li>
                <li>Set up your away message for when you're unavailable</li>
              </ol>
              
              <h3>Step 4: Customize AI Personality</h3>
              <p>
                Adjust how your AI assistant communicates to match your brand voice:
              </p>
              <ol>
                <li>Go to Settings > AI Assistant > Personality</li>
                <li>Adjust tone settings (formal vs. casual, enthusiastic vs. reserved, etc.)</li>
                <li>Set message length preference (concise vs. detailed)</li>
                <li>Configure greeting and sign-off styles</li>
                <li>Add any specific phrases to use or avoid</li>
              </ol>
              
              <h2>Testing Your AI Assistant</h2>
              <p>
                Before letting your AI interact with real clients, it's important to test it thoroughly:
              </p>
              <ol>
                <li>Go to Settings > AI Assistant > Test Mode</li>
                <li>Send test messages that mimic common client inquiries</li>
                <li>Review the AI's responses for accuracy and tone</li>
                <li>Make corrections and provide feedback to improve future responses</li>
                <li>Test edge cases and complex scenarios</li>
              </ol>
              
              <div className="not-prose bg-primary/10 border border-primary/20 rounded-xl p-6 my-8 flex gap-4">
                <AlertCircle className="h-6 w-6 text-primary flex-shrink-0 mt-1" />
                <div>
                  <h3 className="text-xl font-semibold mb-2 text-foreground">Important</h3>
                  <p className="mb-0 text-foreground">
                    Always test your AI assistant with a variety of questions before deploying it with real clients. Pay special attention to how it handles pricing inquiries, appointment scheduling, and service details.
                  </p>
                </div>
              </div>
              
              <h2>Managing AI Conversations</h2>
              <p>
                Once your AI assistant is active, you'll want to monitor and manage its conversations:
              </p>
              
              <h3>Monitoring AI Activity</h3>
              <ul>
                <li>Go to Messages > AI Handled to see all conversations managed by the AI</li>
                <li>Review conversation transcripts to ensure quality</li>
                <li>Check the AI confidence score for each response</li>
                <li>Monitor escalation frequency and reasons</li>
              </ul>
              
              <h3>Providing Feedback</h3>
              <p>
                Help your AI improve by providing feedback:
              </p>
              <ol>
                <li>For any AI response, click the thumbs up/down icon</li>
                <li>For incorrect responses, click "Edit" to provide the correct answer</li>
                <li>Add explanations for why certain responses are better than others</li>
                <li>Regularly review the "Learning Opportunities" section to address common AI mistakes</li>
              </ol>
              
              <h3>Taking Over Conversations</h3>
              <p>
                Sometimes you'll need to step in:
              </p>
              <ol>
                <li>When the AI escalates a conversation, you'll receive a notification</li>
                <li>To manually take over any AI conversation, click "Take Over" in the conversation view</li>
                <li>The client will be notified that they're now speaking with a human (if you've enabled this setting)</li>
                <li>You can return the conversation to AI handling by clicking "Hand Back to AI"</li>
              </ol>
              
              <h2>AI Scheduling Features</h2>
              <p>
                One of the most powerful features of ClientComm's AI is its ability to schedule appointments:
              </p>
              
              <h3>Setting Up AI Scheduling</h3>
              <ol>
                <li>Ensure your calendar is connected (Settings > Integrations > Calendar)</li>
                <li>Go to Settings > AI Assistant > Scheduling</li>
                <li>Configure which appointment types the AI can book</li>
                <li>Set buffer times and availability rules</li>
                <li>Create confirmation and reminder message templates</li>
              </ol>
              
              <h3>How AI Scheduling Works</h3>
              <p>
                When a client asks about booking an appointment:
              </p>
              <ol>
                <li>The AI recognizes the scheduling intent</li>
                <li>It checks your calendar for available slots</li>
                <li>It suggests available times to the client</li>
                <li>Once the client confirms a time, the AI books the appointment</li>
                <li>The AI sends a confirmation message with appointment details</li>
                <li>The appointment is added to your calendar</li>
              </ol>
              
              <div className="my-8 rounded-xl overflow-hidden border border-border">
                <div className="relative aspect-video">
                  <Image 
                    src="https://images.unsplash.com/photo-1506784983877-45594efa4cbe?q=80&w=1200&auto=format&fit=crop" 
                    alt="AI Scheduling Example" 
                    fill 
                    className="object-cover" 
                  />
                </div>
                <div className="p-4 bg-card">
                  <p className="text-sm text-muted-foreground mb-0">
                    Example of the AI assistant scheduling an appointment with a client
                  </p>
                </div>
              </div>
              
              <h2>Advanced AI Features</h2>
              <p>
                Beyond basic messaging and scheduling, ClientComm's AI offers several advanced capabilities:
              </p>
              
              <h3>Multi-language Support</h3>
              <p>
                The AI can detect and respond in multiple languages:
              </p>
              <ol>
                <li>Go to Settings > AI Assistant > Languages</li>
                <li>Select which languages your AI should support</li>
                <li>Provide translations for key business terms and phrases</li>
                <li>The AI will automatically detect the client's language and respond accordingly</li>
              </ol>
              
              <h3>Sentiment Analysis</h3>
              <p>
                The AI can detect client sentiment and adjust its responses:
              </p>
              <ol>
                <li>Enable sentiment analysis in Settings > AI Assistant > Advanced</li>
                <li>Configure response adjustments based on detected sentiment</li>
                <li>Set up alerts for strongly negative sentiment</li>
                <li>View sentiment trends in Analytics > Client Sentiment</li>
              </ol>
              
              <h3>Custom AI Actions</h3>
              <p>
                You can create custom actions for your AI to perform:
              </p>
              <ol>
                <li>Go to Settings > AI Assistant > Custom Actions</li>
                <li>Create triggers based on specific client requests or keywords</li>
                <li>Configure the action (e.g., sending a specific document, adding the client to a group, etc.)</li>
                <li>Test the action in the sandbox environment</li>
              </ol>
              
              <h2>Analyzing AI Performance</h2>
              <p>
                Track how well your AI assistant is performing:
              </p>
              <ul>
                <li>Go to Analytics > AI Performance to view key metrics</li>
                <li>Monitor resolution rate (percentage of inquiries handled without human intervention)</li>
                <li>Track average response time and client satisfaction</li>
                <li>Identify common topics and questions</li>
                <li>Review escalation reasons to identify improvement opportunities</li>
              </ul>
              
              <div className="bg-secondary/20 rounded-xl p-6 my-8">
                <h3 className="text-xl font-semibold mb-2">AI Optimization Service</h3>
                <p className="mb-4">
                  Need help optimizing your AI assistant? Our team of experts can review your setup, provide recommendations, and help train your AI for maximum effectiveness.
                </p>
                <Button asChild>
                  <Link href="/services/ai-optimization">Learn More</Link>
                </Button>
              </div>
            </div>
          </motion.div>
          
          {/* Navigation */}
          <div className="flex justify-between items-center mt-12 pt-8 border-t">
            <Button variant="outline" asChild>
              <Link href="/help/getting-started/navigation" className="flex items-center">
                <ChevronLeft className="mr-2 h-4 w-4" />
                Dashboard Navigation
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/help/guides/automation" className="flex items-center">
                Automation Guide
                <ChevronRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
