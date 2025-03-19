"use client"

import { useState, useEffect, Fragment } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { MessageSquareText, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu"

export function NavHeader() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isFeaturesOpen, setIsFeaturesOpen] = useState(false)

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
                ClientComm AI
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-6">
              <div className="relative group">
                <button 
                  className="flex items-center text-base font-medium text-foreground/90 hover:text-foreground"
                  onClick={() => setIsFeaturesOpen(!isFeaturesOpen)}
                >
                  Features
                  <ChevronDown className="ml-1 h-4 w-4" />
                </button>
                <div className={cn(
                  "absolute left-0 w-64 mt-2 bg-background border border-border rounded-md shadow-lg overflow-hidden transition-all",
                  isFeaturesOpen ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2 pointer-events-none"
                )}>
                  <Link href="/features/private" className="block px-4 py-3 hover:bg-secondary/50 transition-colors">
                    Message privately
                  </Link>
                  <Link href="/features/connected" className="block px-4 py-3 hover:bg-secondary/50 transition-colors">
                    Stay connected
                  </Link>
                  <Link href="/features/community" className="block px-4 py-3 hover:bg-secondary/50 transition-colors">
                    Build community
                  </Link>
                  <Link href="/features/express" className="block px-4 py-3 hover:bg-secondary/50 transition-colors">
                    Express yourself
                  </Link>
                  <Link href="/features/business" className="block px-4 py-3 hover:bg-secondary/50 transition-colors">
                    ClientComm for business
                  </Link>
                </div>
              </div>
              <Link href="/privacy" className="text-base font-medium text-foreground/90 hover:text-foreground">
                Privacy
              </Link>
              <Link href="/help" className="text-base font-medium text-foreground/90 hover:text-foreground">
                Help Center
              </Link>
              <Link href="/blog" className="text-base font-medium text-foreground/90 hover:text-foreground">
                Blog
              </Link>
              <Link href="/business" className="text-base font-medium text-foreground/90 hover:text-foreground">
                For Business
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