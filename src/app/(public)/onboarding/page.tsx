"use client"

import { useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import { userApi, ApiError } from "../../../lib/api/user-api"
import { userSessionService } from "../../../lib/services/userSession"

type BasicInfo = {
  email: string
  password: string
  confirmPassword: string
  fullName: string
  phone?: string
  orgName?: string
  isGoogleAuth?: boolean
}

export default function OnboardingPage() {
  const router = useRouter()
  const [basic, setBasic] = useState<BasicInfo>({ email: "", password: "", confirmPassword: "", fullName: "" })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [googleUserInfo, setGoogleUserInfo] = useState<any>(null)
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null)
  const [isGoogleAuth, setIsGoogleAuth] = useState(false)

  // Password validation
  const validatePassword = (password: string) => {
    const minLength = 8
    const hasUpperCase = /[A-Z]/.test(password)
    const hasLowerCase = /[a-z]/.test(password)
    const hasNumbers = /\d/.test(password)
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password)
    
    return {
      isValid: password.length >= minLength && hasUpperCase && hasLowerCase && hasNumbers,
      minLength: password.length >= minLength,
      hasUpperCase,
      hasLowerCase,
      hasNumbers,
      hasSpecialChar
    }
  }

  const passwordValidation = validatePassword(basic.password)
  const passwordsMatch = basic.password === basic.confirmPassword

  // Check for Google user info on component mount
  useEffect(() => {
    const googleUserData = localStorage.getItem("scholarship-agent:google-user")
    if (googleUserData) {
      try {
        const parsed = JSON.parse(googleUserData)
        setGoogleUserInfo(parsed.google_user_info)
        setGoogleAccessToken(parsed.access_token)
        setIsGoogleAuth(true)
        
        // Pre-fill form with Google user data
        setBasic({
          email: parsed.google_user_info.email,
          password: "", // No password for Google auth
          confirmPassword: "", // No password for Google auth
          fullName: parsed.google_user_info.name,
          orgName: ""
        })
        
        // Clear the Google user data from localStorage
        localStorage.removeItem("scholarship-agent:google-user")
      } catch (err) {
        console.error("Failed to parse Google user data:", err)
      }
    }
  }, [])

  const handleRegistration = async () => {
    if (isGoogleAuth) {
      // Handle Google SSO completion
      await handleGoogleOnboardingCompletion()
      return
    }

    // Validate required fields
    if (!basic.email || !basic.password || !basic.fullName || !basic.orgName) {
      setError("Please fill in all required fields")
      return
    }

    if (!passwordValidation.isValid) {
      setError("Password must be at least 8 characters with uppercase, lowercase, and numbers")
      return
    }

    if (!passwordsMatch) {
      setError("Passwords do not match")
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: basic.email,
          password: basic.password,
          name: basic.fullName,
          org_name: basic.orgName || "Personal Organization"
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || 'Registration failed')
      }

      const result = await response.json()

      // Store user data using session service
      userSessionService.setUserSession({
        user: {
          id: result.data.user_id,
          email: result.data.email,
          org_id: result.data.org_id,
          role: result.data.role,
          full_name: result.data.full_name
        },
        loginTime: new Date().toISOString(),
        authMethod: 'manual'
      })
      
      router.push("/dashboard")
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError("Registration failed. Please try again.")
      }
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleOnboardingCompletion = async () => {
    if (!googleUserInfo) {
      setError("Google user info not found")
      return
    }

    if (!googleAccessToken) {
      setError("Google access token not found")
      return
    }

    // Validate required fields for Google auth
    if (!basic.orgName?.trim()) {
      setError("Organization name is required")
      return
    }

    if (!basic.password) {
      setError("Password is required")
      return
    }

    if (!passwordValidation.isValid) {
      setError("Password must be at least 8 characters with uppercase, lowercase, and numbers")
      return
    }

    if (!passwordsMatch) {
      setError("Passwords do not match")
      return
    }

    setLoading(true)
    setError(null)

    try {
      console.log("Sending Google onboarding completion request:", {
        org_name: basic.orgName.trim(),
        google_user_info: googleUserInfo,
        access_token: googleAccessToken ? "***" + googleAccessToken.slice(-4) : "MISSING",
        onboarding_data: {
          phone: basic.phone
        }
      })

      const response = await userApi.completeGoogleOnboarding({
        org_name: basic.orgName.trim(),
        google_user_info: googleUserInfo,
        access_token: googleAccessToken,
        onboarding_data: {
          phone: basic.phone,
          password: basic.password  // Include password in onboarding data
        }
      })

      if (response.success) {
        // Store user data
        localStorage.setItem("scholarship-agent:user", JSON.stringify({
          user: response.data.user,
          organisation: response.data.organisation,
          subscription: response.data.subscription,
          loginTime: new Date().toISOString(),
          authMethod: 'google'
        }))
        
        router.push("/dashboard")
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError("Failed to complete onboarding")
      }
    } finally {
      setLoading(false)
    }
  }

  const back = () => {
    router.back()
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#120022] via-[#000000] to-[#11001f] text-white relative overflow-hidden flex items-center justify-center p-6 z-10">
      {/* Background gradient */}
      <div className="absolute inset-0 flex items-center justify-center -z-10">
        <svg
          width="1200"
          height="600"
          viewBox="0 0 1200 600"
          fill="none"
          className="w-[1200px] h-[600px] rounded-3xl"
          style={{ filter: "blur(80px)", opacity: 0.6 }}
        >
          <defs>
            <linearGradient id="wave-gradient" x1="0" y1="0" x2="1200" y2="600" gradientUnits="userSpaceOnUse">
              <stop stopColor="#a78bfa" />
              <stop offset="0.5" stopColor="#7c3aed" />
              <stop offset="1" stopColor="#3b0764" />
            </linearGradient>
          </defs>
          <path
            d="M0,400 Q300,300 600,400 T1200,400 V600 H0 Z"
            fill="url(#wave-gradient)"
          />
        </svg>
      </div>

      <div className="w-full max-w-2xl rounded-2xl border border-[#2f2f2f] bg-gradient-to-br from-[#2f2f2f]/80 to-[#2f2f2f]/80 p-8 relative z-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white mb-2">
            {isGoogleAuth ? "Complete your profile" : "Create your account"}
          </h1>
          <p className="text-white/60">
            {isGoogleAuth 
              ? "Add your organization details to get started" 
              : "Set up your organization and user profile"
            }
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* Form */}
        <section className="grid gap-5 md:grid-cols-2">
          {/* Email */}
          <label className="grid gap-2">
            <span className="text-sm text-white/70">Email address *</span>
            <input
              className="h-11 rounded-lg border border-[#a78bfa]/20 bg-white/5 px-4 text-white placeholder:text-white/40 focus:bg-white/10 focus:outline-none transition-all"
              type="email"
              value={basic.email}
              onChange={(e) => setBasic({ ...basic, email: e.target.value })}
              placeholder="you@example.com"
              required
              disabled={isGoogleAuth} // Disable for Google auth users
            />
          </label>

          {/* Password */}
          <label className="grid gap-2">
            <span className="text-sm text-white/70">Password *</span>
              <div className="relative">
                <input
                  className="h-11 rounded-lg border border-[#a78bfa]/20 bg-white/5 px-4 pr-12 text-white placeholder:text-white/40 focus:bg-white/10 focus:outline-none transition-all w-full"
                  type={showPassword ? "text" : "password"}
                  value={basic.password}
                  onChange={(e) => setBasic({ ...basic, password: e.target.value })}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/60 hover:text-white transition-colors"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
              
              {/* Password validation indicators */}
              {basic.password && (
                <div className="mt-2 space-y-1">
                  <div className={`text-xs flex items-center gap-2 ${passwordValidation.minLength ? 'text-green-400' : 'text-red-400'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${passwordValidation.minLength ? 'bg-green-400' : 'bg-red-400'}`}></span>
                    At least 8 characters
                  </div>
                  <div className={`text-xs flex items-center gap-2 ${passwordValidation.hasUpperCase ? 'text-green-400' : 'text-red-400'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${passwordValidation.hasUpperCase ? 'bg-green-400' : 'bg-red-400'}`}></span>
                    One uppercase letter
                  </div>
                  <div className={`text-xs flex items-center gap-2 ${passwordValidation.hasLowerCase ? 'text-green-400' : 'text-red-400'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${passwordValidation.hasLowerCase ? 'bg-green-400' : 'bg-red-400'}`}></span>
                    One lowercase letter
                  </div>
                  <div className={`text-xs flex items-center gap-2 ${passwordValidation.hasNumbers ? 'text-green-400' : 'text-red-400'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${passwordValidation.hasNumbers ? 'bg-green-400' : 'bg-red-400'}`}></span>
                    One number
                  </div>
                </div>
              )}
          </label>

          {/* Confirm Password */}
          <label className="grid gap-2">
            <span className="text-sm text-white/70">Confirm Password *</span>
              <div className="relative">
                <input
                  className={`h-11 rounded-lg border px-4 pr-12 text-white placeholder:text-white/40 focus:bg-white/10 focus:outline-none transition-all w-full ${
                    basic.confirmPassword && !passwordsMatch 
                      ? 'border-red-500/50 bg-red-500/5' 
                      : 'border-[#a78bfa]/20 bg-white/5'
                  }`}
                  type={showConfirmPassword ? "text" : "password"}
                  value={basic.confirmPassword}
                  onChange={(e) => setBasic({ ...basic, confirmPassword: e.target.value })}
                  placeholder="Confirm your password"
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/60 hover:text-white transition-colors"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
              
              {/* Password match indicator */}
              {basic.confirmPassword && (
                <div className={`text-xs flex items-center gap-2 ${passwordsMatch ? 'text-green-400' : 'text-red-400'}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${passwordsMatch ? 'bg-green-400' : 'bg-red-400'}`}></span>
                  {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
                </div>
              )}
            </label>

          {/* Full Name */}
          <label className="grid gap-2">
            <span className="text-sm text-white/70">Full name *</span>
            <input
              className="h-11 rounded-lg border border-[#a78bfa]/20 bg-white/5 px-4 text-white placeholder:text-white/40 focus:border-[#a78bfa]/40 focus:bg-white/10 focus:outline-none transition-all"
              value={basic.fullName}
              onChange={(e) => setBasic({ ...basic, fullName: e.target.value })}
              placeholder="Your name"
              required
            />
          </label>

          {/* Phone */}
          <label className="grid gap-2">
            <span className="text-sm text-white/70">Phone number</span>
            <input
              className="h-11 rounded-lg border border-[#a78bfa]/20 bg-white/5 px-4 text-white placeholder:text-white/40 focus:bg-white/10 focus:outline-none transition-all"
              value={basic.phone || ""}
              onChange={(e) => setBasic({ ...basic, phone: e.target.value })}
              placeholder="+1 555 000 0000"
            />
          </label>

          {/* Organization Name */}
          <label className="md:col-span-2 grid gap-2">
            <span className="text-sm text-white/70">Organization Name *</span>
            <input
              className="h-11 rounded-lg border border-[#a78bfa]/20 bg-white/5 px-4 text-white placeholder:text-white/40 focus:bg-white/10 focus:outline-none transition-all"
              value={basic.orgName || ""}
              onChange={(e) => setBasic({ ...basic, orgName: e.target.value })}
              placeholder="Enter your organization name"
              required
            />
          </label>
          
        </section>

        {/* Action Buttons */}
        <div className="mt-8 flex items-center justify-between">
          <button
            onClick={back}
            className="h-11 px-6 rounded-lg border border-[#a78bfa]/30 text-white hover:bg-white/5 disabled:opacity-50 transition-all"
            disabled={loading}
          >
            Back
          </button>
          
          <button 
            onClick={handleRegistration} 
            className="h-11 px-8 rounded-lg bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] text-white font-medium hover:from-[#c4b5fd] hover:to-[#a78bfa] disabled:opacity-50 transition-all shadow-lg shadow-[#7c3aed]/30"
            disabled={loading}
          >
            {loading ? "Creating..." : (isGoogleAuth ? "Create Organization" : "Create Account")}
          </button>
        </div>
      </div>
    </main>
  )
}