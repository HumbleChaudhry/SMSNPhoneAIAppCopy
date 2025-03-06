import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import { MessageSquareText, Calendar, BarChart3, Zap } from "lucide-react"

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-5xl font-bold mb-6">
              Don't settle for less with <span className="text-primary">email</span> and <span className="text-primary">SMS</span>
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Too-basic tech can be a drag on results. ClientComm AI's intelligent marketing automation drives immediate sales and lasting loyalty.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Button size="lg" asChild>
                <Link href="/signup">Sign up</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/demo">Get a demo</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-secondary/50">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-16">
            <div>
              <h2 className="text-3xl font-bold mb-6">
                Sophisticated, not complicated
              </h2>
              <p className="text-lg text-muted-foreground mb-8">
                Build, personalize, and optimize easier than ever with 350+ pre-built integrations, drag-and-drop templates, and ready-made reporting. With ClientComm AI, growing your brand is easier and faster than ever.
              </p>
            </div>
            <div className="relative">
              {/* Add your workflow diagram/image here */}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}