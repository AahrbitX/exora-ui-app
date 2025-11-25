"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { plansApi } from "../../lib/api/plans-api"
import { userSessionService } from "../../lib/services/userSession"

interface SubscriptionGuardProps {
  children: React.ReactNode
  redirectTo?: string
}

export function SubscriptionGuard({ children, redirectTo = "/" }: SubscriptionGuardProps) {
  const [loading, setLoading] = useState(true)
  const [hasAccess, setHasAccess] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const checkSubscription = async () => {
      const user = userSessionService.getCurrentUser()
      if (!user?.id) {
        router.push("/login")
        return
      }

      try {
        const resp = await plansApi.getUserSubscription(user.id)
        if (!resp.success || !resp.data?.subscription_id) {
          // No subscription - redirect to pricing
          router.push(redirectTo)
          return
        }

        const status = resp.data.status?.toLowerCase()
        if (status !== "active") {
          // Subscription inactive/expired - redirect to pricing
          router.push(redirectTo)
          return
        }

        // Has active subscription
        setHasAccess(true)
      } catch (error) {
        console.error("Subscription check failed:", error)
        router.push(redirectTo)
      } finally {
        setLoading(false)
      }
    }

    checkSubscription()
  }, [router, redirectTo])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-black text-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#a78bfa] mx-auto mb-4"></div>
          <p className="text-white/60">Checking subscription...</p>
        </div>
      </div>
    )
  }

  if (!hasAccess) {
    return null // Redirecting...
  }

  return <>{children}</>
}

