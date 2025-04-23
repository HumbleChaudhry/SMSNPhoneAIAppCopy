"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { MessageSquareText } from "lucide-react"
import { cn } from "@/lib/utils"

export function Footer() {
  const pathname = usePathname()

  const isActive = (path: string) => {
    return pathname === path || pathname?.startsWith(path + '/')
  }

  return (
    <footer className="bg-background border-t border-border/10 py-12">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between gap-8 mb-12">
          <div className="flex flex-col gap-6">
            <Link href="/" className="flex items-center gap-2">
              <MessageSquareText className="h-8 w-8 text-primary" />
              <span className="text-xl font-semibold">ClientComm</span>
            </Link>

            <Link href="/download" className="font-medium hover:text-primary">
              Download
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="flex flex-col gap-4">
              <h3 className="font-semibold mb-2">Key Features</h3>
              <Link href="/features/ai-messaging" className={cn(
                isActive('/features/ai-messaging') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>AI Messaging</Link>
              <Link href="/features/automation" className={cn(
                isActive('/features/automation') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>Automated Follow-ups</Link>
              <Link href="/features/scheduling" className={cn(
                isActive('/features/scheduling') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>Smart Scheduling</Link>
              <Link href="/features/companies" className={cn(
                isActive('/features/companies') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>Manage Companies</Link>
            </div>

            <div className="flex flex-col gap-4">
              <h3 className="font-semibold mb-2">Who we are</h3>
              <Link href="/about" className={cn(
                isActive('/about') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>About us</Link>
              <Link href="/careers" className={cn(
                isActive('/careers') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>Careers</Link>
              <Link href="/brand" className={cn(
                isActive('/brand') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>Brand Center</Link>
              <Link href="/privacy" className={cn(
                isActive('/privacy') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>Privacy</Link>
            </div>

            <div className="flex flex-col gap-4">
              <h3 className="font-semibold mb-2">Use ClientComm</h3>
              <Link href="/download/android" className={cn(
                isActive('/download/android') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>Android</Link>
              <Link href="/download/iphone" className={cn(
                isActive('/download/iphone') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>iPhone</Link>
              <Link href="/download/mac-pc" className={cn(
                isActive('/download/mac-pc') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>Mac/PC</Link>
              <Link href="/web" className={cn(
                isActive('/web') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>ClientComm Web</Link>
            </div>

            <div className="flex flex-col gap-4">
              <h3 className="font-semibold mb-2">Need help?</h3>
              <Link href="/contact" className={cn(
                isActive('/contact') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>Contact Us</Link>
              <Link href="/help" className={cn(
                isActive('/help') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>Help Center</Link>
              <Link href="/download" className={cn(
                isActive('/download') && !pathname?.startsWith('/download/') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>Apps</Link>
              <Link href="/security-advisories" className={cn(
                isActive('/security-advisories') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>Security Advisories</Link>
            </div>
          </div>
        </div>

        <div className="border-t border-border/10 pt-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              2025 © ClientComm
            </p>
            <div className="flex items-center gap-4">
              <Link href="/terms" className={cn(
                "text-sm",
                isActive('/terms') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>
                Terms of Service
              </Link>
              <Link href="/privacy" className={cn(
                "text-sm",
                isActive('/privacy') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>
                Privacy Policy
              </Link>
              <Link href="/sitemap-page" className={cn(
                "text-sm",
                isActive('/sitemap-page') ? "text-[#8F0B0B] font-medium" : "text-muted-foreground hover:text-foreground"
              )}>
                Sitemap
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}