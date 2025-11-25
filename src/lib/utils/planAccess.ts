"use client"

import { plansApi } from "../api/plans-api"
import { userSessionService } from "../services/userSession"

/**
 * Check if a specific feature is allowed by the user's current plan
 */
export async function checkFeatureAccess(feature: 'upload' | 'url_ingest' | 'copy_paste' | 'custom_branding' | 'custom_ui'): Promise<boolean> {
  const user = userSessionService.getCurrentUser()
  if (!user?.id) return false

  try {
    const subResp = await plansApi.getUserSubscription(user.id)
    if (!subResp.success || !subResp.data?.plan) return false

    const plan = subResp.data.plan
    
    switch (feature) {
      case 'upload':
        return plan.allow_upload_file ?? false
      case 'url_ingest':
        return plan.allow_url_ingest ?? false
      case 'copy_paste':
        return plan.allow_copy_paste ?? false
      case 'custom_branding':
        return plan.allow_custom_branding ?? false
      case 'custom_ui':
        return plan.allow_custom_ui ?? false
      default:
        return false
    }
  } catch (error) {
    console.error('Error checking feature access:', error)
    return false
  }
}

/**
 * Get current plan limits for the user
 */
export async function getPlanLimits() {
  const user = userSessionService.getCurrentUser()
  if (!user?.id) return null

  try {
    const subResp = await plansApi.getUserSubscription(user.id)
    if (!subResp.success || !subResp.data?.plan) return null
    
    return subResp.data.plan
  } catch (error) {
    console.error('Error getting plan limits:', error)
    return null
  }
}

/**
 * Check if user has reached document limit
 */
export async function checkDocumentLimit(): Promise<{ allowed: boolean; current?: number; limit?: number; remaining?: number; message?: string }> {
  const user = userSessionService.getCurrentUser()
  if (!user?.id) {
    return { allowed: false, message: "Please login to check limits" }
  }

  try {
    const usageResp = await plansApi.getPlanUsage(user.id)
    if (!usageResp.success || !usageResp.data) {
      return { allowed: false, message: "Failed to get usage data" }
    }

    const documents = usageResp.data.documents
    const allowed = documents.remaining > 0
    
    return {
      allowed,
      current: documents.current,
      limit: documents.limit,
      remaining: documents.remaining,
      message: allowed ? undefined : `Document limit reached (${documents.current}/${documents.limit}). Please upgrade your plan.`
    }
  } catch (error) {
    console.error('Error checking document limit:', error)
    return { allowed: false, message: "Failed to check limits" }
  }
}

/**
 * Check if user has reached domain limit
 */
export async function checkDomainLimit(): Promise<{ allowed: boolean; current?: number; limit?: number; remaining?: number; message?: string }> {
  const user = userSessionService.getCurrentUser()
  if (!user?.id) {
    return { allowed: false, message: "Please login to check limits" }
  }

  try {
    const usageResp = await plansApi.getPlanUsage(user.id)
    if (!usageResp.success || !usageResp.data) {
      return { allowed: false, message: "Failed to get usage data" }
    }

    const domains = usageResp.data.domains
    const allowed = domains.remaining > 0
    
    return {
      allowed,
      current: domains.current,
      limit: domains.limit,
      remaining: domains.remaining,
      message: allowed ? undefined : `Domain limit reached (${domains.current}/${domains.limit}). Please upgrade your plan.`
    }
  } catch (error) {
    console.error('Error checking domain limit:', error)
    return { allowed: false, message: "Failed to check limits" }
  }
}

