import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import { MessageSquareText, Calendar, BarChart3, Zap } from "lucide-react"

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary">
      <header className="container mx-auto px-4 py-8">
        <nav className="flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <MessageSquareText className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold">ClientComm AI</span>
          </div>
          <div className="space-x-4">
            <Button variant="ghost" asChild>
              <Link href="/login">Login</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">Get Started</Link>
            </Button>
          </div>
        </nav>
      </header>

      <main className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold mb-6">
            Smart Client Communication Management
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Automate your client communications with AI-powered responses, reminders, and follow-ups.
          </p>
          <Button size="lg" className="mt-8" asChild>
            <Link href="/signup">Start Free Trial</Link>
          </Button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mt-16">
          <Card className="p-6">
            <Calendar className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">Smart Scheduling</h3>
            <p className="text-muted-foreground">
              Automated appointment reminders and follow-ups to reduce no-shows
            </p>
          </Card>

          <Card className="p-6">
            <MessageSquareText className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">AI Responses</h3>
            <p className="text-muted-foreground">
              Intelligent automated responses that sound natural and professional
            </p>
          </Card>

          <Card className="p-6">
            <BarChart3 className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-semibold mb-2">Analytics</h3>
            <p className="text-muted-foreground">
              Track communication effectiveness and client engagement
            </p>
          </Card>
        </div>

        <div className="mt-24 text-center">
          <h2 className="text-3xl font-bold mb-8">Simple Pricing</h2>
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <Card className="p-8">
              <h3 className="text-2xl font-semibold mb-4">Free</h3>
              <p className="text-4xl font-bold mb-6">$0<span className="text-lg text-muted-foreground">/month</span></p>
              <ul className="space-y-4 mb-8 text-left">
                <li className="flex items-center"><Zap className="h-5 w-5 mr-2 text-primary" /> Basic client management</li>
                <li className="flex items-center"><Zap className="h-5 w-5 mr-2 text-primary" /> Up to 50 automated messages/month</li>
                <li className="flex items-center"><Zap className="h-5 w-5 mr-2 text-primary" /> Email support</li>
              </ul>
              <Button className="w-full" variant="outline" asChild>
                <Link href="/signup">Get Started</Link>
              </Button>
            </Card>

            <Card className="p-8 border-primary">
              <h3 className="text-2xl font-semibold mb-4">Pro</h3>
              <p className="text-4xl font-bold mb-6">$5<span className="text-lg text-muted-foreground">/month</span></p>
              <ul className="space-y-4 mb-8 text-left">
                <li className="flex items-center"><Zap className="h-5 w-5 mr-2 text-primary" /> Advanced client management</li>
                <li className="flex items-center"><Zap className="h-5 w-5 mr-2 text-primary" /> Unlimited automated messages</li>
                <li className="flex items-center"><Zap className="h-5 w-5 mr-2 text-primary" /> Priority support</li>
                <li className="flex items-center"><Zap className="h-5 w-5 mr-2 text-primary" /> Custom templates</li>
                <li className="flex items-center"><Zap className="h-5 w-5 mr-2 text-primary" /> Advanced analytics</li>
              </ul>
              <Button className="w-full" asChild>
                <Link href="/signup">Upgrade to Pro</Link>
              </Button>
            </Card>
          </div>
        </div>
      </main>

      <footer className="container mx-auto px-4 py-8 mt-16 border-t">
        <div className="flex justify-between items-center">
          <p className="text-sm text-muted-foreground">
            © 2024 ClientComm AI. All rights reserved.
          </p>
          <div className="space-x-4">
            <Link href="/privacy" className="text-sm text-muted-foreground hover:text-primary">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-sm text-muted-foreground hover:text-primary">
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}