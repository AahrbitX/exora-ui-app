"use client"
import type React from "react"
import Link from "next/link"
import { cn } from "../../../lib/utils"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../components/ui/card"
import { Separator } from "../../../components/ui/separator"
import LoginForm from "../../../components/login-form"

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-[#120022] via-[#000000] to-[#11001f] text-white relative overflow-hidden flex items-center justify-center z-10">
      {/* Back button */}
      <Link 
        href="/"
        className="absolute top-4 left-4 flex items-center gap-1.5 text-white/80 hover:text-white transition-colors text-sm z-20"
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back
      </Link>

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


      {/* Center content */}
      <div className="relative z-10 w-full max-w-[420px] px-6">

        
        <div className="text-center space-y-6">
          {/* Logo/Icon */}
          <div className="flex justify-center mb-4">
            <div className="w-14 h-14 rounded-full border-2  border-[#484848] flex items-center justify-center">
              <span className="tracking-wide font-bold text-[#ffffff] text-4xl">Ξ</span>
            </div>
          </div>

          {/* Heading */}
          <div className="space-y-1.5">
            <h1 className="text-[28px] font-semibold text-white leading-tight tracking-tight">
              Yooo, welcome back!
            </h1>
            <p className="text-[13px] text-white/60">
              First time here?{" "}
              <Link href="/onboarding" className="text-white/90 hover:text-white transition-colors underline">
                Sign up for free
              </Link>
            </p>
          </div>

          {/* Login Form */}
          <div className="space-y-3.5 pt-2">
            <LoginForm />
            
            {/* Terms */}
            <p className="text-[11px] text-white/40 pt-3 leading-relaxed">
              We acknowledge that you read, and agree, to our{" "}
              <Link href="/terms" className="text-white/60 hover:text-white/80 transition-colors underline">Terms of Service</Link>
              {" "}and our{" "}
              <Link href="/privacy" className="text-white/60 hover:text-white/80 transition-colors underline">Privacy Policy</Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}

function CheckIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <path d="M20 6 9 17l-5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}