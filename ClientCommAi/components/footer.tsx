import Link from "next/link"
import { MessageSquareText } from "lucide-react"

export function Footer() {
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
              <Link href="/features/ai-messaging" className="text-muted-foreground hover:text-foreground">AI Messaging</Link>
              <Link href="/features/automation" className="text-muted-foreground hover:text-foreground">Automated Follow-ups</Link>
              <Link href="/features/scheduling" className="text-muted-foreground hover:text-foreground">Smart Scheduling</Link>
              <Link href="/features/companies" className="text-muted-foreground hover:text-foreground">Manage Companies</Link>
            </div>

            <div className="flex flex-col gap-4">
              <h3 className="font-semibold mb-2">Who we are</h3>
              <Link href="/about" className="text-muted-foreground hover:text-foreground">About us</Link>
              <Link href="/careers" className="text-muted-foreground hover:text-foreground">Careers</Link>
              <Link href="/brand" className="text-muted-foreground hover:text-foreground">Brand Center</Link>
              <Link href="/privacy" className="text-muted-foreground hover:text-foreground">Privacy</Link>
            </div>

            <div className="flex flex-col gap-4">
              <h3 className="font-semibold mb-2">Use ClientComm</h3>
              <Link href="/download/android" className="text-muted-foreground hover:text-foreground">Android</Link>
              <Link href="/download/iphone" className="text-muted-foreground hover:text-foreground">iPhone</Link>
              <Link href="/download/mac-pc" className="text-muted-foreground hover:text-foreground">Mac/PC</Link>
              <Link href="/web" className="text-muted-foreground hover:text-foreground">ClientComm Web</Link>
            </div>

            <div className="flex flex-col gap-4">
              <h3 className="font-semibold mb-2">Need help?</h3>
              <Link href="/contact" className="text-muted-foreground hover:text-foreground">Contact Us</Link>
              <Link href="/help" className="text-muted-foreground hover:text-foreground">Help Center</Link>
              <Link href="/download" className="text-muted-foreground hover:text-foreground">Apps</Link>
              <Link href="/security-advisories" className="text-muted-foreground hover:text-foreground">Security Advisories</Link>
            </div>
          </div>
        </div>

        <div className="border-t border-border/10 pt-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              2025 © ClientComm
            </p>
            <div className="flex items-center gap-4">
              <Link href="/terms" className="text-sm text-muted-foreground hover:text-foreground">
                Terms of Service
              </Link>
              <Link href="/privacy" className="text-sm text-muted-foreground hover:text-foreground">
                Privacy Policy
              </Link>
              <Link href="/sitemap-page" className="text-sm text-muted-foreground hover:text-foreground">
                Sitemap
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}