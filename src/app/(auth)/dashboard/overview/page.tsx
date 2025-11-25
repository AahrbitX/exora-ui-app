"use client"

import React from "react"
import { useEffect, useState } from "react"
import DashboardLayout from "../../../../components/dashboard-layout"
import { userSessionService } from "../../../../lib/services/userSession"
import { useSubscription } from "../../../../lib/hooks/useSubscription"
import { plansApi, Plan, UserSubscription } from "../../../../lib/api/plans-api"
import UpgradePlanForm from "../../../../components/upgrade-plan-form"
import { Calendar, TrendingUp } from "lucide-react"

function formatDate(dateString?: string | null): string {
  if (!dateString) return "N/A"
  try {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric"
    })
  } catch {
    return dateString
  }
}

export default function OverviewPage() {
  const [userData, setUserData] = useState<{
    userId?: string
    userName?: string
    userEmail?: string
    planName?: string
  }>({})
  const [plans, setPlans] = useState<Plan[]>([])
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)
  
  const user = userSessionService.getCurrentUser()
  const { subscription } = useSubscription(user?.id)
  
  useEffect(() => {
    if (user) {
      setUserData({
        userId: user.id,
        userName: user.full_name,
        userEmail: user.email,
        planName: "Loading..."
      })
    }
  }, [user])

  useEffect(() => {
    const fetchPlans = async () => {
      const response = await plansApi.getAllPlans()
      if (response.success) {
        setPlans(response.data)
      }
    }
    fetchPlans()
  }, [])

  const handleUpgradeClick = (plan: Plan) => {
    setSelectedPlan(plan)
    setShowUpgradeModal(true)
  }

  const handleUpgradeSuccess = () => {
    setShowUpgradeModal(false)
    setSelectedPlan(null)
    // Dispatch events to refresh subscription and plan limits without page reload
    window.dispatchEvent(new CustomEvent('refresh-plan-limits'))
    window.dispatchEvent(new CustomEvent('refresh-subscription'))
    window.dispatchEvent(new CustomEvent('auth-change'))
  }

  return (
    <>
      <DashboardLayout 
        userName={userData.userName || "Loading..."}
        userEmail={userData.userEmail || ""}
        planName={userData.planName || "Loading..."}
        userId={userData.userId || ""}
      />
      
      {/* Upgrade Modal */}
      {showUpgradeModal && selectedPlan && (
        <UpgradePlanForm
          currentSubscription={subscription}
          targetPlan={selectedPlan}
          onSuccess={handleUpgradeSuccess}
          onClose={() => {
            setShowUpgradeModal(false)
            setSelectedPlan(null)
          }}
        />
      )}

    </>
  )
}
