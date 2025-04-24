"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { MessageSquareText, ArrowUpRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import { GradientText } from "@/components/gradient-text"

export function Footer() {
  const pathname = usePathname()

  const isActive = (path: string) => {
    return pathname === path || pathname?.startsWith(path + '/')
  }

  const footerLinks = [
    {
      title: "Key Features",
      links: [
        { href: "/features/ai-messaging", label: "AI Messaging" },
        { href: "/features/automation", label: "Automated Follow-ups" },
        { href: "/features/scheduling", label: "Smart Scheduling" },
        { href: "/features/companies", label: "Manage Companies" },
      ]
    },
    {
      title: "Who we are",
      links: [
        { href: "/about", label: "About us" },
        { href: "/careers", label: "Careers" },
        { href: "/brand", label: "Brand Center" },
        { href: "/privacy", label: "Privacy" },
      ]
    },
    {
      title: "Use ClientComm",
      links: [
        { href: "/download/android", label: "Android" },
        { href: "/download/iphone", label: "iPhone" },
        { href: "/download/mac-pc", label: "Mac/PC" },
        { href: "/web", label: "ClientComm Web" },
      ]
    },
    {
      title: "Need help?",
      links: [
        { href: "/contact", label: "Contact Us" },
        { href: "/help", label: "Help Center" },
        { href: "/download", label: "Apps" },
        { href: "/security-advisories", label: "Security Advisories" },
      ]
    },
  ];

  const legalLinks = [
    { href: "/terms", label: "Terms of Service" },
    { href: "/privacy", label: "Privacy Policy" },
    { href: "/sitemap-page", label: "Sitemap" },
  ];

  return (
    <footer className="bg-background border-t border-border/10 py-12 relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_30%,#8F0B0B_0%,transparent_30%)]" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="flex flex-col md:flex-row justify-between gap-8 mb-12">
          <motion.div
            className="flex flex-col gap-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Link href="/" className="flex items-center gap-2 group">
              <motion.div
                animate={{ rotate: [0, 10, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              >
                <MessageSquareText className="h-8 w-8 text-primary group-hover:animate-pulse-glow" />
              </motion.div>
              <span className="text-xl font-semibold">
                <GradientText>ClientComm</GradientText>
              </span>
            </Link>

            <motion.div whileHover={{ x: 5 }} whileTap={{ x: -2 }}>
              <Link href="/download" className="font-medium hover:text-primary inline-flex items-center gap-1 group">
                Download
                <ArrowUpRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
              </Link>
            </motion.div>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {footerLinks.map((section, index) => (
              <motion.div
                key={section.title}
                className="flex flex-col gap-4"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 * index }}
              >
                <h3 className="font-semibold mb-2">{section.title}</h3>
                {section.links.map((link) => (
                  <motion.div
                    key={link.href}
                    whileHover={{ x: 5 }}
                    whileTap={{ x: -2 }}
                  >
                    <Link
                      href={link.href}
                      className={cn(
                        "group inline-flex items-center gap-1",
                        isActive(link.href)
                          ? "text-[#8F0B0B] font-medium"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {link.label}
                      <ArrowUpRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </Link>
                  </motion.div>
                ))}
              </motion.div>
            ))}
          </div>
        </div>

        <motion.div
          className="border-t border-border/10 pt-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.6 }}
        >
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              2025 © <span className="text-primary">ClientComm</span>
            </p>
            <div className="flex items-center gap-4">
              {legalLinks.map((link) => (
                <motion.div
                  key={link.href}
                  whileHover={{ y: -2 }}
                  whileTap={{ y: 0 }}
                >
                  <Link
                    href={link.href}
                    className={cn(
                      "text-sm group inline-flex items-center gap-1",
                      isActive(link.href)
                        ? "text-[#8F0B0B] font-medium"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {link.label}
                    <ArrowUpRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </footer>
  )
}