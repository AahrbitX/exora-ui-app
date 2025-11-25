"use client"

import * as React from "react"
import { Button } from "./ui/button"
import { userApi, ApiError } from "../lib/api/user-api"
import { useRouter } from "next/navigation"
import { userSessionService } from "../lib/services/userSession"

interface GoogleSSOButtonProps {
  className?: string
  onSuccess?: (userData?: any) => void // If provided, won't redirect (for payment flow)
  onError?: (error: string) => void
  onGoogleUserInfo?: (googleUserInfo: any) => void
}

interface GoogleUserInfo {
  email: string
  name: string
  google_id: string
  picture?: string
}

export default function GoogleSSOButton({ 
  className, 
  onSuccess, 
  onError,
  onGoogleUserInfo
}: GoogleSSOButtonProps) {
  const router = useRouter()
  const [loading, setLoading] = React.useState(false)

  const handleGoogleLogin = async () => {
    setLoading(true)
    
    try {
      // Step 1: Get Google auth URL
      const authData = await userApi.initiateGoogleAuth()
      
      // Step 2: Open Google OAuth popup
      const popup = window.open(
        authData.auth_url,
        'google-auth',
        'width=500,height=600,scrollbars=yes,resizable=yes'
      )

      if (!popup) {
        throw new Error('Popup blocked. Please allow popups for this site.')
      }

      // Step 3: Listen for popup completion
      const checkClosed = setInterval(() => {
        if (popup.closed) {
          clearInterval(checkClosed)
          setLoading(false)
        }
      }, 1000)

      // Step 4: Listen for message from popup
      const messageHandler = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return
        
        if (event.data.type === 'GOOGLE_AUTH_SUCCESS') {
          clearInterval(checkClosed)
          popup.close()
          window.removeEventListener('message', messageHandler)
          
          const { code, state } = event.data
          
          // Step 5: Handle callback
          userApi.handleGoogleCallback({ code, state })
            .then(async (response) => {
              if (response.success) {
                if (response.data.redirect_to_onboarding) {
                  // Store Google user info and redirect to onboarding
                  localStorage.setItem("scholarship-agent:google-user", JSON.stringify({
                    google_user_info: response.data.google_user_info,
                    access_token: response.data.access_token,
                    timestamp: new Date().toISOString()
                  }))
                  
                  setLoading(false)
                  router.push("/onboarding")
                  return
                } else {
                  // Existing user - login directly
                  // Transform backend response to match expected User interface
                  const userData = {
                    id: response.data.user_id,
                    email: response.data.email,
                    org_id: response.data.org_id,
                    role: response.data.role,
                    full_name: response.data.full_name,
                    access_token: response.data.access_token,
                    refresh_token: response.data.refresh_token,
                    expires_in: response.data.expires_in,
                    token_type: response.data.token_type
                  }
                  
                  // Store user session using userSessionService (manages state globally)
                  // Set authMethod to 'google' for tracking
                  // TokenManager.setTokens is now called synchronously inside setCurrentUser
                  userSessionService.setCurrentUser({
                    ...userData,
                    authMethod: 'google'
                  })
                  
                  // Dispatch event for navbar/components to update
                  window.dispatchEvent(new Event('auth-change'))
                  
                  // Clear loading state
                  setLoading(false)
                  
                  // Call onSuccess callback if provided (for payment flow - no redirect)
                  if (typeof onSuccess === 'function') {
                    onSuccess(response.data)
                    return // Exit early - no redirect
                  }
                  
                  // Default behavior: redirect to dashboard (only if no onSuccess callback)
                  router.push("/dashboard")
                }
              } else {
                setLoading(false)
              }
            })
            .catch((err) => {
              if (err instanceof ApiError) {
                onError?.(err.message)
              } else {
                onError?.("Google authentication failed")
              }
              setLoading(false)
            })
        } else if (event.data.type === 'GOOGLE_AUTH_ERROR') {
          clearInterval(checkClosed)
          popup.close()
          window.removeEventListener('message', messageHandler)
          onError?.(event.data.error || 'Google authentication failed')
          setLoading(false)
        }
      }

      window.addEventListener('message', messageHandler)

    } catch (err) {
      setLoading(false)
      if (err instanceof ApiError) {
        onError?.(err.message)
      } else {
        onError?.("Failed to initiate Google authentication")
      }
    }
  }

  return (
    <Button
      type="button"
      onClick={handleGoogleLogin}
      disabled={loading}
      className={`w-full bg-white text-gray-900 hover:bg-gray-50 border border-gray-300 transition-all h-11 font-medium text-sm rounded-lg ${className}`}
    >
      {loading ? (
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
          <span>Signing in with Google...</span>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <GoogleIcon className="w-5 h-5" />
          <span>Continue with Google</span>
        </div>
      )}
    </Button>
  )
}

function GoogleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" {...props}>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  )
}
