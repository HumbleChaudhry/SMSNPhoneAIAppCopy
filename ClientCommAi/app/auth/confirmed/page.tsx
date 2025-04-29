'use client'

import { useEffect, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircle, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'

export default function EmailConfirmedPage() {
  const [countdown, setCountdown] = useState(5)
  const router = useRouter()

  // Auto-redirect after countdown
  useEffect(() => {
    if (countdown <= 0) {
      router.push('/login')
      return
    }

    const timer = setTimeout(() => {
      setCountdown(countdown - 1)
    }, 1000)

    return () => clearTimeout(timer)
  }, [countdown, router])

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="w-full max-w-md p-8 text-center">
          <div className="flex flex-col items-center mb-8">
            <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <h1 className="text-2xl font-bold">Email Confirmed!</h1>
            <p className="text-muted-foreground mt-2 max-w-sm">
              Your email has been successfully verified. You can now access all features of ClientComm.
            </p>
          </div>

          <div className="space-y-6">
            <div className="bg-secondary/30 p-4 rounded-lg">
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-[#8F0B0B] mt-0.5" />
                <div className="text-left">
                  <p className="font-medium">Account activated</p>
                  <p className="text-sm text-muted-foreground">
                    Your account is now fully activated and ready to use
                  </p>
                </div>
              </div>
            </div>

            <Button 
              asChild 
              className="w-full bg-[#8F0B0B] hover:bg-[#7a0909]"
            >
              <Link href="/login" className="flex items-center justify-center gap-2">
                Continue to Login
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>

            <p className="text-sm text-muted-foreground">
              Redirecting in {countdown} seconds...
            </p>
          </div>
        </Card>
      </motion.div>
    </div>
  )
}
