"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "../components/ui/button"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"
import { Checkbox } from "../components/ui/checkbox"
import { cn } from "../lib/utils"
import { userApi, ApiError } from "../lib/api/user-api"
import { userSessionService } from "../lib/services/userSession"
import GoogleSSOButton from "./google-sso-button"

interface LoginFormProps {
  className?: string
  onSuccess?: () => void // Optional callback - if provided, won't redirect
}

export default function LoginForm({ className, onSuccess }: LoginFormProps) {
  const router = useRouter()
  const [showPassword, setShowPassword] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const formData = new FormData(e.currentTarget)
    const email = formData.get('email') as string
    const password = formData.get('password') as string

    try {
      const result = await userApi.login({
        email,
        password,
      })

      // Store user session using userSessionService (manages state globally)
      userSessionService.setCurrentUser(result.data)
      
      // Dispatch event for navbar/components to update
      window.dispatchEvent(new Event('auth-change'))
      
      // If onSuccess callback provided, use it and skip redirect
      if (typeof onSuccess === 'function') {
        onSuccess()
        // Explicitly prevent any navigation when callback is provided
        return
      }
      
      // Only redirect if no onSuccess callback (default login page behavior)
      router.push("/dashboard")
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.statusCode === 401) {
          setError("Invalid email or password")
        } else {
          setError(err.message)
        }
      } else {
        setError("Login failed. Please try again.")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className={cn("space-y-4", className)}>
      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
          {error}
        </div>
      )}
      
      {/* Email */}
      <div className="space-y-1.5">
        <Label htmlFor="email" className="text-xs text-white/60 font-normal">Your email</Label>
        <Input 
          id="email" 
          name="email" 
          type="email" 
          autoComplete="email" 
          required 
          placeholder="you@example.com"
          className="bg-white/5 border-white/50 text-white placeholder:text-white/40 transition-all h-11 focus:outline-none focus:ring-none outline-none"
        />
      </div>

      {/* Password */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="password" className="text-xs text-white/60 font-normal">Password</Label>
          <Link href="#" className="text-xs text-white/60 hover:text-white/80 transition-colors">
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="••••••••"
            className="bg-white/5 border-white/50 text-white placeholder:text-white/40 transition-all h-11 pr-10 focus:outline-none focus:ring-0 outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className="absolute inset-y-0 right-2 inline-flex items-center rounded-md p-2 text-white/50 hover:text-white/80 transition-colors"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
          </button>
        </div>
      </div>

      {/* Remember me */}
      <div className="flex items-center justify-between pt-1">
        <label className="flex items-center gap-2 text-xs text-white/60 cursor-pointer">
          <Checkbox id="remember" className="border-white/20 data-[state=checked]:bg-white/20 data-[state=checked]:border-white/30" />
          <span>Remember me</span>
        </label>
      </div>

      {/* Submit */}
      <Button 
        type="submit" 
        className="w-full bg-[#ffffff] text-black hover:bg-[#ffffff] transition-all h-11 font-medium text-sm rounded-lg mt-6" 
        disabled={loading}
      >
        {loading ? "Signing in…" : "Sign in"}
      </Button>

      {/* Google SSO Button */}
      <div className="relative mt-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-white/20" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-black px-2 text-white/60">Or continue with</span>
        </div>
      </div>

      <GoogleSSOButton 
        onSuccess={onSuccess ? () => {
          // If onSuccess prop is provided to LoginForm, pass it through to GoogleSSOButton
          // This allows payment flow to intercept Google auth too
          onSuccess()
        } : undefined}
        onError={(error) => {
          setError(error)
        }}
      />

    </form>
  )
}

function EyeIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

function EyeOffIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <path d="M3 3l18 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M10.6 5.2A11.6 11.6 0 0 1 12 5c6.5 0 10 7 10 7a18.5 18.5 0 0 1-4.1 4.9M6.2 8.3A18.9 18.9 0 0 0 2 12s3.5 7 10 7c1.3 0 2.5-.3 3.6-.8"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  )
}