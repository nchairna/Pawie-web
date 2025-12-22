import { Button } from '@/components/ui'
import { Logo } from '@/components/ui'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background flex items-center">
      <div className="pl-12 sm:pl-16 lg:pl-16">
        <div className="flex flex-col items-start space-y-8">
          {/* Logo */}
          <Logo width={150} height={64} />

          {/* CTA Buttons */}
          <div className="flex gap-4">
            {/* Sign Up - Black background, white text */}
            <Button variant="primary" href="/register">
              Sign Up
            </Button>

            {/* Sign In - Black border, black text, white/transparent background */}
            <Button variant="outline" href="/login">
              Sign In
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

