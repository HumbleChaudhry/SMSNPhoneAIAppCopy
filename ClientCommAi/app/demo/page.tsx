"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

export default function DemoPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-6xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 gap-12 items-start">
          {/* Form Section */}
          <div className="max-w-md mx-auto w-full">
            <h1 className="text-4xl font-bold mb-4">Talk to us</h1>
            <p className="text-muted-foreground mb-8">
              Please fill out the form below. Our team will review it and get in touch as soon as possible.
            </p>

            <form className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="name">What is your name?*</Label>
                <Input id="name" placeholder="Enter name" required />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">What is your email?*</Label>
                <Input id="email" type="email" placeholder="name@company.com" required />
              </div>

              <div className="space-y-2">
                <Label htmlFor="company">What is your company name?*</Label>
                <Input id="company" placeholder="Enter company name" required />
              </div>

              <div className="space-y-2">
                <Label htmlFor="employees">How many employees does your company have?*</Label>
                <Select>
                  <option>1-25</option>
                  <option>26-50</option>
                  <option>51-200</option>
                  <option>201-500</option>
                  <option>500+</option>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">What is your role in the company?*</Label>
                <Input id="role" placeholder="Enter your role" required />
              </div>

              <div className="space-y-2">
                <Label htmlFor="help">How can AI copilots help your product?*</Label>
                <Textarea 
                  id="help" 
                  placeholder="Tell us about your needs"
                  className="min-h-[100px]"
                  required 
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="source">How did you hear about us?</Label>
                <Input id="source" placeholder="Enter source" />
              </div>

              <Button type="submit" className="w-full">Submit</Button>
            </form>
          </div>

          {/* Testimonials Section */}
          <div className="max-w-md mx-auto w-full lg:sticky lg:top-24 space-y-6">
            <div className="rounded-lg bg-secondary/50 p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="h-12 w-12 rounded-full bg-primary/20" />
                <div>
                  <p className="font-medium">Richard Aberman</p>
                  <p className="text-sm text-muted-foreground">Founder / Former CPO at WePay</p>
                </div>
              </div>
              <blockquote className="text-lg">
                "AI analysts are redefining the way decisions are made. With ClientComm, you're not just preparing for the future; you're adding value now"
              </blockquote>
            </div>

            <div className="rounded-lg bg-secondary/50 p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="h-12 w-12 rounded-full bg-primary/20" />
                <div>
                  <p className="font-medium">Harj Taggar</p>
                  <p className="text-sm text-muted-foreground">Founder / Former CEO at TripleByte</p>
                </div>
              </div>
              <blockquote className="text-lg">
                "With ClientComm, making AI analysts a part of your workflow is a breeze."
              </blockquote>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
} 