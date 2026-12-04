import { AuthGate } from "@/features/auth/auth-gate"
import { OnboardingShell } from "@/features/onboarding/onboarding-shell"

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <OnboardingShell>{children}</OnboardingShell>
    </AuthGate>
  )
}
