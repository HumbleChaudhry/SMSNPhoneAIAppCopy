"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { MessageSquareText, Download, Menu, X, Zap, Calendar, Users, DollarSign } from "lucide-react"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"
import { AnimatedButton } from "@/components/animated-button"
import { GradientText } from "@/components/gradient-text"
import { SimpleThemeToggle } from "@/components/theme-toggle"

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
      <div className="container mx-auto px-4 max-w-full">
        <div className="flex h-16 items-center justify-between w-full">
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
            <SimpleThemeToggle className="mr-2 text-foreground hover:text-primary" />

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
              aria-label="Toggle mobile menu"
              aria-expanded={isMobileMenuOpen}
            >
              <motion.div
                animate={{ rotate: isMobileMenuOpen ? 90 : 0 }}
                transition={{ duration: 0.2 }}
              >
                {isMobileMenuOpen ? <X /> : <Menu />}
              </motion.div>
            </motion.button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            {/* Backdrop overlay */}
            <motion.div
              className="fixed inset-0 bg-black/50 z-40 md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
            />

            {/* Menu panel */}
            <motion.div
              className="fixed top-16 left-0 right-0 bottom-0 z-50 md:hidden glass-effect border-t border-border/40 overflow-y-auto overflow-x-hidden max-w-[100vw]"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
            >
              <div className="container mx-auto px-4 py-6 max-w-full">
                <nav className="flex flex-col gap-4 w-full">
                  {navItems.map((item, index) => (
                    <motion.div
                      key={item.href}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.2, delay: index * 0.05 }}
                    >
                      <Link
                        href={item.href}
                        className={cn(
                          "text-lg font-medium block py-3 px-4 rounded-md transition-colors",
                          isActive(item.href)
                            ? "bg-primary/20 text-primary font-semibold"
                            : "text-foreground/90 hover:bg-primary/10"
                        )}
                        onClick={() => setIsMobileMenuOpen(false)}
                      >
                        <div className="flex items-center gap-3">
                          {item.href.includes('ai-messaging') && <MessageSquareText className="h-5 w-5" />}
                          {item.href.includes('automation') && <Zap className="h-5 w-5" />}
                          {item.href.includes('scheduling') && <Calendar className="h-5 w-5" />}
                          {item.href.includes('companies') && <Users className="h-5 w-5" />}
                          {item.href.includes('pricing') && <DollarSign className="h-5 w-5" />}
                          <span>{item.label}</span>
                        </div>
                      </Link>
                    </motion.div>
                  ))}

                  <div className="h-px bg-border/40 my-4" />

                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2, delay: navItems.length * 0.05 + 0.05 }}
                    className="flex items-center justify-between px-4 py-2"
                  >
                    <span className="text-sm font-medium">Toggle Theme</span>
                    <SimpleThemeToggle className="text-foreground hover:text-primary" />
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2, delay: navItems.length * 0.05 + 0.1 }}
                    className="mt-2"
                  >
                    <AnimatedButton
                      href="/download"
                      variant="glow"
                      icon={<Download className="h-5 w-5" />}
                      className="w-full justify-center py-3 text-lg"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      Download
                    </AnimatedButton>
                  </motion.div>
                </nav>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  )
}