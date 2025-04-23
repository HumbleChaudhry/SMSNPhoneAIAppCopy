"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { MessageSquareText } from "lucide-react"
import { cn } from "@/lib/utils"

export function NavHeader() {
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }

    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  return (
    <header className={cn(
      "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
      isScrolled
        ? "bg-background/95 backdrop-blur-sm border-b border-border/40"
        : "bg-transparent"
    )}>
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2 hover:opacity-90">
              <MessageSquareText className="h-7 w-7 text-primary" />
              <span className="text-xl font-semibold tracking-tight text-foreground">
                ClientComm
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-6">
              <Link href="/features/ai-messaging" className="text-base font-medium text-foreground/90 hover:text-foreground hover:scale-105 transition-transform">
                AI Messaging
              </Link>
              <Link href="/features/automation" className="text-base font-medium text-foreground/90 hover:text-foreground hover:scale-105 transition-transform">
                Automation
              </Link>
              <Link href="/features/scheduling" className="text-base font-medium text-foreground/90 hover:text-foreground hover:scale-105 transition-transform">
                Scheduling
              </Link>
              <Link href="/features/companies" className="text-base font-medium text-foreground/90 hover:text-foreground hover:scale-105 transition-transform">
                Companies
              </Link>
              <Link href="/pricing" className="text-base font-medium text-foreground/90 hover:text-foreground hover:scale-105 transition-transform">
                Pricing
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90" asChild>
              <Link href="/download">Download</Link>
            </Button>
          </div>
        </div>
      </div>
    </header>
  )
}