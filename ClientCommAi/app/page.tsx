import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import { MessageSquareText, Calendar, BarChart3, Zap } from "lucide-react"
import { AnimatedFeatures } from "@/components/animated-features"
import Image from "next/image"

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="py-32">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div>
              <h1 className="text-5xl font-bold mb-6">
                Message privately
              </h1>
              <p className="text-xl text-muted-foreground mb-12">
                Simple, reliable, private messaging and calling for free*, available all over the world.
              </p>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <Button size="lg" className="text-lg px-8" asChild>
                  <Link href="/download">Download</Link>
                </Button>
                <Button variant="ghost" size="lg" className="text-lg px-8" asChild>
                  <Link href="/login">Log in</Link>
                </Button>
              </div>
            </div>
            <div className="relative aspect-square bg-muted rounded-xl flex items-center justify-center">
              <p className="text-muted-foreground">Mother and daughter image placeholder</p>
            </div>
          </div>
        </div>
      </section>

      {/* Message Features Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="overflow-hidden">
            <div className="flex flex-nowrap gap-8 py-8 animate-scroll">
              <div className="flex-none w-72 h-80 bg-secondary/50 rounded-xl flex items-center justify-center p-6">
                <p className="text-center text-muted-foreground">Text bubble placeholder</p>
              </div>
              <div className="flex-none w-72 h-80 bg-secondary/50 rounded-xl flex items-center justify-center p-6">
                <p className="text-center text-muted-foreground">Heart emoji reaction placeholder</p>
              </div>
              <div className="flex-none w-72 h-80 bg-secondary/50 rounded-xl flex items-center justify-center p-6">
                <p className="text-center text-muted-foreground">Sticker message placeholder</p>
              </div>
              <div className="flex-none w-72 h-80 bg-secondary/50 rounded-xl flex items-center justify-center p-6">
                <p className="text-center text-muted-foreground">Voice message placeholder</p>
              </div>
              <div className="flex-none w-72 h-80 bg-secondary/50 rounded-xl flex items-center justify-center p-6">
                <p className="text-center text-muted-foreground">Photo message placeholder</p>
              </div>
            </div>
          </div>
          <div className="text-center mt-4 text-sm text-muted-foreground">
            * Data charges may apply. Contact your provider for details.
          </div>
        </div>
      </section>

      {/* Connection Section */}
      <section className="py-24 bg-secondary/20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="relative aspect-video bg-muted rounded-xl flex items-center justify-center mb-12">
              <p className="text-muted-foreground">Chat bubbles illustration placeholder</p>
            </div>
            <h2 className="text-3xl font-bold text-center mb-6">
              With private messaging and calling, you can be yourself, speak freely and feel close to the most important people in your life no matter where they are.
            </h2>
          </div>
        </div>
      </section>

      {/* Video Calls Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl font-bold mb-6">
                Never miss a moment with voice and video calls
              </h2>
              <p className="text-xl text-muted-foreground mb-6">
                From a group call to classmates to a quick call with mom, feel like you're in the same room with voice and video calls.
              </p>
              <Button variant="link" className="text-primary p-0" asChild>
                <Link href="/features/calls">Learn more</Link>
              </Button>
            </div>
            <div className="relative aspect-square bg-muted rounded-xl flex items-center justify-center">
              <p className="text-muted-foreground">Video call placeholder</p>
            </div>
          </div>
        </div>
      </section>

      {/* Privacy Section */}
      <section className="py-24 bg-secondary/20">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div className="order-2 md:order-1 relative aspect-square bg-muted rounded-xl flex items-center justify-center">
              <p className="text-muted-foreground">Encryption illustration placeholder</p>
            </div>
            <div className="order-1 md:order-2">
              <h2 className="text-3xl font-bold mb-6">
                Speak <span className="block">freely</span>
              </h2>
              <p className="text-xl text-muted-foreground mb-6">
                With end-to-end encryption, your personal messages and calls are secured. Only you and the person you're talking to can read or listen to them, and nobody in between, not even ClientComm.
              </p>
              <Button variant="link" className="text-primary p-0" asChild>
                <Link href="/privacy">Learn more</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Groups Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl font-bold mb-6">
                Keep in touch <span className="block">with your groups</span>
              </h2>
              <p className="text-xl text-muted-foreground mb-6">
                Whether it's planning an outing with friends or simply staying on top of your family chats, group conversations should feel effortless.
              </p>
              <Button variant="link" className="text-primary p-0" asChild>
                <Link href="/features/groups">Learn more</Link>
              </Button>
            </div>
            <div className="relative aspect-square bg-muted rounded-xl flex items-center justify-center">
              <p className="text-muted-foreground">Group chat placeholder</p>
            </div>
          </div>
        </div>
      </section>

      {/* Expression Section */}
      <section className="py-24 bg-secondary/20">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div className="order-2 md:order-1 relative aspect-square bg-muted rounded-xl flex items-center justify-center">
              <p className="text-muted-foreground">Status update placeholder</p>
            </div>
            <div className="order-1 md:order-2">
              <h2 className="text-3xl font-bold mb-6">
                Say what <span className="block">you feel</span>
              </h2>
              <p className="text-xl text-muted-foreground mb-6">
                Express yourself without words. Use stickers and GIFs or share everyday moments on Status. Record a voice message for a quick hello or a longer story.
              </p>
              <Button variant="link" className="text-primary p-0" asChild>
                <Link href="/features/express">Learn more</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Business Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl font-bold mb-6">
                Transform <span className="block">your business</span>
              </h2>
              <p className="text-xl text-muted-foreground mb-6">
                ClientComm Business helps you reach your customers globally to deliver compelling experiences at scale. Showcase your products and services, increase sales, and build relationships all with ClientComm.
              </p>
              <Button variant="link" className="text-primary p-0" asChild>
                <Link href="/business">Learn more</Link>
              </Button>
            </div>
            <div className="relative aspect-square bg-muted rounded-xl flex items-center justify-center">
              <p className="text-muted-foreground">Business features placeholder</p>
            </div>
          </div>
        </div>
      </section>

      {/* Download CTA */}
      <section className="py-16">
        <div className="container mx-auto px-4 text-center">
          <Button size="lg" className="text-lg px-8" asChild>
            <Link href="/download">Download</Link>
          </Button>
        </div>
      </section>
    </div>
  )
}