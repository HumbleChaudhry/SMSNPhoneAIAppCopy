"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { MessageSquareText } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu"

const companyLinks = [
  {
    icon: MessageSquareText,
    title: "About Us",
    description: "Learn more about ClientComm and how we can help your business.",
    href: "/about"
  },
  {
    icon: MessageSquareText,
    title: "FAQs",
    description: "Find answers to your most common questions right here.",
    href: "/faqs"
  },
  {
    icon: MessageSquareText,
    title: "Contact Us",
    description: "Need immediate attention? Get in touch right now!",
    href: "/contact"
  },
  {
    icon: MessageSquareText,
    title: "Careers",
    description: "Join our team and be part of something groundbreaking.",
    href: "/careers"
  }
]

export function NavHeader() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }

    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  return (
    <>
      {/* Backdrop overlay - only visible when Company menu is open */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-background/80 backdrop-blur-sm animate-in fade-in-0 z-40" 
          aria-hidden="true"
        />
      )}

      <header className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        isScrolled 
          ? "bg-background/95 backdrop-blur-sm border-b border-border/40" 
          : "bg-transparent"
      )}>
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-12">
              <Link href="/" className="flex items-center gap-2 hover:opacity-90">
                <MessageSquareText className="h-7 w-7 text-primary" />
                <span className="text-xl font-semibold tracking-tight text-foreground">
                  ClientComm AI
                </span>
              </Link>

              <NavigationMenu onValueChange={(value) => setIsOpen(!!value)}>
                <NavigationMenuList className="gap-6">
                  <NavigationMenuItem>
                    <Link href="/products" className="text-base font-medium text-foreground/90 hover:text-foreground">
                      Product
                    </Link>
                  </NavigationMenuItem>

                  <NavigationMenuItem value="company">
                    <NavigationMenuTrigger 
                      className="text-base font-medium text-foreground/90 hover:text-foreground bg-transparent hover:bg-transparent"
                    >
                      Company
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <div className="absolute left-0 w-screen border-b border-border/40 bg-background/95 backdrop-blur-sm shadow-lg mt-2">
                        <div className="container mx-auto px-4">
                          <div className="grid grid-cols-2 gap-8 py-8">
                            {companyLinks.map((item) => (
                              <Link
                                key={item.title}
                                href={item.href}
                                className="group rounded-lg transition-colors hover:bg-secondary/50 p-4"
                              >
                                <div className="flex items-start gap-6">
                                  <div className="rounded-lg bg-primary/10 p-3">
                                    <item.icon className="h-6 w-6 text-primary" />
                                  </div>
                                  <div>
                                    <div className="text-lg font-medium mb-2 group-hover:text-primary">
                                      {item.title}
                                    </div>
                                    <p className="text-base text-muted-foreground">
                                      {item.description}
                                    </p>
                                  </div>
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      </div>
                    </NavigationMenuContent>
                  </NavigationMenuItem>

                  <NavigationMenuItem>
                    <Link href="/pricing" className="text-base font-medium text-foreground/90 hover:text-foreground">
                      Pricing
                    </Link>
                  </NavigationMenuItem>

                  <NavigationMenuItem>
                    <Link href="/partners" className="text-base font-medium text-foreground/90 hover:text-foreground">
                      Partners
                    </Link>
                  </NavigationMenuItem>
                </NavigationMenuList>
              </NavigationMenu>
            </div>

            <div className="flex items-center gap-4">
              <Button variant="ghost" className="text-base text-foreground/90 hover:text-foreground" asChild>
                <Link href="/login">Log in</Link>
              </Button>
              <Button className="text-base bg-primary text-primary-foreground hover:bg-primary/90" asChild>
                <Link href="/demo">Get a demo</Link>
              </Button>
            </div>
          </div>
        </div>
      </header>
    </>
  )
} 