"use client"

import React from "react"
import { useEffect, useState } from "react"
import DashboardLayout from "../../../../components/dashboard-layout"
import { userSessionService } from "../../../../lib/services/userSession"

export default function CustomizeSettingsPage() {
  const [userData, setUserData] = useState<{
    userId?: string
    userName?: string
    userEmail?: string
    planName?: string
  }>({})
  
  useEffect(() => {
    const user = userSessionService.getCurrentUser()
    
    if (user) {
      setUserData({
        userId: user.id,
        userName: user.full_name,
        userEmail: user.email,
        planName: "Loading..."
      })
    }
  }, [])

  return (
    <DashboardLayout 
      userName={userData.userName || "Loading..."}
      userEmail={userData.userEmail || ""}
      planName={userData.planName || "Loading..."}
      userId={userData.userId || ""}
    />
  )
}

