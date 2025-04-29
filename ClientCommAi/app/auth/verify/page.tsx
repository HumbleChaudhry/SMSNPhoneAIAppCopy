'use client'

import { useSearchParams } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircle, Mail } from 'lucide-react'
import Link from 'next/link'

export default function VerifyPage() {
  const searchParams = useSearchParams()
  const email = searchParams.get('email') || ''

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8 text-center">
        <div className="flex flex-col items-center mb-8">
          <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <Mail className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold">Check your email</h1>
          <p className="text-muted-foreground mt-2">
            We've sent a verification link to <span className="font-medium">{email}</span>
          </p>
        </div>

        <div className="space-y-4">
          <div className="bg-secondary/30 p-4 rounded-lg">
            <div className="flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-primary mt-0.5" />
              <div className="text-left">
                <p className="font-medium">Click the link in your email</p>
                <p className="text-sm text-muted-foreground">
                  The link will take you back to ClientComm to complete your account setup
                </p>
              </div>
            </div>
          </div>

          <p className="text-sm text-muted-foreground">
            Didn't receive an email? Check your spam folder or{' '}
            <Link href="/signup" className="text-primary hover:underline">
              try again with a different email
            </Link>
          </p>

          <Button asChild className="w-full mt-4">
            <Link href="/login">Back to Login</Link>
          </Button>
        </div>
      </Card>
    </div>
  )
}
