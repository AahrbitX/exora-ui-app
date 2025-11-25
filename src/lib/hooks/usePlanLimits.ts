"use client"

import React from "react"
import { plansApi } from "../api/plans-api"
import { userSessionService } from "../services/userSession"

export interface PlanLimits {
  plan_name?: string
  name?: string
  allow_upload_file?: boolean
  allow_url_ingest?: boolean
  allow_copy_paste?: boolean
  allow_custom_branding?: boolean
  allow_custom_ui?: boolean
  allow_agent_settings?: boolean
  allow_customize_settings?: boolean
  max_documents?: number
  max_websites?: number
  max_doc_characters?: number
  token_limit?: number
  document_limit?: number
}

export interface PlanLimitsData {
  plan: PlanLimits | null
  loading: boolean
  error: string | null
  canUpload: boolean
  canUrlIngest: boolean
  canCopyPaste: boolean
  canCustomBranding: boolean
  canCustomUI: boolean
  canAgentSettings: boolean
  canCustomizeSettings: boolean
  maxDocuments: number
  maxWebsites: number
  // Usage counts
  currentDocuments: number
  currentDomains: number
  remainingDocuments: number
  remainingDomains: number
  // Actual limits from usage API (more accurate than plan object)
  maxDocumentsLimit: number  // From usage API
  maxDomainsLimit: number    // From usage API
}

export function usePlanLimits(userId?: string) {
  const [planLimits, setPlanLimits] = React.useState<PlanLimits | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [currentDocuments, setCurrentDocuments] = React.useState(0)
  const [currentDomains, setCurrentDomains] = React.useState(0)
  const [remainingDocuments, setRemainingDocuments] = React.useState(0)
  const [remainingDomains, setRemainingDomains] = React.useState(0)
  const [maxDocumentsLimit, setMaxDocumentsLimit] = React.useState(0)  // From usage API
  const [maxDomainsLimit, setMaxDomainsLimit] = React.useState(0)    // From usage API

  const fetchPlanLimits = React.useCallback(async () => {
    if (!userId) {
      setPlanLimits(null)
      return
    }

    try {
      setLoading(true)
      setError(null)
      
      // Fetch both subscription and usage in parallel
      const [subResp, usageResp] = await Promise.all([
        plansApi.getUserSubscription(userId),
        plansApi.getPlanUsage(userId)
      ])
      
      // Handle subscription/plan data
      if (!subResp.success || !subResp.data) {
        setPlanLimits(null)
      } else {
        const subscription = subResp.data
        const plan = subscription?.plan

        if (plan) {
          console.log('[usePlanLimits] Plan data from subscription API:', {
            plan_name: plan.name,
            max_documents: plan.max_documents,
            document_limit: plan.document_limit,
            max_websites: plan.max_websites,
            domains_limit: plan.domains_limit,
            fullPlan: plan
          })
          // Store all plan data from DB
          const planLimitsData = {
            plan_name: plan.name || 'Unknown Plan',
            name: plan.name || 'Unknown Plan',
            allow_upload_file: plan.allow_upload_file ?? false,
            allow_url_ingest: plan.allow_url_ingest ?? false,
            allow_copy_paste: plan.allow_copy_paste ?? false,
            allow_custom_branding: plan.allow_custom_branding ?? false,
            allow_custom_ui: plan.allow_custom_ui ?? false,
            allow_agent_settings: plan.allow_agent_settings ?? false,
            allow_customize_settings: plan.allow_customize_settings ?? false,
            max_documents: plan.max_documents ?? plan.document_limit ?? 0,
            // Prefer max_websites over domains_limit (max_websites is the primary field)
            max_websites: plan.max_websites ?? plan.domains_limit ?? 0,
            max_doc_characters: plan.max_doc_characters ?? 0,
            token_limit: plan.token_limit ?? 0,
            document_limit: plan.document_limit ?? 0,
          }
          console.log('[usePlanLimits] Setting plan limits:', planLimitsData)
          setPlanLimits(planLimitsData)
        } else {
          setPlanLimits(null)
        }
      }

      // Handle usage data - this has the correct limits calculated by backend
      if (usageResp.success && usageResp.data) {
        console.log('[usePlanLimits] Usage API Response:', {
          documents: usageResp.data.documents,
          domains: usageResp.data.domains,
          fullResponse: usageResp.data
        })
        setCurrentDocuments(usageResp.data.documents?.current ?? 0)
        setCurrentDomains(usageResp.data.domains?.current ?? 0)
        setRemainingDocuments(usageResp.data.documents?.remaining ?? 0)
        setRemainingDomains(usageResp.data.domains?.remaining ?? 0)
        // Use limits from usage API (backend calculates domains_limit OR max_websites correctly)
        setMaxDocumentsLimit(usageResp.data.documents?.limit ?? 0)
        setMaxDomainsLimit(usageResp.data.domains?.limit ?? 0)
        console.log('[usePlanLimits] Set limits from usage API:', {
          maxDocumentsLimit: usageResp.data.documents?.limit ?? 0,
          maxDomainsLimit: usageResp.data.domains?.limit ?? 0,
          currentDomains: usageResp.data.domains?.current ?? 0,
          remainingDomains: usageResp.data.domains?.remaining ?? 0
        })
      } else {
        console.warn('[usePlanLimits] Usage API failed:', usageResp)
      }
    } catch (e: any) {
      setError(e?.message || "Failed to load plan limits")
      setPlanLimits(null)
    } finally {
      setLoading(false)
    }
  }, [userId])

  React.useEffect(() => {
    fetchPlanLimits()
    
    // Refresh on auth changes
    const handleAuthChange = () => {
      fetchPlanLimits()
    }
    
    // Refresh on plan limits change event (e.g., after uploads, domain additions)
    const handleRefreshPlanLimits = () => {
      fetchPlanLimits()
    }
    
    window.addEventListener('auth-change', handleAuthChange)
    window.addEventListener('refresh-plan-limits', handleRefreshPlanLimits)
    
    return () => {
      window.removeEventListener('auth-change', handleAuthChange)
      window.removeEventListener('refresh-plan-limits', handleRefreshPlanLimits)
    }
  }, [fetchPlanLimits])

  const canUpload = planLimits?.allow_upload_file ?? false
  const canUrlIngest = planLimits?.allow_url_ingest ?? false
  const canCopyPaste = planLimits?.allow_copy_paste ?? false
  const canCustomBranding = planLimits?.allow_custom_branding ?? false
  const canCustomUI = planLimits?.allow_custom_ui ?? false
  const canAgentSettings = planLimits?.allow_agent_settings ?? false
  const canCustomizeSettings = planLimits?.allow_customize_settings ?? false
  // Prefer usage API limit (which backend calculates correctly), fallback to plan object
  // If usage API returns 0, it might be an error, so check plan object as fallback
  const maxDocuments = maxDocumentsLimit > 0 ? maxDocumentsLimit : (planLimits?.max_documents ?? 0)
  const maxWebsites = maxDomainsLimit > 0 ? maxDomainsLimit : (planLimits?.max_websites ?? 0)

  console.log('[usePlanLimits] Calculated final values:', {
    maxDocumentsLimit,
    maxDomainsLimit,
    planLimits_max_websites: planLimits?.max_websites,
    planLimits_max_documents: planLimits?.max_documents,
    final_maxDocuments: maxDocuments,
    final_maxWebsites: maxWebsites,
    currentDomains,
    remainingDomains,
    currentDocuments,
    remainingDocuments
  })

  // Check document count limit (independent of feature flags)
  // User can add documents if current < limit (not >=)
  const canAddMoreDocuments = currentDocuments < maxDocuments
  
  // Check if can upload more (feature enabled AND under limit)
  const canUploadMore = canUpload && canAddMoreDocuments
  // Check if can add more domains (under limit)
  // Use direct comparison instead of remainingDomains to avoid backend calculation issues
  // Also check that maxWebsites > 0 to ensure the feature is available
  const canAddMoreDomains = maxWebsites > 0 && currentDomains < maxWebsites
  
  console.log('[usePlanLimits] Final computed values:', {
    canAddMoreDomains,
    canAddMoreDocuments,
    canUploadMore,
    remainingDomains,
    maxWebsites,
    currentDomains,
    calculation: `canAddMoreDomains = maxWebsites (${maxWebsites}) > 0 && currentDomains (${currentDomains}) < maxWebsites (${maxWebsites}) = ${canAddMoreDomains}`
  })

  return {
    plan: planLimits,
    loading,
    error,
    canUpload,
    canUrlIngest,
    canCopyPaste,
    canCustomBranding,
    canCustomUI,
    canAgentSettings,
    canCustomizeSettings,
    maxDocuments,
    maxWebsites,
    // Usage counts
    currentDocuments,
    currentDomains,
    remainingDocuments,
    remainingDomains,
    // Actual limits from usage API
    maxDocumentsLimit,
    maxDomainsLimit,
    // Convenience checks
    canUploadMore,
    canAddMoreDomains,
    canAddMoreDocuments,
    refresh: fetchPlanLimits,
  }
}

