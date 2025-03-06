"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

export default function DemoPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-[1000px] mx-auto px-4 py-16">
        <div className="max-w-[540px] mx-auto mb-12">
          <h1 className="text-5xl font-bold text-center mb-4">Book a Demo</h1>
          <p className="text-xl text-muted-foreground text-center">
            See how ClientComm can transform your customer communication
          </p>
        </div>

        <div className="grid md:grid-cols-[1.2fr,1fr] gap-16 items-start max-w-[900px] mx-auto">
          {/* Form Section */}
          <div>
            <form className="max-w-[460px] space-y-4 rounded-xl bg-secondary/50 p-8 shadow-lg">
              <div>
                <Label htmlFor="name" className="text-sm font-normal">
                  What is your name? <span className="text-primary">*</span>
                </Label>
                <Input 
                  id="name" 
                  placeholder="Enter name" 
                  className="mt-1" 
                  required 
                />
              </div>

              <div>
                <Label htmlFor="email" className="text-sm font-normal">
                  What is your email? <span className="text-primary">*</span>
                </Label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="Enter email" 
                  className="mt-1" 
                  required 
                />
              </div>

              <div>
                <Label htmlFor="company" className="text-sm font-normal">
                  What is your company name? <span className="text-primary">*</span>
                </Label>
                <Input 
                  id="company" 
                  placeholder="Enter company" 
                  className="mt-1" 
                  required 
                />
              </div>

              <div>
                <Label htmlFor="employees" className="text-sm font-normal">
                  How many employees does your company have? <span className="text-primary">*</span>
                </Label>
                <Select>
                  <SelectTrigger className="mt-1">
                    <SelectContent>
                      <SelectItem value="1-25">1-25</SelectItem>
                      <SelectItem value="26-50">26-50</SelectItem>
                      <SelectItem value="51-200">51-200</SelectItem>
                      <SelectItem value="201-500">201-500</SelectItem>
                      <SelectItem value="500+">500+</SelectItem>
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </div>

              <div>
                <Label htmlFor="role" className="text-sm font-normal">
                  What is your role in the company? <span className="text-primary">*</span>
                </Label>
                <Input 
                  id="role" 
                  placeholder="Enter role" 
                  className="mt-1" 
                  required 
                />
              </div>

              <div>
                <Label htmlFor="help" className="text-sm font-normal">
                  How can AI copilots help your product? <span className="text-primary">*</span>
                </Label>
                <Textarea 
                  id="help" 
                  placeholder="Enter text" 
                  className="mt-1 min-h-[80px]"
                  required 
                />
              </div>

              <div>
                <Label htmlFor="source" className="text-sm font-normal">
                  How did you hear about us?
                </Label>
                <Input 
                  id="source" 
                  placeholder="Enter text" 
                  className="mt-1" 
                />
              </div>

              <Button 
                type="submit" 
                size="lg"
                className="w-full text-lg"
              >
                Get Started
              </Button>
            </form>
          </div>

          {/* Testimonials Section */}
          <div className="space-y-6 max-w-[360px]">
            <div className="rounded-xl bg-secondary/50 p-8 shadow-lg">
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

            <div className="rounded-xl bg-secondary/50 p-8 shadow-lg">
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