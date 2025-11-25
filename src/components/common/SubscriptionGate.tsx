"use client"

import React from "react"
import { userSessionService } from "../../lib/services/userSession"
import { useSubscription } from "../../lib/hooks/useSubscription"

type Props = {
  children: React.ReactNode
  allowed?: boolean // if true, bypasses gate (e.g., overview/settings)
}

export default function SubscriptionGate({ children, allowed }: Props) {
  const user = userSessionService.getCurrentUser()
  const { loading, isActive } = useSubscription(user?.id)

  if (allowed) return <>{children}</>
  // Block page render until we know the subscription status
  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 text-white">
        <div className="text-center">
          <div className="animate-pulse text-white/80 mb-2">Loading Dashboard...</div>
          <div className="h-1.5 w-40 bg-white/10 rounded">
            <div className="h-1.5 w-1/2 bg-white/40 rounded animate-pulse"></div>
          </div>
        </div>
      </div>
    )
  }
  if (isActive) return <>{children}</>

  return (
    <div className="relative">
      {/* Block all interactions with underlying content */}
      <div className="opacity-30 pointer-events-none select-none">
        {children}
      </div>
      {/* Non-closable full-screen overlay */}
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
        <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#121212] p-6 text-white shadow-xl">
          <div className="text-lg font-semibold mb-2">Subscription required</div>
          <p className="text-white/70 text-sm mb-6">Your account doesn’t have an active subscription. To continue using the dashboard, please choose a plan.</p>
          <div className="flex gap-3 justify-end">
            <a href="/Pricing" className="inline-flex px-4 py-2 rounded-lg bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] text-white font-medium">Go to Pricing</a>
          </div>
        </div>
      </div>
    </div>
  )
}


