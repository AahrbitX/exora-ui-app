"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import Link from "next/link"
import { 
  Settings, 
  Zap, 
  CreditCard, 
  User, 
  Clock,
  BarChart3,
  FileText,
  Mail,
  Box,
  Database,
  Palette
} from "lucide-react"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'
import { plansApi, Plan, UserSubscription, UserUsageStats, OrgUsageStats, UserProfile, UpdateProfileRequest, UsageAnalytics, Integration } from "../lib/api/plans-api"
import WebsiteIntegrations from "./website-integrations"
import KnowledgeBase from "./knowledge-base"
import UpgradePlanForm from "./upgrade-plan-form"
import AgentSettings from "./agent-settings"
import WidgetCustomization from "./widget-customization"
import PlanLimitGuard from "./common/PlanLimitGuard"
import { usePlanLimits } from "../lib/hooks/usePlanLimits"
import { userSessionService } from "../lib/services/userSession"

interface DashboardSidebarProps {
  userName?: string
  userEmail?: string
  planName?: string
}

function DashboardSidebar({ userName = "Abin Kumaravel", userEmail = "abinjustinkumaravel@gmail.com", planName }: DashboardSidebarProps) {
  const pathname = usePathname()
  
  const sections = [
    { id: 'overview', label: 'Overview', icon: Clock, path: '/dashboard/overview' },
    { id: 'knowledgebase', label: 'Knowledge Base', icon: Database, path: '/dashboard/knowledgebase' },
    { id: 'settings', label: 'Settings', icon: Settings, path: '/dashboard/settings' },
    { id: 'integrations', label: 'Integrations', icon: Box, path: '/dashboard/integrations' },
    // Premium features - always visible, access controlled by PlanLimitGuard
    { id: 'agent-settings', label: 'Agent Settings', icon: Zap, path: '/dashboard/agent-settings' },
    { id: 'customize-settings', label: 'Customize Settings', icon: Palette, path: '/dashboard/customize-settings' },
    { id: 'usage', label: 'Usage', icon: BarChart3, path: '/dashboard/usage' },
    { id: 'billing', label: 'Billing & Invoices', icon: CreditCard, path: '/dashboard/billing' },
    { id: 'docs', label: 'Docs', icon: FileText, path: '/dashboard/docs' },
    { id: 'contact', label: 'Contact Us', icon: Mail, path: '/dashboard/contact' },
  ]

  return (
    <div className="w-64 h-full flex flex-col">
      {/* User Profile Section */}
      <div className="p-6">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center">
            <User className="size-5 text-white/60" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="text-white font-medium text-sm">{userName}</span>
            </div>
          </div>
        </div>
        <div className="text-white/60 text-xs">{planName || 'Loading...'}</div>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 py-4">
        {sections.map((section, index) => {
          const Icon = section.icon
          const isActive = pathname === section.path
          
          return (
            <React.Fragment key={section.id}>
              {/* Separators */}
              {index === 2 && <div className="h-px bg-white/5 mx-4 my-2" />}
              {index === 4 && <div className="h-px bg-white/5 mx-4 my-2" />}
              {index === 6 && <div className="h-px bg-white/5 mx-4 my-2" />}
              {index === 7 && <div className="h-px bg-white/5 mx-4 my-2" />}
              
              <Link
                href={section.path}
                className={`w-full flex items-center gap-3 px-6 py-2.5 text-sm transition-colors ${
                  isActive 
                    ? 'bg-white/5 text-white' 
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="size-4" />
                <span className="flex-1 text-left">{section.label}</span>
              </Link>
            </React.Fragment>
          )
        })}
      </div>
    </div>
  )
}

interface DashboardContentProps {
  userId?: string
  userEmail?: string
  userName?: string
}

function DashboardContent({ userId, userEmail, userName }: DashboardContentProps) {
  const pathname = usePathname()
  const router = useRouter()
  const activeSection = pathname?.includes('/knowledgebase') ? 'knowledgebase' :
                        pathname?.includes('/settings') ? 'settings' :
                        pathname?.includes('/integrations') ? 'integrations' :
                        pathname?.includes('/agent-settings') ? 'agent-settings' :
                        pathname?.includes('/customize-settings') ? 'customize-settings' :
                        pathname?.includes('/usage') ? 'usage' :
                        pathname?.includes('/billing') ? 'billing' :
                        pathname?.includes('/docs') ? 'docs' :
                        pathname?.includes('/contact') ? 'contact' :
                        'overview'
  const [plans, setPlans] = React.useState<Plan[]>([])
  const [userSubscription, setUserSubscription] = React.useState<UserSubscription | null>(null)
  const [userStats, setUserStats] = React.useState<UserUsageStats | null>(null)
  const [orgUsage, setOrgUsage] = React.useState<OrgUsageStats | null>(null)
  const [userProfile, setUserProfile] = React.useState<UserProfile | null>(null)
  const [usageAnalytics, setUsageAnalytics] = React.useState<UsageAnalytics | null>(null)
  const [integrations, setIntegrations] = React.useState<Integration[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [showUpgradeModal, setShowUpgradeModal] = React.useState(false)
  const [selectedUpgradePlan, setSelectedUpgradePlan] = React.useState<Plan | null>(null)
  
  // Profile editing state
  const [profileData, setProfileData] = React.useState({
    fullName: '',
    email: '',
    phone: ''
  })
  const [isEditingProfile, setIsEditingProfile] = React.useState(false)
  const [isSavingProfile, setIsSavingProfile] = React.useState(false)
  const [profileSaveError, setProfileSaveError] = React.useState<string | null>(null)

  React.useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        
        // Fetch all plans
        const plansResponse = await plansApi.getAllPlans()
        if (plansResponse.success) {
          setPlans(plansResponse.data)
        } else {
          setError(plansResponse.error || 'Failed to fetch plans')
        }

        // Fetch user subscription if userId is provided
        if (userId) {
          const subscriptionResponse = await plansApi.getUserSubscription(userId)
          if (subscriptionResponse.success) {
            setUserSubscription(subscriptionResponse.data)
          } else {
            console.warn('Failed to fetch user subscription:', subscriptionResponse.error)
          }

          // Fetch user profile
          const profileResponse = await plansApi.getUserProfile(userId)
          if (profileResponse.success) {
            setUserProfile(profileResponse.data)
            setProfileData({
              fullName: profileResponse.data.full_name || '',
              email: profileResponse.data.email,
              phone: profileResponse.data.phone || ''
            })
          } else {
            console.warn('Failed to fetch user profile:', profileResponse.error)
          }
            
          // Fetch user stats
          const userStatsResponse = await plansApi.getUserStats(userId)
          if (userStatsResponse.success) {
            setUserStats(userStatsResponse.data)
            
            // Fetch org usage stats
            const orgUsageResponse = await plansApi.getOrgUsage(userStatsResponse.data.org_id)
            if (orgUsageResponse.success) {
              setOrgUsage(orgUsageResponse.data)
            } else {
              console.warn('Failed to fetch org usage:', orgUsageResponse.error)
            }
            
            // Fetch detailed usage analytics for charts
            const analyticsResponse = await plansApi.getUsageAnalytics(userStatsResponse.data.org_id)
            if (analyticsResponse.success) {
              setUsageAnalytics(analyticsResponse.data)
            } else {
              console.warn('Failed to fetch usage analytics:', analyticsResponse.error)
            }
            
            // Fetch integrations data
            const integrationsResponse = await plansApi.getIntegrations(userStatsResponse.data.org_id)
            if (integrationsResponse.success) {
              setIntegrations(integrationsResponse.data)
            } else {
              console.warn('Failed to fetch integrations:', integrationsResponse.error)
            }
          } else {
            console.warn('Failed to fetch user stats:', userStatsResponse.error)
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
    
    // Listen for subscription refresh events (no page reload needed)
    const handleRefresh = () => {
      if (userId) {
        // Only refresh subscription data, not all data
        const refreshSubscription = async () => {
          try {
            const subscriptionResponse = await plansApi.getUserSubscription(userId)
            if (subscriptionResponse.success) {
              setUserSubscription(subscriptionResponse.data)
            }
          } catch (err) {
            console.error('Error refreshing subscription:', err)
          }
        }
        refreshSubscription()
      }
    }
    
    if (typeof window !== 'undefined') {
      window.addEventListener('refresh-subscription', handleRefresh)
      window.addEventListener('refresh-plan-limits', handleRefresh)
      
      return () => {
        window.removeEventListener('refresh-subscription', handleRefresh)
        window.removeEventListener('refresh-plan-limits', handleRefresh)
      }
    }
  }, [userId])

  // Handle profile save
  const handleSaveProfile = async () => {
    if (!userId) return
    
    try {
      setIsSavingProfile(true)
      setProfileSaveError(null)
      
      const updateData: UpdateProfileRequest = {
        full_name: profileData.fullName,
        phone: profileData.phone
      }
      
      const response = await plansApi.updateUserProfile(userId, updateData)
      
      if (response.success) {
        // Update local profile state
        setUserProfile(prev => prev ? {
          ...prev,
          full_name: response.data.full_name,
          phone: response.data.phone
        } : null)
        
        setIsEditingProfile(false)
        console.log('Profile updated successfully')
      } else {
        setProfileSaveError(response.error || 'Failed to update profile')
      }
    } catch (error) {
      setProfileSaveError(error instanceof Error ? error.message : 'Unknown error')
    } finally {
      setIsSavingProfile(false)
    }
  }

  // Helper function to prepare chart data
  const prepareChartData = (data: any[], type: 'daily' | 'weekly' | 'monthly') => {
    if (!data || data.length === 0) {
      // Return sample data for demonstration when no real data exists
      const sampleData = []
      const now = new Date()
      
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now)
        if (type === 'daily') {
          date.setDate(date.getDate() - i)
          sampleData.push({
            date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            sessions: 0,
            messages: 0
          })
        } else if (type === 'weekly') {
          date.setDate(date.getDate() - (i * 7))
          sampleData.push({
            week: `Week ${i + 1}`,
            sessions: 0,
            messages: 0
          })
        } else {
          date.setMonth(date.getMonth() - i)
          sampleData.push({
            month: date.toLocaleDateString('en-US', { month: 'short' }),
            sessions: 0,
            messages: 0
          })
        }
      }
      return sampleData
    }
    
    return data.map(item => ({
      ...item,
      sessions: item.count || 0,
      messages: item.count || 0
    }))
  }

  // Helper function for date formatting
  const formatDate = (dateString?: string | null): string => {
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

  const renderContent = () => {
    switch (activeSection) {
      case 'overview':
        if (loading) {
          return (
            <div className="flex items-center justify-center h-64">
              <div className="text-white/60">Loading plans...</div>
            </div>
          )
        }

        if (error) {
          return (
            <div className="flex items-center justify-center h-64">
              <div className="text-red-400">Error loading plans: {error}</div>
            </div>
          )
        }

        return (
          <div className="space-y-6">
            {/* Current Subscription Card */}
            {userSubscription && (
              <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-xl font-bold text-white mb-1">Current Subscription</h2>
                    <p className="text-white/60 text-sm">
                      {userSubscription.plan?.name || userSubscription.plan?.plan_name || "No Plan"}
                      {userSubscription.status === "active" && !userSubscription.is_expired && (
                        <span className="ml-2 px-2 py-0.5 text-xs rounded bg-green-500/20 text-green-400 border border-green-500/30">
                          Active
                        </span>
                      )}
                      {userSubscription.is_expired && (
                        <span className="ml-2 px-2 py-0.5 text-xs rounded bg-red-500/20 text-red-400 border border-red-500/30">
                          Expired
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="text-right">
                    {userSubscription.expires_at && (
                      <p className="text-white/60 text-sm">Expires {formatDate(userSubscription.expires_at)}</p>
                    )}
                    {userSubscription.remaining_days !== undefined && userSubscription.remaining_days > 0 && (
                      <p className="text-white/80 text-sm font-medium">{userSubscription.remaining_days} days remaining</p>
                    )}
                  </div>
                </div>
                <div className="flex gap-3">
                  {(userSubscription.status === "active" && !userSubscription.is_expired) && (
                    <button
                      onClick={() => router.push('/dashboard/billing')}
                      className="px-4 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-medium hover:opacity-90 transition-opacity"
                    >
                      Upgrade Plan
                    </button>
                  )}
                  {userSubscription.is_expired && (
                    <button
                      onClick={() => router.push('/dashboard/billing')}
                      className="px-4 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-medium hover:opacity-90 transition-opacity"
                    >
                      Renew Subscription
                    </button>
                  )}
                  <button
                    onClick={() => router.push('/dashboard/billing')}
                    className="px-4 py-2 rounded-lg border border-white/20 text-white/80 hover:text-white hover:border-white/40 transition-colors"
                  >
                    Manage Subscription
                  </button>
                </div>
              </div>
            )}

            {/* Subscription Plans */}
            {/* <div>
              <h2 className="text-xl font-bold text-white mb-4">Available Plans</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {plans.filter(p => p.is_active).map((plan) => {
                  const isCurrentPlan = userSubscription?.plan?.id === plan.id
                  const isDowngrade = (plan.monthly_price || plan.price) < (userSubscription?.plan?.monthly_price || userSubscription?.plan?.price || 0)
                  const canUpgrade = (plan.monthly_price || plan.price) > (userSubscription?.plan?.monthly_price || userSubscription?.plan?.price || 0) && 
                                    userSubscription?.status === 'active' && 
                                    !userSubscription?.is_expired
                  const canRenew = userSubscription?.is_expired
                
                return (
                    <div key={plan.id} className={`rounded-lg p-6 border ${isCurrentPlan ? 'ring-2 ring-[#3a7bd5]/50 border-[#3a7bd5]/30 bg-[#3a7bd5]/5' : 'border-white/10 bg-[#2a2a2a]'}`}>
                    <div className="mb-4">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-semibold text-white">{plan.name}</h3>
                        {isCurrentPlan && (
                            <span className="text-xs text-white/80 bg-white/20 px-2 py-0.5 rounded">Current</span>
                        )}
                      </div>
                      <p className="text-2xl font-bold text-white mt-1">
                          <span className="text-white/60 text-base font-normal">₹{plan.monthly_price || plan.price}</span>/mo.
                          {(plan as any).billing_duration_months && (plan as any).billing_duration_months !== 1 && (
                            <span className="text-white/60 text-sm ml-2">
                              (₹{(plan.monthly_price || plan.price) * ((plan as any).billing_duration_months || 12)} for {((plan as any).billing_duration_months || 12)} months)
                            </span>
                          )}
                      </p>
                    </div>
                    <p className="text-white/60 text-sm mb-2">
                        {plan.document_limit || plan.max_documents || 0} documents, {(plan.token_limit || 0).toLocaleString()} tokens
                    </p>
                    <p className="text-white/60 text-sm mb-4">{plan.description}</p>
                      {isCurrentPlan ? (
                        <button
                          onClick={() => router.push('/dashboard/billing')}
                          className="w-full text-white py-2 px-4 rounded-lg bg-white/10 hover:bg-white/15 transition-all"
                        >
                          <span className="text-sm">Manage Subscription</span>
                        </button>
                      ) : isDowngrade ? (
                        <button
                          disabled
                          className="w-full text-white/40 py-2 px-4 rounded-lg bg-white/5 cursor-not-allowed"
                        >
                          <span className="text-sm">Cannot Downgrade</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => router.push('/dashboard/billing')}
                          className="w-full text-white py-2 px-4 rounded-lg bg-[#3a7bd5] hover:bg-[#4a8be5] transition-all"
                        >
                      <span className="text-sm">
                            {canUpgrade ? `⊕ Upgrade to ${plan.name}` : canRenew ? `Renew ${plan.name}` : `Select ${plan.name}`}
                      </span>
                    </button>
                      )}
                  </div>
                )
              })}
            </div>
            </div> */}

            {/* Usage Card */}
            {/* <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-base font-normal text-white">On-Demand Usage this Month</h3>
                <button className="text-[#3a7bd5] text-sm hover:text-[#4a8be5] transition-colors">Edit Limit</button>
              </div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xl font-semibold text-white">$21</span>
                <span className="text-white/40">/</span>
                <span className="text-white/60">$50</span>
              </div>
              <div className="w-full bg-white/10 rounded-full h-1.5">
                <div className="bg-[#3a7bd5] h-1.5 rounded-full" style={{ width: '42%' }}></div>
              </div>
            </div> */}

            {/* Analytics Section */}
            <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <select className="bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-white/20">
                    <option>Oct 16 - Oct 24</option>
                  </select>
                  <div className="flex gap-1">
                    <button className="px-3 py-1.5 text-xs bg-[#1a1a1a] text-white/60 rounded hover:bg-white/10">1d</button>
                    <button className="px-3 py-1.5 text-xs bg-[#3a7bd5] text-white rounded">7d</button>
                    <button className="px-3 py-1.5 text-xs bg-[#1a1a1a] text-white/60 rounded hover:bg-white/10">30d</button>
                  </div>
                </div>
                <h2 className="text-base font-normal text-white">Usage Analytics</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-white/60 text-sm">Total Sessions</span>
                    <div className="w-4 h-4 bg-white/20 rounded-full flex items-center justify-center">
                      <span className="text-xs text-white">i</span>
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-white">{usageAnalytics?.total_sessions || 0}</span>
                  </div>
                </div>
                <div>
                  <span className="text-white/60 text-sm block mb-2">Total Messages</span>
                  <span className="text-3xl font-bold text-white">{userStats?.total_messages || 0}</span>
                </div>
              </div>

              <div className="mb-4">
                <p className="text-white/60 text-xs leading-relaxed">
                  Track your usage patterns and session activity over time. Charts update in real-time as you interact with the platform.
                </p>
              </div>

              {/* Interactive Chart */}
              <div className="h-64 bg-[#1a1a1a] rounded-lg border border-white/5 p-4">
                {usageAnalytics && usageAnalytics.total_sessions > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={prepareChartData(usageAnalytics.daily_usage, 'daily')}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis 
                        dataKey="date" 
                        stroke="#9CA3AF"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis 
                        stroke="#9CA3AF"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: '#1F2937',
                          border: '1px solid #374151',
                          borderRadius: '8px',
                          color: '#F9FAFB'
                        }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="sessions" 
                        stroke="#3a7bd5" 
                        strokeWidth={2}
                        dot={{ fill: '#3a7bd5', strokeWidth: 2, r: 4 }}
                        activeDot={{ r: 6, stroke: '#3a7bd5', strokeWidth: 2 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <BarChart3 className="w-12 h-12 text-white/20 mx-auto mb-4" />
                      <p className="text-white/60 text-sm mb-2">No sessions started</p>
                      <p className="text-white/40 text-xs">Start chatting to see your usage analytics</p>
                </div>
                </div>
                )}
              </div>
            </div>
          </div>
        )

      case 'settings':
        return (
          <div className="space-y-6">
            {/* <div>
              <h1 className="text-2xl font-bold text-white mb-2">Settings</h1>
              <p className="text-white/60">Manage your account and preferences</p>
            </div> */}
            
            <div className="max-w-4xl">
              {/* Profile Information */}
              <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-white">Profile Information</h3>
                    <p className="text-white/60 text-sm">Update your personal details</p>
                  </div>
                  <button
                    onClick={() => setIsEditingProfile(!isEditingProfile)}
                    className="text-[#3a7bd5] hover:text-[#4a8be5] text-sm font-medium transition-colors px-3 py-1 rounded-lg hover:bg-white/5"
                  >
                    {isEditingProfile ? 'Cancel' : 'Edit Profile'}
                  </button>
                </div>
                
                {profileSaveError && (
                  <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                    <p className="text-red-400 text-sm">{profileSaveError}</p>
                  </div>
                )}
                
                {isEditingProfile ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm text-white/70 mb-2 block">Full Name</label>
                        <input 
                          type="text" 
                          value={profileData.fullName}
                          onChange={(e) => setProfileData(prev => ({ ...prev, fullName: e.target.value }))}
                          className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20" 
                          placeholder="Enter your full name"
                        />
                      </div>
                      <div>
                        <label className="text-sm text-white/70 mb-2 block">Phone Number</label>
                        <input 
                          type="tel" 
                          value={profileData.phone}
                          onChange={(e) => setProfileData(prev => ({ ...prev, phone: e.target.value }))}
                          className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20" 
                          placeholder="Enter your phone number"
                        />
                      </div>
                  </div>
                  <div>
                      <label className="text-sm text-white/70 mb-2 block">Email Address</label>
                      <input 
                        type="email" 
                        value={profileData.email}
                        disabled
                        className="w-full bg-[#1a1a1a] border border-white/10 text-white/60 rounded-lg px-3 py-2 cursor-not-allowed" 
                        placeholder="Email cannot be changed"
                      />
                      <p className="text-white/40 text-xs mt-1">Email address cannot be modified</p>
                    </div>
                    <div className="flex gap-3 pt-4">
                      <button
                        onClick={handleSaveProfile}
                        disabled={isSavingProfile}
                        className="bg-[#3a7bd5] hover:bg-[#4a8be5] disabled:bg-white/10 disabled:cursor-not-allowed text-white px-6 py-2 rounded-lg text-sm font-medium transition-colors"
                      >
                        {isSavingProfile ? 'Saving...' : 'Save Changes'}
                      </button>
                      <button
                        onClick={() => {
                          setIsEditingProfile(false)
                          setProfileSaveError(null)
                          // Reset to original values
                          if (userProfile) {
                            setProfileData({
                              fullName: userProfile.full_name || '',
                              email: userProfile.email,
                              phone: userProfile.phone || ''
                            })
                          }
                        }}
                        className="bg-white/10 hover:bg-white/20 text-white px-6 py-2 rounded-lg text-sm font-medium transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="text-sm text-white/70 mb-2 block">Full Name</label>
                        <div className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2">
                          {profileData.fullName || 'Not set'}
                        </div>
                      </div>
                      <div>
                        <label className="text-sm text-white/70 mb-2 block">Phone Number</label>
                        <div className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2">
                          {profileData.phone || 'Not set'}
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="text-sm text-white/70 mb-2 block">Email Address</label>
                      <div className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2">
                        {profileData.email || 'Not set'}
                </div>
              </div>
                    <div>
                      <label className="text-sm text-white/70 mb-2 block">Account Created</label>
                      <div className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2">
                        {userProfile?.created_at ? new Date(userProfile.created_at).toLocaleDateString() : 'Unknown'}
                  </div>
                  </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )

      case 'knowledgebase':
        return (
          <KnowledgeBase 
            userId={userId}
            orgId={userStats?.org_id}
            userEmail={userEmail}
            userName={userName}
          />
        )

      case 'integrations':
        return (
          <WebsiteIntegrations 
            userId={userId}
            orgId={userStats?.org_id}
          />
        )

      case 'agent-settings':
        return (
          <PlanLimitGuard feature="agent_settings">
            <AgentSettings 
              orgId={userStats?.org_id || ""}
            />
          </PlanLimitGuard>
        )

      case 'customize-settings':
        return (
          <PlanLimitGuard feature="customize_settings">
            <WidgetCustomization 
              orgId={userStats?.org_id || ""}
            />
          </PlanLimitGuard>
        )

      case 'usage':
        if (loading) {
          return (
            <div className="flex items-center justify-center h-64">
              <div className="text-white/60">Loading usage information...</div>
            </div>
          )
        }

        if (error) {
          return (
            <div className="flex items-center justify-center h-64">
              <div className="text-red-400">Error loading usage information: {error}</div>
            </div>
          )
        }

        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
                <h3 className="text-lg font-semibold text-white mb-4">Current Usage</h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-white/70">Messages Sent</span>
                    <span className="text-white font-semibold">{userStats?.total_messages || 0}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-white/70">Sessions Created</span>
                    <span className="text-white font-semibold">{userStats?.session_count || 0}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-white/70">Total Tokens Used</span>
                    <span className="text-white font-semibold">
                      {orgUsage ? (orgUsage.total_input_tokens + orgUsage.total_output_tokens).toLocaleString() : 0}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
                <h3 className="text-lg font-semibold text-white mb-4">Plan Limits</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-white/70 text-sm">Documents</span>
                      <span className="text-white text-sm">
                        {userSubscription?.plan?.document_limit ? `${userStats?.documents_count || 0} / ${userSubscription.plan.document_limit}` : 'No limit set'}
                      </span>
                    </div>
                    <div className="w-full bg-white/10 rounded-full h-2">
                      <div 
                        className="bg-[#3a7bd5] h-2 rounded-full" 
                        style={{ 
                          width: userSubscription?.plan?.document_limit 
                            ? `${Math.min(((userStats?.documents_count || 0) / userSubscription.plan.document_limit) * 100, 100)}%` 
                            : '0%' 
                        }}
                      ></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-white/70 text-sm">Tokens</span>
                      <span className="text-white text-sm">
                        {userSubscription?.plan?.token_limit ? `${((orgUsage?.total_input_tokens || 0) + (orgUsage?.total_output_tokens || 0)).toLocaleString()} / ${userSubscription.plan.token_limit.toLocaleString()}` : 'No limit set'}
                      </span>
                    </div>
                    <div className="w-full bg-white/10 rounded-full h-2">
                      <div 
                        className="bg-[#3a7bd5] h-2 rounded-full" 
                        style={{ 
                          width: userSubscription?.plan?.token_limit 
                            ? `${Math.min((((orgUsage?.total_input_tokens || 0) + (orgUsage?.total_output_tokens || 0)) / userSubscription.plan.token_limit) * 100, 100)}%` 
                            : '0%' 
                        }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )

      case 'billing':
        if (loading) {
          return (
            <div className="flex items-center justify-center h-64">
              <div className="text-white/60">Loading billing information...</div>
            </div>
          )
        }

        if (error) {
          return (
            <div className="flex items-center justify-center h-64">
              <div className="text-red-400">Error loading billing information: {error}</div>
            </div>
          )
        }

        const currentPlanPrice = userSubscription?.plan?.monthly_price || userSubscription?.plan?.price || 0
        const upgradePlans = plans.filter(p => 
          p.is_active && 
          p.id !== userSubscription?.plan?.id &&
          (p.monthly_price || p.price) > currentPlanPrice
        )

        return (
          <div className="flex flex-col gap-4">
            {/* Two Top Cards - Compact */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Current Subscription Card */}
              <div className="bg-[#121212] rounded-xl border border-white/10 p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-semibold text-white">Current Subscription</h3>
                  {userSubscription?.status === 'active' && !userSubscription?.is_expired && (
                    <span className="px-2 py-0.5 rounded-full bg-green-500/20 border border-green-500/30 text-green-400 text-xs font-semibold">
                      Active
                    </span>
                  )}
                  {userSubscription?.is_expired && (
                    <span className="px-2 py-0.5 rounded-full bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-semibold">
                      Expired
                    </span>
                  )}
            </div>
            
                <div className="space-y-3">
                  <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                    <span className="text-white/70 text-xs mb-0.5 block">Plan</span>
                    <p className="text-white font-semibold text-sm">
                      {userSubscription?.plan?.name || userSubscription?.plan?.plan_name || 'No active subscription'}
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                      <span className="text-white/70 text-xs mb-0.5 block">Monthly Price</span>
                      <p className="text-white font-semibold text-sm">
                        ₹{currentPlanPrice}<span className="text-white/60 text-xs">/month</span>
                      </p>
                  </div>
                    <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                      <span className="text-white/70 text-xs mb-0.5 block">Remaining Days</span>
                      <p className="text-white font-semibold text-sm">
                        {userSubscription?.remaining_days !== undefined ? `${userSubscription.remaining_days}` : 'N/A'}
                      </p>
                  </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                      <span className="text-white/70 text-xs mb-0.5 block">Start Date</span>
                      <p className="text-white font-semibold text-xs">
                        {formatDate(userSubscription?.starts_at)}
                      </p>
                  </div>
                    <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                      <span className="text-white/70 text-xs mb-0.5 block">Expiration Date</span>
                      <p className="text-white font-semibold text-xs">
                        {formatDate(userSubscription?.expires_at)}
                      </p>
                </div>
              </div>

                  {(userSubscription?.status === 'active' && !userSubscription?.is_expired) && (
                    <button
                      onClick={() => {
                        if (upgradePlans.length > 0 && setSelectedUpgradePlan && setShowUpgradeModal) {
                          setSelectedUpgradePlan(upgradePlans[0])
                          setShowUpgradeModal(true)
                        }
                      }}
                      className="w-full bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] text-white py-2 px-4 rounded-lg hover:opacity-90 transition-opacity font-medium text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                      disabled={upgradePlans.length === 0}
                    >
                      {upgradePlans.length > 0 ? 'Upgrade Plan' : 'No upgrade available'}
                    </button>
                  )}
                  {userSubscription?.is_expired && (
                    <button
                      onClick={() => {
                        if (plans.length > 0 && setSelectedUpgradePlan && setShowUpgradeModal) {
                          setSelectedUpgradePlan(plans.filter(p => p.is_active)[0])
                          setShowUpgradeModal(true)
                        }
                      }}
                      className="w-full bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] text-white py-2 px-4 rounded-lg hover:opacity-90 transition-opacity font-medium text-xs"
                    >
                      Renew Subscription
                    </button>
                  )}
                </div>
              </div>

              {/* Available Plans Card */}
              {plans.length > 0 && (
                <div className="bg-[#121212] rounded-xl border border-white/10 p-4 overflow-y-auto max-h-[400px] scrollbar-hide">
                  <h3 className="text-base font-semibold text-white mb-3">Available Plans</h3>
                  <div className="space-y-2">
                    {plans.filter(p => p.is_active).map((plan) => {
                      const isCurrentPlan = plan.id === userSubscription?.plan?.id
                      const isDowngrade = (plan.monthly_price || plan.price) < currentPlanPrice
                      const canUpgrade = (plan.monthly_price || plan.price) > currentPlanPrice && 
                                        userSubscription?.status === 'active' && 
                                        !userSubscription?.is_expired
                      const canRenew = userSubscription?.is_expired
                      
                      return (
                        <div 
                          key={plan.id}
                          className={`p-3 rounded-lg border ${
                            isCurrentPlan 
                              ? 'bg-gradient-to-r from-purple-500/10 to-indigo-500/10 border-purple-500/20' 
                              : 'bg-white/5 border-white/10'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-0.5">
                                <h4 className="font-semibold text-white text-xs">
                                  {plan.name || plan.plan_name}
                                  {isCurrentPlan && <span className="ml-1.5 text-[10px] text-purple-400">(Current)</span>}
                                </h4>
                              </div>
                              <p className="text-[10px] text-white/60 mb-1">{plan.description}</p>
                              <p className="text-white font-semibold text-xs">
                                ₹{plan.monthly_price || plan.price}/month
                                {(plan as any).billing_duration_months ? (
                                  <span className="text-white/60 text-[10px]"> (₹{(plan.monthly_price || plan.price) * ((plan as any).billing_duration_months || 12)} for {((plan as any).billing_duration_months || 12)} months)</span>
                                ) : (
                                  <span className="text-white/60 text-[10px]"> (₹{(plan.monthly_price || plan.price) * 12}/year)</span>
                                )}
                              </p>
                            </div>
                            <div className="flex-shrink-0">
                              {isCurrentPlan ? (
                                <span className="px-2 py-1 text-[10px] rounded-lg bg-white/10 text-white/60 border border-white/20">
                                  Current
                                </span>
                              ) : isDowngrade ? (
                                <span className="px-2 py-1 text-[10px] rounded-lg bg-white/5 text-white/40 border border-white/10 cursor-not-allowed">
                                  Cannot Downgrade
                                </span>
                              ) : (
                                <button
                                  onClick={() => {
                                    if (setSelectedUpgradePlan && setShowUpgradeModal) {
                                      setSelectedUpgradePlan(plan)
                                      setShowUpgradeModal(true)
                                    }
                                  }}
                                  disabled={!canUpgrade && !canRenew}
                                  className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed text-[10px]"
                                >
                                  {canUpgrade ? 'Upgrade' : canRenew ? 'Renew' : 'Select'}
                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Invoice Table */}
            <div className="bg-[#121212] rounded-xl border border-white/10 p-4 flex-1 overflow-hidden flex flex-col min-h-0">
              <h3 className="text-base font-semibold text-white mb-3">Invoice History</h3>
              <div className="overflow-y-auto scrollbar-hide flex-1 min-h-0">
                <table className="w-full">
                  <thead className="sticky top-0 bg-[#121212] z-10">
                    <tr className="border-b border-white/10">
                      <th className="text-left py-3 px-4 text-xs font-semibold text-white/70 uppercase tracking-wider">Invoice ID</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-white/70 uppercase tracking-wider">Date</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-white/70 uppercase tracking-wider">Plan</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-white/70 uppercase tracking-wider">Amount</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-white/70 uppercase tracking-wider">Status</th>
                      <th className="text-left py-3 px-4 text-xs font-semibold text-white/70 uppercase tracking-wider">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {userSubscription ? (
                      <tr className="border-b border-white/5 hover:bg-white/5 transition-colors">
                        <td className="py-4 px-4">
                          <span className="text-white font-mono text-sm">INV-{userSubscription.subscription_id?.substring(0, 8).toUpperCase() || 'N/A'}</span>
                        </td>
                        <td className="py-4 px-4">
                          <span className="text-white/70 text-sm">{formatDate(userSubscription.starts_at)}</span>
                        </td>
                        <td className="py-4 px-4">
                          <span className="text-white text-sm">{userSubscription.plan?.name || userSubscription.plan?.plan_name || 'N/A'}</span>
                        </td>
                        <td className="py-4 px-4">
                          <span className="text-white font-semibold text-sm">₹{currentPlanPrice}</span>
                        </td>
                        <td className="py-4 px-4">
                          {userSubscription.status === 'active' && !userSubscription.is_expired ? (
                            <span className="px-2 py-1 rounded-full bg-green-500/20 border border-green-500/30 text-green-400 text-xs font-semibold">
                              Paid
                            </span>
                          ) : (
                            <span className="px-2 py-1 rounded-full bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-semibold">
                              Expired
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          <button className="text-purple-400 hover:text-purple-300 text-sm font-medium transition-colors">
                            Download
                </button>
                        </td>
                      </tr>
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-8 text-center">
                          <p className="text-white/60 text-sm">No invoices found</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )

      default:
        return (
          <div className="text-center py-20">
            <h2 className="text-2xl font-bold text-white mb-4">{activeSection.charAt(0).toUpperCase() + activeSection.slice(1)}</h2>
            <p className="text-white/60">This section is coming soon</p>
          </div>
        )
    }
  }

  const handleUpgradeSuccess = () => {
    setShowUpgradeModal(false)
    setSelectedUpgradePlan(null)
    window.dispatchEvent(new CustomEvent('refresh-plan-limits'))
    window.dispatchEvent(new CustomEvent('auth-change'))
    // Refresh data
    if (userId) {
      const fetchData = async () => {
        try {
          const subscriptionResponse = await plansApi.getUserSubscription(userId)
          if (subscriptionResponse.success) {
            setUserSubscription(subscriptionResponse.data)
          }
        } catch (err) {
          console.error('Error refreshing subscription:', err)
        }
      }
      fetchData()
    }
  }

  // Get page title and subtitle based on active section
  const getPageTitle = () => {
    switch (activeSection) {
      case 'overview':
        return { title: 'Overview', subtitle: 'Manage your subscription and view plans' }
      case 'knowledgebase':
        return { title: 'Knowledge Base', subtitle: 'Manage your documents and content' }
      case 'settings':
        return { title: 'Settings', subtitle: 'Manage your account settings' }
      case 'integrations':
        return { title: 'Integrations', subtitle: 'Manage your website integrations' }
      case 'agent-settings':
        return { title: 'Agent Settings', subtitle: 'Customize your AI agent configuration' }
      case 'customize-settings':
        return { title: 'Customize Settings', subtitle: 'Customize your widget appearance' }
      case 'usage':
        return { title: 'Usage & Analytics', subtitle: 'Track your usage and performance metrics' }
      case 'billing':
        return { title: 'Billing & Subscription', subtitle: 'Manage your subscription and billing' }
      case 'docs':
        return { title: 'Documentation', subtitle: 'View documentation and guides' }
      case 'contact':
        return { title: 'Contact Us', subtitle: 'Get in touch with support' }
      default:
        return { title: 'Dashboard', subtitle: '' }
    }
  }

  const pageInfo = getPageTitle()

  return (
    <>
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Sticky Title Section */}
        <div className="sticky top-0 z-10 bg-transparent border-b border-white/10 px-8 py-6">
          <h1 className="text-2xl font-bold text-white mb-2">{pageInfo.title}</h1>
          {pageInfo.subtitle && (
            <p className="text-white/60 text-sm">{pageInfo.subtitle}</p>
          )}
        </div>
        
        {/* Scrollable Content Area - Hide scrollbar for billing */}
        <div className={`flex-1 ${activeSection === 'billing' ? 'overflow-y-auto scrollbar-hide' : 'overflow-y-auto'} ${activeSection === 'billing' ? 'px-8 py-4' : 'px-8 py-6'} min-h-0`}>
      {renderContent()}
    </div>
      </div>
      
      {/* Upgrade Modal */}
      {showUpgradeModal && selectedUpgradePlan && (
        <UpgradePlanForm
          currentSubscription={userSubscription}
          targetPlan={selectedUpgradePlan}
          onSuccess={handleUpgradeSuccess}
          onClose={() => {
            setShowUpgradeModal(false)
            setSelectedUpgradePlan(null)
          }}
        />
      )}
    </>
  )
}

interface DashboardLayoutProps {
  userName?: string
  userEmail?: string
  planName?: string
  userId?: string
}

export default function DashboardLayout({ userName, userEmail, planName, userId }: DashboardLayoutProps) {
  const [userSubscription, setUserSubscription] = React.useState<UserSubscription | null>(null)

  // Fetch user subscription to get dynamic plan name
  React.useEffect(() => {
    const fetchUserSubscription = async () => {
      if (userId) {
        try {
          const subscriptionResponse = await plansApi.getUserSubscription(userId)
          if (subscriptionResponse.success) {
            setUserSubscription(subscriptionResponse.data)
          }
        } catch (error) {
          console.warn('Failed to fetch user subscription:', error)
        }
      }
    }

    fetchUserSubscription()
    
    // Listen for subscription refresh events (e.g., after payment)
    const handleRefresh = () => {
      fetchUserSubscription()
    }
    
    if (typeof window !== 'undefined') {
      window.addEventListener('refresh-subscription', handleRefresh)
      
      return () => {
        window.removeEventListener('refresh-subscription', handleRefresh)
      }
    }
  }, [userId])

  // Use dynamic plan name from subscription or fallback to prop
  const dynamicPlanName = userSubscription?.plan?.name || planName

  return (
    <div className="flex h-screen w-full justify-center text-white">
      <div className="flex w-[80%]">
        <DashboardSidebar 
          userName={userName}
          userEmail={userEmail}
          planName={dynamicPlanName}
        />
        <DashboardContent userId={userId} userEmail={userEmail} userName={userName} />
      </div>
    </div>
  )
}