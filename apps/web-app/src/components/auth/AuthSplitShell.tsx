import React from 'react';
import { Zap } from 'lucide-react';
import EvTaxiLottie from '@/components/auth/EvTaxiLottie';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface AuthSplitShellProps {
  headline: React.ReactNode;
  subtitle: string;
  cardKey?: string;
  cardAnimClass?: string;
  children: React.ReactNode;
}

export function AuthSplitShell({
  headline,
  subtitle,
  cardKey,
  cardAnimClass = 'auth-fade-up',
  children,
}: AuthSplitShellProps) {
  return (
    <div
      className="relative min-h-screen w-full overflow-hidden bg-background text-foreground"
      style={{
        background:
          'radial-gradient(circle at 12% 14%, hsla(214, 95%, 86%, 0.65) 0%, hsla(218, 50%, 97%, 0.45) 42%, transparent 72%), radial-gradient(circle at 88% 86%, hsla(214, 95%, 88%, 0.58) 0%, hsla(218, 50%, 97%, 0.35) 42%, transparent 72%), hsl(218 50% 97%)',
      }}
    >
      <div className="relative z-10 mx-auto grid min-h-screen max-w-[1360px] grid-cols-1 items-center gap-8 px-5 py-8 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:px-10 xl:gap-14">
        {/* Left Editorial Showcase (7 of 12 columns) with staggered text & image fade-in */}
        <section
          aria-label="BUKTRAMCO Electric Taxi overview"
          className="hidden flex-col items-start lg:col-span-7 lg:flex"
        >
          <div className="auth-fade-up flex items-center gap-3" style={{ animationDelay: '0ms' }}>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Zap size={18} fill="currentColor" />
            </div>
            <span className="text-[19px] font-semibold tracking-[-0.02em] text-foreground">
              BUKTRAMCO
            </span>
          </div>

          <h1
            className="auth-fade-up mt-8 text-[38px] font-bold leading-[1.15] tracking-[-0.025em] text-foreground xl:text-[42px]"
            style={{ animationDelay: '90ms' }}
          >
            {headline}
          </h1>

          <p
            className="auth-fade-up mt-3.5 max-w-[48ch] text-[15.5px] leading-[1.6] text-muted-foreground"
            style={{ animationDelay: '170ms' }}
          >
            {subtitle}
          </p>

          <div
            className="auth-image-in mt-2 w-full max-w-[720px]"
            style={{ animationDelay: '240ms' }}
          >
            <EvTaxiLottie />
          </div>
        </section>

        {/* Right Floating shadcn Card (5 of 12 columns) with 3D flip on form switch */}
        <div className="w-full lg:col-span-5" style={{ perspective: '1200px' }}>
          <Card
            key={cardKey}
            className={cn(
              'mx-auto w-full max-w-[430px] rounded-2xl border-border bg-card shadow-[0_24px_60px_-16px_hsla(221,50%,9%,0.12),0_4px_16px_-4px_hsla(221,83%,53%,0.07)]',
              cardAnimClass,
            )}
            style={cardAnimClass === 'auth-fade-up' ? { animationDelay: '160ms' } : undefined}
          >
            <CardContent className="p-7 sm:p-8">
              {/* Compact Brand + Animation on Mobile & Tablet */}
              <div className="mb-6 space-y-3 lg:hidden">
                <div className="auth-fade-up flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <Zap size={16} fill="currentColor" />
                  </div>
                  <span className="text-[17px] font-semibold tracking-[-0.02em] text-foreground">
                    BUKTRAMCO
                  </span>
                </div>
                <div className="auth-image-in" style={{ animationDelay: '120ms' }}>
                  <EvTaxiLottie />
                </div>
              </div>

              {children}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
