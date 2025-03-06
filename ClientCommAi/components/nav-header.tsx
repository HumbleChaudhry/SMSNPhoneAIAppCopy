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
          <Link href="/" className="flex items-center gap-2 hover:opacity-90">
            <MessageSquareText className="h-6 w-6 text-primary" />
            <span className="text-lg font-semibold tracking-tight text-foreground">
              ClientComm AI
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
            <Link 
              href="/platform" 
              className="text-sm font-medium text-foreground/90 hover:text-foreground"
            >
              Platform
            </Link>
            <Link 
              href="/integrations" 
              className="text-sm font-medium text-foreground/90 hover:text-foreground"
            >
              Integrations
            </Link>
            <Link 
              href="/resources" 
              className="text-sm font-medium text-foreground/90 hover:text-foreground"
            >
              Resources
            </Link>
            <Link 
              href="/pricing" 
              className="text-sm font-medium text-foreground/90 hover:text-foreground"
            >
              Pricing
            </Link>
          </nav>

          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              className="text-foreground/90 hover:text-foreground"
              asChild
            >
              <Link href="/login">Log in</Link>
            </Button>
            <Button 
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              asChild
            >
              <Link href="/demo">Get a demo</Link>
            </Button>
          </div>
        </div>
      </div>
    </header>
  )
} 