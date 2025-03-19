import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function DownloadPage() {
  return (
    <div className="min-h-screen bg-background pt-32">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl font-bold mb-8 text-center">Download ClientComm</h1>
          
          <div className="grid md:grid-cols-3 gap-8 mb-16">
            {/* Android */}
            <div className="flex flex-col items-center p-6 border border-border/40 rounded-xl">
              <div className="h-24 w-24 bg-muted rounded-full flex items-center justify-center mb-6">
                <p className="text-muted-foreground">Android icon</p>
              </div>
              <h2 className="text-xl font-semibold mb-4">Android</h2>
              <Button className="w-full" asChild>
                <Link href="/download/android">Download</Link>
              </Button>
            </div>
            
            {/* iPhone */}
            <div className="flex flex-col items-center p-6 border border-border/40 rounded-xl">
              <div className="h-24 w-24 bg-muted rounded-full flex items-center justify-center mb-6">
                <p className="text-muted-foreground">iPhone icon</p>
              </div>
              <h2 className="text-xl font-semibold mb-4">iPhone</h2>
              <Button className="w-full" asChild>
                <Link href="/download/iphone">Download</Link>
              </Button>
            </div>
            
            {/* Desktop */}
            <div className="flex flex-col items-center p-6 border border-border/40 rounded-xl">
              <div className="h-24 w-24 bg-muted rounded-full flex items-center justify-center mb-6">
                <p className="text-muted-foreground">Desktop icon</p>
              </div>
              <h2 className="text-xl font-semibold mb-4">Mac/PC</h2>
              <Button className="w-full" asChild>
                <Link href="/download/desktop">Download</Link>
              </Button>
            </div>
          </div>
          
          <div className="text-center">
            <h2 className="text-2xl font-semibold mb-4">Need help?</h2>
            <p className="text-muted-foreground mb-6">
              We're here to assist you with any questions or issues you may have.
            </p>
            <Button variant="outline" asChild>
              <Link href="/help">Visit our Help Center</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
} 