'use client';

import React from 'react';
import { motion } from 'framer-motion';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4 pb-16">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-8">Privacy Policy</h1>
          
          <div className="prose prose-lg max-w-none">
            <p className="lead">Last updated: April 23, 2025</p>
            
            <p>At ClientComm, we take your privacy seriously. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our client communication platform.</p>
            
            <h2>Information We Collect</h2>
            
            <p>We collect information that you provide directly to us when you:</p>
            <ul>
              <li>Create an account</li>
              <li>Use our services</li>
              <li>Contact our customer support</li>
              <li>Participate in surveys or promotions</li>
              <li>Communicate with clients through our platform</li>
            </ul>
            
            <p>This information may include:</p>
            <ul>
              <li>Contact information (name, email address, phone number)</li>
              <li>Billing information (credit card details, billing address)</li>
              <li>Account credentials</li>
              <li>Client data that you input into our system</li>
              <li>Communication history with your clients</li>
              <li>Calendar data for scheduling features</li>
            </ul>
            
            <h2>How We Use Your Information</h2>
            
            <p>We use the information we collect to:</p>
            <ul>
              <li>Provide, maintain, and improve our services</li>
              <li>Process transactions and send related information</li>
              <li>Send administrative messages about your account or our services</li>
              <li>Respond to your comments, questions, and requests</li>
              <li>Provide customer service</li>
              <li>Send technical notices, updates, security alerts, and support messages</li>
              <li>Monitor and analyze trends, usage, and activities in connection with our services</li>
              <li>Detect, investigate, and prevent fraudulent transactions and other illegal activities</li>
              <li>Personalize and improve the services</li>
            </ul>
            
            <h2>Sharing of Information</h2>
            
            <p>We may share your information with:</p>
            <ul>
              <li>Service providers who perform services on our behalf (such as payment processing, data storage, and customer service)</li>
              <li>Business partners with whom we jointly offer products or services</li>
              <li>Third parties as required by law or to protect our rights</li>
              <li>In connection with, or during negotiations of, any merger, sale of company assets, financing, or acquisition of all or a portion of our business</li>
            </ul>
            
            <p>We do not sell your personal information to third parties for their direct marketing purposes.</p>
            
            <h2>Twilio Integration</h2>
            
            <p>Our service uses Twilio to send and receive SMS messages. When you use our SMS features, your phone number and message content are processed through Twilio's services. Please review Twilio's Privacy Policy at <a href="https://www.twilio.com/legal/privacy" target="_blank" rel="noopener noreferrer">https://www.twilio.com/legal/privacy</a> for information on how they handle your data.</p>
            
            <h2>Data Security</h2>
            
            <p>We implement appropriate technical and organizational measures to protect the security of your personal information. However, please be aware that no method of transmission over the Internet or method of electronic storage is 100% secure.</p>
            
            <h2>Your Rights and Choices</h2>
            
            <p>You may access, update, or delete your account information at any time by logging into your account settings. You may also contact us directly to request access to, correction of, or deletion of personal information that you have provided to us.</p>
            
            <h2>Children's Privacy</h2>
            
            <p>Our services are not directed to children under 16, and we do not knowingly collect personal information from children under 16. If we learn that we have collected personal information from a child under 16, we will delete that information as quickly as possible.</p>
            
            <h2>Changes to This Privacy Policy</h2>
            
            <p>We may update this Privacy Policy from time to time. If we make material changes, we will notify you by email or through a notice on our website prior to the change becoming effective.</p>
            
            <h2>Contact Us</h2>
            
            <p>If you have any questions about this Privacy Policy, please contact us at:</p>
            <p>Email: info@clientcomm.app</p>
            <p>Address: 40 Hopewell Way NE #10, Calgary, AB T3J 5H7</p>
          </div>
        </div>
      </div>
    </div>
  );
}
