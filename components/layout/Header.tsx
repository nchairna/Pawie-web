import Link from 'next/link'
import { Logo } from '@/components/ui/Logo'
import { Container } from '@/components/ui/Container'

export function Header() {
  return (
    <header className="border-b border-border bg-background">
      <Container>
        <div className="flex items-center justify-between h-16">
          <Logo />
          <nav className="flex items-center gap-6">
            <Link
              href="/shop"
              className="text-sm font-medium text-foreground hover:text-gray-600 transition-colors"
            >
              Shop
            </Link>
            <Link
              href="/login"
              className="text-sm font-medium text-foreground hover:text-gray-600 transition-colors"
            >
              Login
            </Link>
          </nav>
        </div>
      </Container>
    </header>
  )
}


