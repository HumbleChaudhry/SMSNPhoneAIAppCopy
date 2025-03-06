import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import { MessageSquareText, Calendar, BarChart3, Zap } from "lucide-react"
import { AnimatedFeatures } from "@/components/animated-features"

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="py-32">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-6xl font-bold mb-6">
              Transform your Client Communication
            </h1>
            <p className="text-xl text-muted-foreground mb-12 max-w-2xl mx-auto">
              Drive more engagement, faster, with ClientComm's AI-powered solutions.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Button size="lg" className="text-lg px-8" asChild>
                <Link href="/demo">Get Started</Link>
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8" asChild>
                <Link href="/try">Try For Free</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Why Choose ClientComm</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Transform your customer communication with powerful AI-driven tools
            </p>
          </div>
          <div className="max-w-6xl mx-auto">
            <AnimatedFeatures />
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-24 bg-secondary/50">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8 max-w-5xl mx-auto">
            <div className="text-center">
              <h3 className="text-4xl font-bold mb-2">99%</h3>
              <p className="text-muted-foreground">Customer Satisfaction</p>
            </div>
            <div className="text-center">
              <h3 className="text-4xl font-bold mb-2">24/7</h3>
              <p className="text-muted-foreground">Support Available</p>
            </div>
            <div className="text-center">
              <h3 className="text-4xl font-bold mb-2">1000+</h3>
              <p className="text-muted-foreground">Enterprise Clients</p>
            </div>
            <div className="text-center">
              <h3 className="text-4xl font-bold mb-2">50M+</h3>
              <p className="text-muted-foreground">Messages Processed</p>
            </div>
          </div>
        </div>
      </section>

      {/* Product Suite Section */}
      <section className="py-24 bg-secondary/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">One Platform, Many Functions</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="rounded-xl bg-background p-6 shadow-lg">
              <h3 className="text-xl font-semibold mb-4">AI Chat</h3>
              <p className="text-muted-foreground mb-4">
                Intelligent conversations that drive customer engagement
              </p>
              <Button variant="link" className="p-0" asChild>
                <Link href="/products/chat">Learn more →</Link>
              </Button>
            </div>
            
            <div className="rounded-xl bg-background p-6 shadow-lg">
              <h3 className="text-xl font-semibold mb-4">Analytics</h3>
              <p className="text-muted-foreground mb-4">
                Deep insights into customer interactions
              </p>
              <Button variant="link" className="p-0" asChild>
                <Link href="/products/analytics">Learn more →</Link>
              </Button>
            </div>

            <div className="rounded-xl bg-background p-6 shadow-lg">
              <h3 className="text-xl font-semibold mb-4">Automation</h3>
              <p className="text-muted-foreground mb-4">
                Streamline your communication workflow
              </p>
              <Button variant="link" className="p-0" asChild>
                <Link href="/products/automation">Learn more →</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-16">
            1000+ Enterprises Trust ClientComm
          </h2>
          <div className="grid md:grid-cols-4 gap-8 max-w-5xl mx-auto">
            {/* Add company logos here */}
          </div>
        </div>
      </section>

      {/* API Section */}
      <section className="py-24 bg-secondary/50">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-16 items-center max-w-5xl mx-auto">
            <div>
              <h2 className="text-3xl font-bold mb-6">
                Power Up Your Communication
              </h2>
              <p className="text-xl text-muted-foreground mb-8">
                Our API can transform your entire customer interaction workflow in a click
              </p>
              <Button size="lg" asChild>
                <Link href="/developers">Visit Developer's Hub</Link>
              </Button>
            </div>
            <div className="bg-background rounded-xl p-6 shadow-lg">
              {/* Add code snippet preview */}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-4xl font-bold mb-6">Ready to Transform Your Communication?</h2>
            <p className="text-xl text-muted-foreground mb-8">
              Join thousands of companies already using ClientComm to power their customer interactions
            </p>
            <div className="flex items-center justify-center gap-4">
              <Button size="lg" className="text-lg px-8" asChild>
                <Link href="/demo">Get Started</Link>
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8" asChild>
                <Link href="/pricing">View Pricing</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}