"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { MessageSquareText, Download, Menu, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"
import { AnimatedButton } from "@/components/animated-button"
import { GradientText } from "@/components/gradient-text"

export function NavHeader() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }

    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  // Close mobile menu when path changes
  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [pathname])

  const isActive = (path: string) => {
    return pathname === path || pathname?.startsWith(path + '/')
  }

  const navItems = [
    { href: '/features/ai-messaging', label: 'AI Messaging' },
    { href: '/features/automation', label: 'Automation' },
    { href: '/features/scheduling', label: 'Scheduling' },
    { href: '/features/companies', label: 'Companies' },
    { href: '/pricing', label: 'Pricing' },
  ]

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
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Link href="/" className="flex items-center gap-2">
                <motion.div
                  animate={{ rotate: [0, 10, 0] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                >
                  <MessageSquareText className="h-7 w-7 text-primary" />
                </motion.div>
                <motion.span
                  className="text-xl font-semibold tracking-tight"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <GradientText>ClientComm</GradientText>
                </motion.span>
              </Link>
            </motion.div>

            <nav className="hidden md:flex items-center gap-6">
              {navItems.map((item) => (
                <motion.div
                  key={item.href}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Link
                    href={item.href}
                    className={cn(
                      "text-base font-medium relative px-2 py-1",
                      isActive(item.href)
                        ? "text-[#8F0B0B] font-semibold"
                        : "text-foreground/90 hover:text-foreground"
                    )}
                  >
                    {item.label}
                    {isActive(item.href) && (
                      <motion.span
                        className="absolute bottom-0 left-0 w-full h-0.5 bg-primary rounded-full"
                        layoutId="navbar-indicator"
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                      />
                    )}
                  </Link>
                </motion.div>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:block">
              <AnimatedButton
                href="/download"
                variant="glow"
                icon={<Download className="h-4 w-4" />}
              >
                Download
              </AnimatedButton>
            </div>

            {/* Mobile menu button */}
            <motion.button
              className="md:hidden flex items-center justify-center h-10 w-10 rounded-md bg-primary/10 text-primary"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              whileTap={{ scale: 0.9 }}
            >
              {isMobileMenuOpen ? <X /> : <Menu />}
            </motion.button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            className="md:hidden glass-effect border-t border-border/40"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="container mx-auto px-4 py-4">
              <nav className="flex flex-col gap-4">
                {navItems.map((item) => (
                  <motion.div
                    key={item.href}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Link
                      href={item.href}
                      className={cn(
                        "text-base font-medium block py-2 px-3 rounded-md",
                        isActive(item.href)
                          ? "bg-primary/20 text-primary font-semibold"
                          : "text-foreground/90 hover:bg-primary/10"
                      )}
                    >
                      {item.label}
                    </Link>
                  </motion.div>
                ))}
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2, delay: 0.3 }}
                  className="mt-2"
                >
                  <AnimatedButton
                    href="/download"
                    variant="glow"
                    icon={<Download className="h-4 w-4" />}
                    className="w-full justify-center"
                  >
                    Download
                  </AnimatedButton>
                </motion.div>
              </nav>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}