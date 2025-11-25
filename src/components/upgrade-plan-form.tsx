"use client"

import React from "react"
import { X } from "lucide-react"
import { plansApi, Plan, UserSubscription } from "../lib/api/plans-api"
import { userSessionService } from "../lib/services/userSession"
import { useRouter } from "next/navigation"

interface UpgradePlanFormProps {
  currentSubscription?: UserSubscription | null
  targetPlan: Plan
  onSuccess?: () => void
  onClose?: () => void
}

function inr(amount: number) {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount)
  } catch {
    return `₹${amount}`
  }
}

// Format from integer paise to rupees with zero decimals, flooring to match Razorpay's display
function inrFromPaiseFloor(paise?: number) {
  try {
    if (typeof paise !== 'number' || isNaN(paise)) return "₹0"
    const rupeesFloored = Math.floor(paise / 100)
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(rupeesFloored)
  } catch {
    return `₹${paise ? Math.floor(paise / 100) : 0}`
  }
}

function formatDate(dateString?: string | null): string {
  if (!dateString) return "N/A"
  try {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric"
    })
  } catch {
    return dateString
  }
}

export default function UpgradePlanForm({
  currentSubscription,
  targetPlan,
  onSuccess,
  onClose
}: UpgradePlanFormProps) {
  const [loading, setLoading] = React.useState(false)
  const [paymentData, setPaymentData] = React.useState<any>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [previewLoading, setPreviewLoading] = React.useState(true)
  const router = useRouter()
  const user = userSessionService.getCurrentUser()

  // Fetch preview price when component mounts or target plan changes
  // This ensures we show the exact backend-calculated price immediately
  React.useEffect(() => {
    if (!user?.id || !targetPlan) {
      setPreviewLoading(false)
      return
    }
    
    const fetchPreviewPrice = async () => {
      try {
        setPreviewLoading(true)
        const previewResp = await plansApi.previewPaymentPrice({
          userId: user.id,
          planId: targetPlan.id,
          planName: targetPlan.name || targetPlan.plan_name
        })
        
        if (previewResp.success && previewResp.data) {
          // Set preview data immediately so UI shows correct price from backend
          setPaymentData(previewResp.data)
        }
      } catch (err) {
        console.error('Failed to fetch preview price:', err)
        // Don't show error, just use frontend calculation as fallback
      } finally {
        setPreviewLoading(false)
      }
    }
    
    fetchPreviewPrice()
  }, [user?.id, targetPlan?.id])

  // Dynamically load Razorpay checkout script
  const loadRazorpay = React.useCallback(async () => {
    if (typeof window === 'undefined') return false
    if ((window as any).Razorpay) return true
    return new Promise<boolean>((resolve) => {
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.async = true
      script.onload = () => resolve(true)
      script.onerror = () => resolve(false)
      document.body.appendChild(script)
    })
  }, [])

  const initiatePayment = async () => {
    if (!user?.id) {
      setError("Please login to proceed")
      return
    }

    try {
      setLoading(true)
      setError(null)

      const loaded = await loadRazorpay()
      if (!loaded) {
        setError("Failed to load payment gateway")
        return
      }

      const orderResp = await plansApi.createPaymentOrder({
        userId: user.id,
        planId: targetPlan.id,
        planName: targetPlan.name || targetPlan.plan_name
      })

      if (!orderResp.success || !orderResp.data) {
        setError(orderResp.error || "Failed to create payment order")
        setLoading(false)
        return
      }

      // Set payment data FIRST so the UI can display the correct amount
      setPaymentData(orderResp.data)
      const orderData = orderResp.data

      // Validate required fields
      if (!orderData.razorpay_order_id) {
        console.error('Missing razorpay_order_id in response:', orderData)
        setError('Invalid payment order response. Please try again.')
        setLoading(false)
        return
      }

      const { razorpay_order_id, transaction_id, amount, currency, razorpay_key_id, yearly_amount, upgrade_type } = orderData
      const key = razorpay_key_id || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || ''

      if (!key) {
        console.error('Razorpay key missing. Response data:', orderData)
        setError('Razorpay authentication key is missing. Please contact support.')
        setLoading(false)
        return
      }

      // Validate amount (should be in paise, minimum ₹1 = 100 paise)
      // Note: amount is in paise for Razorpay, yearly_amount/pro_rated_amount are in rupees (for display)
      if (!amount || amount < 100) {
        console.error('Invalid amount:', amount, 'yearly_amount (rupees):', yearly_amount)
        setError('Invalid payment amount. Please try again.')
        setLoading(false)
        return
      }

      // Debug: Log amounts to verify correct values
      console.log('Payment amounts:', {
        amount_paise: amount,
        yearly_amount_rupees: yearly_amount,
        pro_rated_amount_rupees: orderData.pro_rated_amount,
        monthly_price: orderData.monthly_price,
        billing_duration_months: orderData.billing_duration_months,
        upgrade_type: upgrade_type
      })

      const options: any = {
        key,
        amount: parseInt(amount.toString()), // Ensure it's an integer
        currency: currency || 'INR',
        name: 'EXORA',
        description: `${upgrade_type === "upgrade" ? "Upgrade" : upgrade_type === "renewal" ? "Renew" : "Purchase"} ${targetPlan.name || targetPlan.plan_name} Plan`,
        order_id: razorpay_order_id,
        handler: async function (response: any) {
          try {
            setLoading(true)
            const verifyResp = await plansApi.verifyPayment({
              userId: user.id,
              planId: targetPlan.id,
              planName: targetPlan.name || targetPlan.plan_name,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              transaction_id: transaction_id || ""
            })

            if (verifyResp.success) {
              // Dispatch refresh events
              window.dispatchEvent(new CustomEvent('auth-change'))
              window.dispatchEvent(new CustomEvent('refresh-plan-limits'))
              
              if (onSuccess) {
                onSuccess()
              } else {
                router.push("/dashboard/overview")
              }
            } else {
              setError(verifyResp.error || "Payment verification failed")
            }
          } catch (err: any) {
            setError(err.message || "Payment verification failed")
          } finally {
            setLoading(false)
          }
        },
        prefill: {
          email: user?.email || "",
          contact: user?.phone || ""
        },
        theme: { color: '#7c3aed' }
      }

      try {
        const rzp = new (window as any).Razorpay(options)
        rzp.on('payment.failed', function(response: any) {
          setError(`Payment failed: ${response.error?.description || 'Unknown error'}`)
          setLoading(false)
        })
        rzp.open()
      } catch (err: any) {
        console.error('Razorpay initialization error:', err)
        setError(`Payment system error: ${err.message || 'Unknown error'}`)
        setLoading(false)
      }
    } catch (err: any) {
      console.error('Payment initiation error:', err)
      setError(`Payment system error: ${err.message || err.response?.status || 'Unknown error'}`)
      setLoading(false)
    }
  }

  // Determine upgrade type and pricing - use backend data if available
  const upgradeType = paymentData?.upgrade_type || 
    (currentSubscription?.is_expired ? "renewal" : 
     currentSubscription?.status === "active" ? "upgrade" : "new")

  const currentPlan = currentSubscription?.plan
  const currentMonthlyPrice = currentPlan?.monthly_price || currentPlan?.price || 0
  const newMonthlyPrice = targetPlan.monthly_price || targetPlan.price || 0
  
  // Calculate actual calendar days in billing period
  const calculateActualDaysInPeriod = React.useCallback((startsAt: Date | null, expiresAt: Date | null, billingDurationMonths: number): number => {
    if (startsAt && expiresAt) {
      // Use actual calendar days from subscription period
      const diffTime = expiresAt.getTime() - startsAt.getTime()
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
      return diffDays > 0 ? diffDays : 365 // Fallback to 365 if invalid
    }
    
    // Calculate actual calendar days for billing period starting now
    const now = new Date()
    const endDate = new Date(now)
    endDate.setMonth(endDate.getMonth() + billingDurationMonths)
    
    // For annual plans, calculate actual days in next year
    if (billingDurationMonths === 12) {
      const nextYear = new Date(now)
      nextYear.setFullYear(nextYear.getFullYear() + 1)
      const diffTime = nextYear.getTime() - now.getTime()
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    }
    
    // For other durations, calculate actual calendar days
    const diffTime = endDate.getTime() - now.getTime()
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  }, [])
  
  const remainingDays = currentSubscription?.remaining_days ?? 
    (currentSubscription?.expires_at 
      ? Math.max(0, Math.ceil((new Date(currentSubscription.expires_at).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)))
      : 0)
  
  // Calculate frontend pro-rated amount for upgrades using ACTUAL calendar days
  const calculateFrontendProRatedAmount = React.useMemo(() => {
    if (upgradeType !== "upgrade" || !currentSubscription || !currentPlan || remainingDays <= 0) {
      return null
    }
    
    // Get actual billing period from current subscription
    const startsAt = currentSubscription.starts_at ? new Date(currentSubscription.starts_at) : null
    const expiresAt = currentSubscription.expires_at ? new Date(currentSubscription.expires_at) : null
    const oldBillingDurationMonths = currentPlan.billing_duration_months || 12
    
    // Calculate actual days in old plan's billing period
    const actualDaysInOldPeriod = calculateActualDaysInPeriod(startsAt, expiresAt, oldBillingDurationMonths)
    
    // Calculate daily prices based on ACTUAL calendar days
    const oldDailyPrice = (currentMonthlyPrice * oldBillingDurationMonths) / actualDaysInOldPeriod
    const newBillingDurationMonths = targetPlan.billing_duration_months || 12
    const actualDaysInNewPeriod = calculateActualDaysInPeriod(null, null, newBillingDurationMonths)
    const newDailyPrice = (newMonthlyPrice * newBillingDurationMonths) / actualDaysInNewPeriod
    const priceDifferencePerDay = newDailyPrice - oldDailyPrice
    
    if (priceDifferencePerDay <= 0) {
      return null // Not an upgrade
    }
    
    const proRatedAmount = priceDifferencePerDay * remainingDays
    return Math.round(proRatedAmount * 100) / 100 // Round to 2 decimal places
  }, [upgradeType, currentSubscription, currentPlan, currentMonthlyPrice, newMonthlyPrice, remainingDays, targetPlan, calculateActualDaysInPeriod])
  
  // Calculate yearly amount for renewals/new subscriptions
  const calculateFrontendYearlyAmount = React.useMemo(() => {
    if (upgradeType === "upgrade") return null
    
    const billingDurationMonths = targetPlan.billing_duration_months || 12
    return newMonthlyPrice * billingDurationMonths
  }, [upgradeType, newMonthlyPrice, targetPlan.billing_duration_months])
  
  // Calculate daily prices for display using ACTUAL calendar days
  const frontendActualDaysInOldPeriod = React.useMemo(() => {
    if (!currentSubscription || !currentPlan) return 365
    const startsAt = currentSubscription.starts_at ? new Date(currentSubscription.starts_at) : null
    const expiresAt = currentSubscription.expires_at ? new Date(currentSubscription.expires_at) : null
    const billingDurationMonths = currentPlan.billing_duration_months || 12
    return calculateActualDaysInPeriod(startsAt, expiresAt, billingDurationMonths)
  }, [currentSubscription, currentPlan, calculateActualDaysInPeriod])
  
  const frontendActualDaysInNewPeriod = React.useMemo(() => {
    const billingDurationMonths = targetPlan.billing_duration_months || 12
    return calculateActualDaysInPeriod(null, null, billingDurationMonths)
  }, [targetPlan, calculateActualDaysInPeriod])
  
  const frontendOldDailyPrice = (currentMonthlyPrice * (currentPlan?.billing_duration_months || 12)) / frontendActualDaysInOldPeriod
  const frontendNewDailyPrice = (newMonthlyPrice * (targetPlan.billing_duration_months || 12)) / frontendActualDaysInNewPeriod
  const frontendPriceDifferencePerDay = frontendNewDailyPrice - frontendOldDailyPrice

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-2xl mx-4 rounded-xl border border-white/10 bg-[#121212] p-6 text-white shadow-xl relative z-[10000] max-h-[90vh] overflow-y-auto">
        {/* Close button */}
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-white/60 hover:text-white transition-colors z-10"
          >
            <X className="size-5" />
          </button>
        )}

        {/* Header */}
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold mb-2">
            {upgradeType === "upgrade" ? "Upgrade Plan" : 
             upgradeType === "renewal" ? "Renew Subscription" : 
             "Purchase Plan"}
          </h2>
          <p className="text-white/70 text-sm">
            {upgradeType === "upgrade" && "Upgrade to a better plan for the remaining duration"}
            {upgradeType === "renewal" && "Renew your subscription for another year"}
            {upgradeType === "new" && "Choose a plan to get started"}
          </p>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300 text-sm">
            {error}
          </div>
        )}

        {/* Current Plan Section */}
        {currentSubscription && currentPlan && (
          <div className="mb-6 p-4 bg-white/5 rounded-lg border border-white/10">
            <h3 className="text-sm font-semibold text-white/60 mb-2">Current Plan</h3>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">{currentPlan.name || currentPlan.plan_name}</p>
                <p className="text-sm text-white/60">
                  ₹{currentMonthlyPrice}/month
                  {currentSubscription.expires_at && (
                    <> • Expires {formatDate(currentSubscription.expires_at)}</>
                  )}
                  {currentSubscription.remaining_days !== undefined && currentSubscription.remaining_days > 0 && (
                    <> • {currentSubscription.remaining_days} days remaining</>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Target Plan Section */}
        <div className="mb-6 p-4 bg-white/5 rounded-lg border border-white/10">
          <h3 className="text-sm font-semibold text-white/60 mb-2">New Plan</h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold">{targetPlan.name || targetPlan.plan_name}</p>
              <p className="text-sm text-white/60">₹{newMonthlyPrice}/month</p>
            </div>
          </div>
        </div>

        {/* Pricing Breakdown */}
        <div className="mb-6 p-4 bg-gradient-to-r from-purple-500/10 to-indigo-500/10 rounded-lg border border-purple-500/20">
          {upgradeType === "upgrade" ? (
            <>
              <h3 className="text-sm font-semibold mb-3">Pro-Rated Upgrade Calculation</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-white/70">Old plan (daily):</span>
                  <span>₹{paymentData?.old_daily_price?.toFixed(4) || frontendOldDailyPrice.toFixed(4)}/day</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/70">New plan (daily):</span>
                  <span>₹{paymentData?.new_daily_price?.toFixed(4) || frontendNewDailyPrice.toFixed(4)}/day</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/70">Price difference per day:</span>
                  <span>₹{paymentData?.old_daily_price !== undefined && paymentData?.new_daily_price !== undefined
                    ? (paymentData.new_daily_price - paymentData.old_daily_price).toFixed(4)
                    : frontendPriceDifferencePerDay.toFixed(4)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/70">Remaining days:</span>
                  <span>{paymentData?.remaining_days || remainingDays || 0} days</span>
                </div>
                <div className="pt-2 mt-2 border-t border-white/10 flex justify-between font-semibold">
                  <span>Pro-rated upgrade amount:</span>
                  <span className="text-purple-400">
                    {paymentData?.amount_paise !== undefined
                      ? inrFromPaiseFloor(paymentData.amount_paise)
                      : paymentData?.actual_amount_rupees !== undefined 
                        ? inr(Math.floor((paymentData.actual_amount_rupees || 0)))
                        : paymentData?.pro_rated_amount !== undefined
                          ? inr(Math.floor((paymentData.pro_rated_amount || 0)))
                          : calculateFrontendProRatedAmount !== null
                            ? inr(Math.floor((calculateFrontendProRatedAmount || 0)))
                            : "Calculating..."}
                  </span>
                </div>
                {paymentData?.amount_capped && paymentData?.original_pro_rated_amount && (
                  <div className="text-xs text-orange-400 mt-1">
                    ⚠️ Amount capped at ₹{paymentData.actual_amount_rupees || (paymentData.amount ? paymentData.amount / 100 : 0)} 
                    (original: ₹{paymentData.original_pro_rated_amount}) due to payment limits
                  </div>
                )}
                {!paymentData && calculateFrontendProRatedAmount !== null && (
                  <div className="text-xs text-white/50 mt-1">
                    * Final amount will be confirmed when you proceed with payment
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <h3 className="text-sm font-semibold mb-3">
                {upgradeType === "renewal" ? "Renewal Pricing" : "Subscription Pricing"}
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-white/70">Monthly price:</span>
                  <span>₹{newMonthlyPrice}/month</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/70">Billing period:</span>
                  <span>{paymentData?.billing_duration_months || targetPlan.billing_duration_months || 12} months</span>
                </div>
                <div className="pt-2 mt-2 border-t border-white/10 flex justify-between font-semibold">
                  <span>Total amount:</span>
                  <span className="text-purple-400">
                    {paymentData?.amount_paise !== undefined
                      ? inrFromPaiseFloor(paymentData.amount_paise)
                      : paymentData?.actual_amount_rupees !== undefined 
                        ? inr(Math.floor((paymentData.actual_amount_rupees || 0)))
                        : paymentData?.yearly_amount !== undefined && paymentData?.yearly_amount !== null
                          ? inr(Math.floor(paymentData.yearly_amount))
                          : inr(Math.floor(newMonthlyPrice * (targetPlan.billing_duration_months || 12)))}
                  </span>
                </div>
                {paymentData?.amount_capped && paymentData?.yearly_amount && paymentData?.actual_amount_rupees && (
                  <div className="text-xs text-orange-400 mt-1">
                    ⚠️ Amount capped at ₹{paymentData.actual_amount_rupees} 
                    (original: ₹{paymentData.yearly_amount}) due to payment limits
                  </div>
                )}
                {!paymentData && calculateFrontendYearlyAmount !== null && (
                  <div className="text-xs text-white/50 mt-1">
                    * Final amount will be confirmed when you proceed with payment
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 justify-end">
          {onClose && (
            <button
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-lg border border-white/20 text-white/80 hover:text-white hover:border-white/40 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
          )}
          <button
            onClick={initiatePayment}
            disabled={loading}
            className="px-6 py-2 rounded-lg bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Processing..." : 
             upgradeType === "upgrade" ? "Upgrade Plan" :
             upgradeType === "renewal" ? "Renew Subscription" :
             "Purchase Plan"}
          </button>
        </div>
      </div>
    </div>
  )
}

