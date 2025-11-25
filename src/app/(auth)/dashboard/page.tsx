"use client"

import React, { useEffect } from "react"
import { useRouter } from "next/navigation"

export default function DashboardPage() {
  const router = useRouter()
  
  // Redirect /dashboard to /dashboard/agent
  useEffect(() => {
    router.replace('/dashboard/agent')
  }, [router])

  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-white/60">Loading Dashboard...</div>
    </div>
  )
}