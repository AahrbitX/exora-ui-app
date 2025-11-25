"use client"

import React from "react"
import { usePlanLimits } from "../../lib/hooks/usePlanLimits"
import { userSessionService } from "../../lib/services/userSession"
import { useRouter, usePathname } from "next/navigation"
import { X } from "lucide-react"

interface PlanLimitGuardProps {
  children: React.ReactNode
  feature: 'upload' | 'url_ingest' | 'copy_paste' | 'custom_branding' | 'custom_ui' | 'add_domain' | 'agent_settings' | 'customize_settings'
  fallback?: React.ReactNode
  showUpgradePrompt?: boolean
  autoShow?: boolean  // Whether to automatically show modal on mount if access denied
}

/**
 * Component that guards features based on plan limits
 * Shows upgrade prompt modal when user tries to perform restricted action
 */
export default function PlanLimitGuard({ 
  children, 
  feature, 
  fallback,
  showUpgradePrompt = true,
  autoShow = true  // Default to true for backward compatibility
}: PlanLimitGuardProps) {
  const user = userSessionService.getCurrentUser()
  const { 
    canUpload, 
    canUrlIngest, 
    canCopyPaste, 
    canCustomBranding, 
    canCustomUI, 
    canAgentSettings,
    canCustomizeSettings,
    canUploadMore,
    canAddMoreDomains,
    loading,
    currentDocuments,
    currentDomains,
    remainingDocuments,
    remainingDomains,
    maxDocuments,
    maxWebsites,
    plan
  } = usePlanLimits(user?.id)
  const router = useRouter()
  const pathname = usePathname()
  const [showModal, setShowModal] = React.useState(false)

  // Console log for add_domain feature specifically
  React.useEffect(() => {
    if (feature === 'add_domain') {
      console.log('[PlanLimitGuard] add_domain feature - Received values:', {
        canAddMoreDomains,
        currentDomains,
        remainingDomains,
        maxWebsites,
        plan,
        loading
      })
    }
  }, [feature, canAddMoreDomains, currentDomains, remainingDomains, maxWebsites, plan, loading])

  React.useEffect(() => {
    if (showModal) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [showModal])

  // Listen for close-all-modals event to close this modal
  React.useEffect(() => {
    const handleCloseAllModals = () => {
      setShowModal(false)
    }
    window.addEventListener('close-all-modals', handleCloseAllModals)
    return () => {
      window.removeEventListener('close-all-modals', handleCloseAllModals)
    }
  }, [])

  // Calculate hasAccess BEFORE any conditional returns (required for hooks)
  let hasAccess = false
  let limitReached = false
  let current = 0
  let limit = 0
  let message = ""
  let title = ""
  
  // Get plan name from DB data - all values come from database
  const planName = plan?.plan_name || plan?.name || "your current plan"

  if (!loading) {
  switch (feature) {
    case 'upload':
      // First level: Feature access, Second level: Document count (only if feature enabled)
      // Use currentDocuments < maxDocuments directly for clearer logic
      const canAddMoreDocsForUpload = currentDocuments < maxDocuments
      hasAccess = canUpload && canAddMoreDocsForUpload
      limitReached = canUpload && !canAddMoreDocsForUpload
      // All values from DB: currentDocuments from /plan-usage, maxDocuments from plan_limits table
      current = currentDocuments
      limit = maxDocuments
      title = limitReached ? 'Document Limit Reached' : 'Document Upload Not Available'
      message = limitReached 
        ? `You've reached your document limit (${current}/${limit}) in ${planName}. Upgrade your plan to upload more documents.`
        : `Document upload is not available in ${planName}. Upgrade to enable this feature.`
      break
    case 'url_ingest':
      // First level: Feature access, Second level: Document count (only if feature enabled)
      // Use currentDocuments < maxDocuments directly, not canUploadMore (which includes canUpload check)
      const canAddMoreDocs = currentDocuments < maxDocuments
      hasAccess = canUrlIngest && canAddMoreDocs
      limitReached = canUrlIngest && !canAddMoreDocs
      current = currentDocuments
      limit = maxDocuments
      title = limitReached ? 'Document Limit Reached' : 'URL Ingestion Not Available'
      message = limitReached
        ? `You've reached your document limit (${current}/${limit}) in ${planName}. Upgrade your plan to add more documents.`
        : `URL ingestion is not available in ${planName}. Upgrade to enable this feature.`
      break
    case 'copy_paste':
      // First level: Feature access, Second level: Document count (only if feature enabled)
      // Use currentDocuments < maxDocuments directly, not canUploadMore (which includes canUpload check)
      const canAddMoreDocsForPaste = currentDocuments < maxDocuments
      hasAccess = canCopyPaste && canAddMoreDocsForPaste
      limitReached = canCopyPaste && !canAddMoreDocsForPaste
      current = currentDocuments
      limit = maxDocuments
      title = limitReached ? 'Document Limit Reached' : 'Copy-Paste Feature Not Available'
      message = limitReached
        ? `You've reached your document limit (${current}/${limit}) in ${planName}. Upgrade your plan to add more documents.`
        : `Copy-paste feature is not available in ${planName}. Upgrade to enable this feature.`
      break
    case 'custom_branding':
      hasAccess = canCustomBranding
      // Feature access from DB: plan_limits.allow_custom_branding
      title = 'Custom Branding Not Available'
      message = `Custom branding is not available in ${planName}. Upgrade to enable this feature.`
      break
    case 'custom_ui':
      hasAccess = canCustomUI
      // Feature access from DB: plan_limits.allow_custom_ui
      title = 'Custom UI Not Available'
      message = `Custom UI is not available in ${planName}. Upgrade to enable this feature.`
      break
    case 'add_domain':
      // Use direct comparison for more reliable check
      // Check if feature is available (maxWebsites > 0) and if under limit (currentDomains < maxWebsites)
      const canAddDomains = maxWebsites > 0 && currentDomains < maxWebsites
      hasAccess = canAddDomains
      limitReached = maxWebsites > 0 && !canAddDomains  // Only "reached" if feature is available but limit is hit
      // All values from DB: currentDomains from /plan-usage, maxWebsites from plan_limits table
      current = currentDomains
      limit = maxWebsites
      console.log('[PlanLimitGuard] add_domain case - Calculated values:', {
        canAddMoreDomains,
        canAddDomains,
        hasAccess,
        limitReached,
        current,
        limit,
        remainingDomains,
        maxWebsites,
        currentDomains,
        calculation: `canAddDomains = maxWebsites (${maxWebsites}) > 0 && currentDomains (${currentDomains}) < maxWebsites (${maxWebsites}) = ${canAddDomains}`
      })
      title = limitReached ? 'Domain Limit Reached' : 'Domain Integration Not Available'
      message = limitReached
        ? `You've reached your domain limit (${current}/${limit}) in ${planName}. Upgrade your plan to add more domains.`
        : `Domain integration is not available in ${planName}. Upgrade to enable this feature.`
      break
    case 'agent_settings':
      hasAccess = canAgentSettings
      title = 'Agent Settings Not Available'
      message = `Agent settings customization is not available in ${planName}. Upgrade to Premium plan to enable this feature.`
      break
    case 'customize_settings':
      hasAccess = canCustomizeSettings
      title = 'Widget Customization Not Available'
      message = `Widget customization is not available in ${planName}. Upgrade to Premium plan to enable this feature.`
      break
    }
  }

  // Show modal automatically when component mounts if access is denied
  // This useEffect must be called AFTER calculating hasAccess but BEFORE any conditional returns
  // Only auto-show if autoShow is true (for page-level guards like agent-settings)
  React.useEffect(() => {
    if (!loading && !hasAccess && showUpgradePrompt && autoShow) {
      setShowModal(true)
    }
  }, [loading, hasAccess, showUpgradePrompt, autoShow])

  // Early return AFTER all hooks are called
  if (loading) {
    return <>{children}</>
  }

  const handleClick = (e: React.MouseEvent) => {
    if (!hasAccess) {
      e.preventDefault()
      e.stopPropagation()
      if (showUpgradePrompt) {
        setShowModal(true)
      }
      return false
    }
  }

  // Handle closing the modal and navigating back
  const handleCloseModal = () => {
    setShowModal(false)
    // Close any other modals that might be open by dispatching a close event
    window.dispatchEvent(new CustomEvent('close-all-modals'))
    
    // Navigate back to previous route for premium feature pages
    // Check if we're on a premium feature page that requires navigation
    if (feature === 'agent_settings' || feature === 'customize_settings') {
      // Check if current path is the premium feature page
      const isOnPremiumPage = pathname?.includes('/agent-settings') || pathname?.includes('/customize-settings')
      
      if (isOnPremiumPage) {
        // Navigate back to previous page
        router.back()
      }
    }
  }

  // Clone children and add onClick handler to intercept clicks
  const childrenWithHandler = React.Children.map(children, (child) => {
    if (React.isValidElement(child)) {
      const childProps = child.props as { onClick?: (e: React.MouseEvent) => void }
      return React.cloneElement(child as React.ReactElement<any>, {
        onClick: (e: React.MouseEvent) => {
          if (!hasAccess) {
            handleClick(e)
            // DON'T call original onClick if access is denied
            return
          }
          // Only call original onClick if user has access
          if (childProps.onClick) {
            childProps.onClick(e)
          }
        }
      })
    }
    return child
  })

  if (!hasAccess) {
    if (fallback) {
      return <>{fallback}</>
    }

    return (
      <>
        {childrenWithHandler}
        {showModal && (
          <div 
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm"
            onClick={(e) => {
              // Close modal when clicking on backdrop
              if (e.target === e.currentTarget) {
                handleCloseModal()
              }
            }}
          >
            <div className="w-full max-w-md mx-4 rounded-xl border border-white/10 bg-[#121212] p-6 text-white shadow-xl relative z-[10000]">
              {/* Close button */}
              <button
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  handleCloseModal()
                }}
                className="absolute top-4 right-4 text-white/60 hover:text-white transition-colors z-10"
              >
                <X className="size-5" />
              </button>

              {/* Modal content */}
              <div className="text-center">
                <h3 className="text-xl font-semibold text-white mb-3">
                  {title}
                </h3>
                <p className="text-white/70 text-sm mb-6 leading-relaxed">
                  {message}
                </p>
                {/* Show current usage if limit is reached */}
                {(feature === 'upload' || feature === 'url_ingest' || feature === 'copy_paste' || feature === 'add_domain') && limitReached && (
                  <div className="mb-4 p-3">
                    {/* <div className="flex items-center justify-between text-sm"> */} 
                      <span className="text-white/60 text-sm">Current Usage: </span>
                      <span className="text-white font-medium">{current} / {limit}</span>
                    {/* </div> */}
                    {/* <div className="mt-2 w-full bg-white/10 rounded-full h-2">
                      <div 
                        className="bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] h-2 rounded-full transition-all"
                        style={{ width: `${Math.min((current / limit) * 100, 100)}%` }}
                      />
                    </div> */}
                  </div>
                )}
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <button
                    onClick={() => router.push('/#pricing')}
                    className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] text-white font-medium hover:from-[#c4b5fd] hover:to-[#a78bfa] transition shadow-lg shadow-purple-500/20"
                  >
                    Upgrade Plan
                  </button>
                  <button
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      handleCloseModal()
                    }}
                    className="px-6 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </>
    )
  }

  return <>{children}</>
}

