'use client';

import React from 'react';
import { motion } from 'framer-motion';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4 pb-16">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-8">Terms of Service</h1>
          
          <div className="prose prose-lg max-w-none">
            <p className="lead">Last updated: April 23, 2025</p>
            
            <p>Please read these Terms of Service ("Terms") carefully before using the ClientComm platform and services.</p>
            
            <h2>Acceptance of Terms</h2>
            
            <p>By accessing or using our services, you agree to be bound by these Terms. If you do not agree to these Terms, you may not access or use our services.</p>
            
            <h2>Description of Services</h2>
            
            <p>ClientComm provides a client communication platform that includes AI-powered messaging, automated follow-ups, smart scheduling, and multi-company management features. Our services allow businesses to communicate with their clients through various channels, including SMS messaging through our integration with Twilio.</p>
            
            <h2>Account Registration</h2>
            
            <p>To use our services, you must create an account. You agree to provide accurate, current, and complete information during the registration process and to update such information to keep it accurate, current, and complete.</p>
            
            <h2>Your Responsibilities</h2>
            
            <p>You are responsible for:</p>
            <ul>
              <li>Maintaining the confidentiality of your account credentials</li>
              <li>All activities that occur under your account</li>
              <li>Ensuring that your use of our services complies with all applicable laws and regulations</li>
              <li>Obtaining proper consent from your clients before sending them messages through our platform</li>
              <li>The content of messages sent through our platform</li>
            </ul>
            
            <h2>SMS Messaging and Twilio Integration</h2>
            
            <p>Our service uses Twilio to send and receive SMS messages. By using our SMS features, you agree to:</p>
            <ul>
              <li>Comply with all applicable laws and regulations regarding SMS messaging, including but not limited to the Telephone Consumer Protection Act (TCPA) and the CAN-SPAM Act</li>
              <li>Obtain proper consent from recipients before sending them SMS messages</li>
              <li>Honor opt-out requests promptly</li>
              <li>Not send spam, unsolicited messages, or messages containing prohibited content</li>
              <li>Comply with Twilio's Acceptable Use Policy, available at <a href="https://www.twilio.com/legal/aup" target="_blank" rel="noopener noreferrer">https://www.twilio.com/legal/aup</a></li>
            </ul>
            
            <h2>Prohibited Uses</h2>
            
            <p>You may not use our services to:</p>
            <ul>
              <li>Violate any applicable law or regulation</li>
              <li>Infringe the intellectual property rights of others</li>
              <li>Send unsolicited messages (spam)</li>
              <li>Harass, abuse, or harm another person</li>
              <li>Distribute malware or other harmful code</li>
              <li>Interfere with or disrupt our services</li>
              <li>Engage in any activity that could damage, disable, or impair our servers or networks</li>
            </ul>
            
            <h2>Payment Terms</h2>
            
            <p>We offer various subscription plans for our services. By selecting a paid plan, you agree to pay the subscription fees as described at the time of purchase. We may change our fees at any time, but will provide notice of any fee changes before they take effect.</p>
            
            <h2>Intellectual Property</h2>
            
            <p>Our platform and its original content, features, and functionality are owned by ClientComm and are protected by international copyright, trademark, patent, trade secret, and other intellectual property laws.</p>
            
            <h2>Termination</h2>
            
            <p>We may terminate or suspend your account and access to our services immediately, without prior notice or liability, for any reason, including if you breach these Terms.</p>
            
            <h2>Limitation of Liability</h2>
            
            <p>In no event shall ClientComm, its directors, employees, partners, agents, suppliers, or affiliates be liable for any indirect, incidental, special, consequential, or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from your access to or use of or inability to access or use the services.</p>
            
            <h2>Disclaimer</h2>
            
            <p>Our services are provided "as is" and "as available" without warranties of any kind, either express or implied, including, but not limited to, implied warranties of merchantability, fitness for a particular purpose, or non-infringement.</p>
            
            <h2>Changes to Terms</h2>
            
            <p>We reserve the right to modify these Terms at any time. If we make material changes, we will notify you by email or through a notice on our website prior to the change becoming effective.</p>
            
            <h2>Governing Law</h2>
            
            <p>These Terms shall be governed by and construed in accordance with the laws of the State of California, without regard to its conflict of law provisions.</p>
            
            <h2>Contact Us</h2>
            
            <p>If you have any questions about these Terms, please contact us at:</p>
            <p>Email: info@clientcomm.app</p>
            <p>Address: 40 Hopewell Way NE #10, Calgary, AB T3J 5H7</p>
          </div>
        </div>
      </div>
    </div>
  );
}
