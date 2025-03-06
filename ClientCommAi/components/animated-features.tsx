"use client"

import { motion } from "framer-motion"
import { MessageSquare, BarChart2, Zap, Users, Shield, Clock } from "lucide-react"

const features = [
  {
    icon: MessageSquare,
    title: "Smart Conversations",
    description: "AI-powered chat that understands context and drives engagement"
  },
  {
    icon: BarChart2,
    title: "Deep Analytics",
    description: "Real-time insights into customer behavior and trends"
  },
  {
    icon: Zap,
    title: "Quick Integration",
    description: "Set up in minutes with our no-code integration tools"
  },
  {
    icon: Users,
    title: "Team Collaboration",
    description: "Seamless workflow for your entire team"
  },
  {
    icon: Shield,
    title: "Enterprise Security",
    description: "Bank-grade security for your sensitive data"
  },
  {
    icon: Clock,
    title: "24/7 Support",
    description: "Round-the-clock assistance whenever you need it"
  }
]

export function AnimatedFeatures() {
  return (
    <div className="grid md:grid-cols-3 gap-8">
      {features.map((feature, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: index * 0.1 }}
          className="relative group"
        >
          <div className="rounded-xl bg-secondary/50 p-6 transition-all duration-300 hover:shadow-lg">
            <div className="mb-4 p-2 rounded-lg bg-primary/10 w-fit">
              <feature.icon className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
            <p className="text-muted-foreground">{feature.description}</p>
          </div>
        </motion.div>
      ))}
    </div>
  )
} 