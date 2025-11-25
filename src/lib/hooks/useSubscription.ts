"use client"

import React from "react"
import { TokenManager } from "../utils/tokenManager"
import type { UserSubscription } from "../api/plans-api"
// Use same pattern as other API modules
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export function useSubscription(userId?: string) {
  const [loading, setLoading] = React.useState(false)
  const [isActive, setIsActive] = React.useState<boolean | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [subscription, setSubscription] = React.useState<UserSubscription | null>(null)

  const fetchStatus = React.useCallback(async () => {
    if (!userId) return
    try {
      setLoading(true)
      setError(null)
      const auth = TokenManager.getAuthorizationHeader()
      const resp = await fetch(`${API_BASE_URL}/user-subscription/${userId}`, {
        headers: {
          ...(auth ? { Authorization: auth } : {}),
        },
      })
      if (!resp.ok) {
        setIsActive(false)
        setSubscription(null)
        return
      }
      const json = await resp.json()
      // API may respond as { success, data: {...} } or plain object
      const payload = json?.data ?? json
      const status = String(payload?.status ?? (payload?.plan?.id ? "active" : "inactive")).toLowerCase()
      setIsActive(status === "active")
      
      // Store full subscription data including expiration fields
      setSubscription(payload as UserSubscription)
    } catch (e:any) {
      setError(e?.message || "Failed to load subscription")
      setIsActive(false)
      setSubscription(null)
    } finally {
      setLoading(false)
    }
  }, [userId])

  React.useEffect(() => {
    // Initial fetch
    fetchStatus()
    
    // Listen for subscription refresh events (e.g., after payment)
    const handleRefresh = () => {
      fetchStatus()
    }
    
    // Only check on focus/visibility change if NOT subscribed (to detect when they subscribe)
    // If subscribed, only refresh on explicit events, not on focus/visibility
    const onFocus = () => {
      if (isActive === false) {
        fetchStatus()
      }
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible' && isActive === false) {
        fetchStatus()
      }
    }
    
    if (typeof window !== 'undefined') {
      // Listen for custom refresh events (e.g., after payment)
      window.addEventListener('refresh-subscription', handleRefresh)
      
      // Only add focus/visibility listeners if NOT subscribed
      if (isActive === false) {
        window.addEventListener('focus', onFocus)
        document.addEventListener('visibilitychange', onVisible)
      }
    }
    
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('refresh-subscription', handleRefresh)
        window.removeEventListener('focus', onFocus)
        document.removeEventListener('visibilitychange', onVisible)
      }
    }
  }, [fetchStatus, isActive])

  // Separate effect: only poll when NOT subscribed
  // Reduced polling frequency to every 30 seconds (was 15s) to reduce server load
  React.useEffect(() => {
    if (typeof window === 'undefined' || isActive === true) return
    
    // User is not subscribed - poll to detect when they subscribe
    // Check every 30 seconds instead of 15 to reduce unnecessary requests
    const interval = setInterval(() => {
      fetchStatus()
    }, 30000)  // 30 seconds
    
    return () => {
      clearInterval(interval)
    }
  }, [isActive, fetchStatus])

  return { 
    loading, 
    isActive, 
    error, 
    subscription,
    refresh: fetchStatus 
  }
}


