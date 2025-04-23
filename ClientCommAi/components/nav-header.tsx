"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { MessageSquareText } from "lucide-react"
import { cn } from "@/lib/utils"

export function NavHeader() {
  const [isScrolled, setIsScrolled] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }

    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  const isActive = (path: string) => {
    return pathname === path || pathname?.startsWith(path + '/')
  }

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
              <Link
                href="/features/ai-messaging"
                className={cn(
                  "text-base font-medium hover:scale-105 transition-transform",
                  isActive('/features/ai-messaging')
                    ? "text-[#8F0B0B] font-semibold"
                    : "text-foreground/90 hover:text-foreground"
                )}
              >
                AI Messaging
              </Link>
              <Link
                href="/features/automation"
                className={cn(
                  "text-base font-medium hover:scale-105 transition-transform",
                  isActive('/features/automation')
                    ? "text-[#8F0B0B] font-semibold"
                    : "text-foreground/90 hover:text-foreground"
                )}
              >
                Automation
              </Link>
              <Link
                href="/features/scheduling"
                className={cn(
                  "text-base font-medium hover:scale-105 transition-transform",
                  isActive('/features/scheduling')
                    ? "text-[#8F0B0B] font-semibold"
                    : "text-foreground/90 hover:text-foreground"
                )}
              >
                Scheduling
              </Link>
              <Link
                href="/features/companies"
                className={cn(
                  "text-base font-medium hover:scale-105 transition-transform",
                  isActive('/features/companies')
                    ? "text-[#8F0B0B] font-semibold"
                    : "text-foreground/90 hover:text-foreground"
                )}
              >
                Companies
              </Link>
              <Link
                href="/pricing"
                className={cn(
                  "text-base font-medium hover:scale-105 transition-transform",
                  isActive('/pricing')
                    ? "text-[#8F0B0B] font-semibold"
                    : "text-foreground/90 hover:text-foreground"
                )}
              >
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