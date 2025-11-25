"use client"

import React from "react"
import { plansApi, Plan } from "../../lib/api/plans-api"
import { useRouter } from "next/navigation"
import { userSessionService } from "../../lib/services/userSession"
import LoginForm from "../login-form"

type PlanCard = Plan & {
  features: string[]
  tag?: string
}

function inr(amount: number) {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount)
  } catch {
    return `₹${amount}`
  }
}

export default function Pricing() {
  const [plans, setPlans] = React.useState<PlanCard[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [showLoginModal, setShowLoginModal] = React.useState(false)
  const [pendingPayment, setPendingPayment] = React.useState<PlanCard | null>(null)
  const [subscribedNotice, setSubscribedNotice] = React.useState<string | null>(null)
  const [showSubscribedModal, setShowSubscribedModal] = React.useState(false)
  const [subscriptionModalType, setSubscriptionModalType] = React.useState<'same' | 'different' | null>(null)
  const [currentPlanName, setCurrentPlanName] = React.useState<string | null>(null)
  const [verifyingSubscription, setVerifyingSubscription] = React.useState(false)
  const router = useRouter()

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

  const buildFeatures = React.useCallback((p: Plan): string[] => {
    const feats: string[] = []

    // From structured features JSON if present
    const f: any = (p as any).features
    if (f && typeof f === 'object' && !Array.isArray(f)) {
      // if (Array.isArray(f.doc_modes) && f.doc_modes.length) {
      //   feats.push(`Document modes: ${f.doc_modes.join(', ')}`)
      // } else if (typeof f.doc_mode === 'string') {
      //   feats.push(`Document mode: ${f.doc_mode}`)
      // }
      if (f.web_integration === true) {
        feats.push('Website integration')
      }
      if (f.self_hosted_integrations === true) {
        feats.push('Self-hosted integrations')
      }
    }

    // // From explicit boolean/limit fields
    // if ((p as any).allow_upload_file === true) {
    //   feats.push('Upload file')
    // }
    // if ((p as any).allow_url_ingest === true) {
    //   feats.push('URL ingest')
    // }
    // if ((p as any).allow_copy_paste === true) {
    //   feats.push('Copy/Paste')
    // }
    if ((p as any).allow_custom_branding === true) {
      feats.push('Custom branding')
    }
    if ((p as any).allow_custom_ui === true) {
      feats.push('Custom chat UI')
    }
    if (typeof (p as any).domains_limit === 'number' && (p as any).domains_limit > 0) {
      feats.push(`Domains: ${(p as any).domains_limit}`)
    }
    if (typeof (p as any).max_websites === 'number' && (p as any).max_websites > 0) {
      feats.push(`Websites: ${(p as any).max_websites}`)
    }
    if (typeof (p as any).max_input_token === 'number') {
      feats.push(`Max input tokens: ${(p as any).max_input_token.toLocaleString?.() ?? (p as any).max_input_token}`)
    }
    if (typeof (p as any).max_output_token === 'number') {
      feats.push(`Max output tokens: ${(p as any).max_output_token.toLocaleString?.() ?? (p as any).max_output_token}`)
    }
    // const perDocChars = (p as any).per_document_char_limit ?? (p as any).max_doc_characters
    // if (typeof perDocChars === 'number') {
    //   feats.push(`Max characters per doc: ${perDocChars.toLocaleString?.() ?? perDocChars}`)
    // }

    // If backend provided an array of feature strings, include them
    if (Array.isArray(f) && f.length) {
      for (const item of f) {
        if (typeof item === 'string') feats.push(item)
      }
    }

    return feats
  }, [])

  React.useEffect(() => {
    const fetchPlans = async () => {
      try {
        setLoading(true)
        const resp = await plansApi.getAllPlans()
        if (!resp.success) {
          throw new Error(resp.error || "Failed to load plans")
        }

        // Use backend values directly; derive readable feature bullets dynamically
        const mapped: PlanCard[] = resp.data.map((p: any) => {
          const name = String(p?.name || '').toLowerCase()
          let tag: string | undefined
          if (name === 'basic') tag = 'Starter'
          else if (name === 'premium') tag = 'Recommended'
          else if (name === 'custom') tag = 'Custom'

          return {
            ...p,
            tag,
            features: buildFeatures(p)
          }
        })

        // Order: ₹250 plan first, then ₹999, then Custom
        mapped.sort((a, b) => {
          const aIsCustom = String(a.name || '').toLowerCase() === 'custom'
          const bIsCustom = String(b.name || '').toLowerCase() === 'custom'
          if (aIsCustom && !bIsCustom) return 1
          if (!aIsCustom && bIsCustom) return -1
          // Non-custom: sort by price ascending
          return (a.price ?? 0) - (b.price ?? 0)
        })

        setPlans(mapped)
      } catch (e: any) {
        setError(e?.message || "Failed to load pricing")
      } finally {
        setLoading(false)
      }
    }

    fetchPlans()
  }, [])

  const initiatePayment = async (plan: PlanCard, userId: string) => {
    try {
    const orderResp = await plansApi.createPaymentOrder({
      userId,
      planName: plan.name,
    })
    if (!orderResp.success || !orderResp.data) {
        // If backend indicates active subscription, check if same plan or different
        if (orderResp.code === 'SUBSCRIPTION_ACTIVE' || (orderResp.error && orderResp.error.toLowerCase().includes('active subscription'))) {
          // Check response data for plan comparison
          const responseData = orderResp as any
          const isSamePlan = responseData.is_same_plan === true
          const currentPlan = responseData.current_plan_name || null
          
          setCurrentPlanName(currentPlan)
          setSubscriptionModalType(isSamePlan ? 'same' : 'different')
          setShowSubscribedModal(true)
          return
        }
        if (orderResp.code === 'LOGIN_REQUIRED' || orderResp.error?.includes('401') || orderResp.error?.includes('Login required') || orderResp.error?.includes('Invalid or expired token')) {
        setPendingPayment(plan)
        setShowLoginModal(true)
        return
      }
      alert(orderResp.error || 'Failed to create order')
      return
    }

    const ok = await loadRazorpay()
    if (!ok) {
      alert('Failed to load payment gateway')
      return
    }

    const user = userSessionService.getCurrentUser()
      const data = orderResp.data
      
      // Validate required fields
      if (!data.razorpay_order_id) {
        console.error('Missing razorpay_order_id in response:', data)
        alert('Invalid payment order response. Please try again.')
        return
      }
      
      const { razorpay_order_id, transaction_id, amount, currency, razorpay_key_id, yearly_amount, upgrade_type } = data
      const key = razorpay_key_id || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || ''
      
      if (!key) {
        console.error('Razorpay key missing. Response data:', data)
        alert('Razorpay authentication key is missing. Please contact support.')
        return
      }
      
      // Validate amount (should be in paise, minimum ₹1 = 100 paise)
      if (!amount || amount < 100) {
        console.error('Invalid amount:', amount)
        alert('Invalid payment amount. Please try again.')
        return
      }
      
    const options: any = {
      key,
        amount: parseInt(amount.toString()), // Ensure it's an integer
        currency: currency || 'INR',
      name: 'EXORA',
      description: `${plan.name} plan subscription`,
      order_id: razorpay_order_id,
      prefill: {
        email: user?.email || '',
        contact: user?.phone || ''
      },
      handler: async function (response: any) {
          try {
            // Verify payment first
        const verifyResp = await plansApi.verifyPayment({
          userId,
          planName: plan.name,
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
          transaction_id
        })
            
            if (!verifyResp.success) {
              alert(verifyResp.error || 'Payment verification failed')
              return
            }

            // Payment verified - now wait for subscription to be active
            setVerifyingSubscription(true)
            
            // Poll subscription status until active (max 10 attempts, 2s intervals)
            let attempts = 0
            const maxAttempts = 10
            const pollInterval = 2000
            
            const checkSubscription = async (): Promise<boolean> => {
              try {
                const subscriptionResp = await plansApi.getUserSubscription(userId)
                if (!subscriptionResp.success) {
                  return false
                }
                
                // Handle both response formats: { success, data: {...} } or plain object
                const subscription = subscriptionResp.data
                const status = String(subscription?.status ?? '').toLowerCase()
                
                if (status === 'active') {
                  // Subscription is active - dispatch event for navbar update
                  window.dispatchEvent(new Event('auth-change'))
                  return true
                }
                return false
              } catch (err) {
                console.error('Error checking subscription:', err)
                return false
              }
            }
            
            // Wait with exponential backoff
            while (attempts < maxAttempts) {
              attempts++
              const isActive = await checkSubscription()
              
              if (isActive) {
                setVerifyingSubscription(false)
                // Small delay to ensure state is updated everywhere
                setTimeout(() => {
                  router.push('/dashboard')
                }, 500)
                return
              }
              
              // Wait before next attempt (except on last attempt)
              if (attempts < maxAttempts) {
                await new Promise(resolve => setTimeout(resolve, pollInterval))
              }
            }
            
            // Timeout - subscription might still be activating
            setVerifyingSubscription(false)
            alert('Payment successful! Your subscription is being activated. You will be redirected shortly.')
            // Still redirect after timeout (subscription will be active soon)
            setTimeout(() => {
              window.dispatchEvent(new Event('auth-change'))
          router.push('/dashboard')
            }, 2000)
          } catch (err) {
            console.error('Payment verification error:', err)
            setVerifyingSubscription(false)
            alert('Payment verification failed. Please contact support.')
          }
        },
        modal: {
          ondismiss: function() {
            console.log('Payment modal closed by user')
        }
      },
      theme: { color: '#7c3aed' }
    }

      try {
    const rzp = new (window as any).Razorpay(options)
        rzp.on('payment.failed', function(response: any) {
          console.error('Payment failed:', response)
          alert(`Payment failed: ${response.error?.description || 'Unknown error'}`)
        })
    rzp.open()
      } catch (err: any) {
        console.error('Razorpay initialization error:', err)
        alert(`Failed to initialize payment: ${err.message || 'Unknown error'}`)
      }
    } catch (err: any) {
      console.error('Payment initiation error:', err)
      alert(`Payment failed to start: ${err.message || 'Unknown error'}`)
    }
  }

  const handleCta = async (planName: string) => {
    const user = userSessionService.getCurrentUser()
    if (planName.toLowerCase() === "custom") {
      router.push("/Contact")
      return
    }

    // Step 1: Check if user is logged in
    if (!user?.id || user.id === 'undefined' || typeof user.id !== 'string') {
      const selected = plans.find(p => String(p.name).toLowerCase() === planName.toLowerCase())
      if (selected) {
        setPendingPayment(selected)
        setShowLoginModal(true)
      }
      return
    }

    // Step 2: User is logged in - check subscription status FIRST
    try {
      const subResp = await plansApi.getUserSubscription(user.id)
      const selectedPlan = plans.find(p => String(p.name).toLowerCase() === planName.toLowerCase())
      
      if (subResp.success && subResp.data?.status?.toLowerCase() === 'active' && !subResp.data?.is_expired) {
        // User has active subscription - check if same plan or different
        const currentPlan = subResp.data?.plan
        
        if (selectedPlan && currentPlan) {
          // Handle both plan_name (from backend) and name (from interface)
          const currentPlanName = (currentPlan as any).plan_name || currentPlan.name || ''
          const isSamePlan = String(selectedPlan.name).toLowerCase() === String(currentPlanName).toLowerCase()
          
          if (isSamePlan) {
            // Same plan - show message
            setCurrentPlanName(currentPlanName || null)
            setSubscriptionModalType('same')
            setShowSubscribedModal(true)
            return
          } else {
            // Different plan - check if it's an upgrade or downgrade
            const currentPlanPrice = currentPlan.monthly_price || currentPlan.price || 0
            const selectedPlanPrice = selectedPlan.monthly_price || selectedPlan.price || 0
            
            if (selectedPlanPrice > currentPlanPrice) {
              // It's an upgrade - allow it to proceed
              // Proceed to payment (will handle upgrade logic in backend)
            } else {
              // It's a downgrade - show message
              setCurrentPlanName(currentPlanName || null)
              setSubscriptionModalType('different')
              setShowSubscribedModal(true)
        return
      }
          }
        } else {
          // Can't determine plan, allow upgrade attempt (backend will validate)
        }
      } else if (subResp.success && subResp.data?.is_expired) {
        // Subscription expired - allow renewal/upgrade
        // Proceed to payment
      } else {
        // No active subscription - proceed to payment
      }

      // Step 3: Proceed to payment (new subscription, upgrade, or renewal)
      const selected = selectedPlan || plans.find(p => String(p.name).toLowerCase() === planName.toLowerCase())
      if (selected) {
        await initiatePayment(selected, user.id)
      }
    } catch (error) {
      // If subscription check fails (e.g., 401), user needs to login
      console.warn('Subscription check failed, user may need to login:', error)
      const selected = plans.find(p => String(p.name).toLowerCase() === planName.toLowerCase())
      if (selected) {
        setPendingPayment(selected)
        setShowLoginModal(true)
      }
    }
  }

  // Watch for login success to continue payment
  const initiatePaymentRef = React.useRef(initiatePayment)
  React.useEffect(() => {
    initiatePaymentRef.current = initiatePayment
  })

  React.useEffect(() => {
    if (!pendingPayment) return

    const checkAndContinuePayment = async () => {
      const user = userSessionService.getCurrentUser()
      if (!user?.id) return
      
      // User just logged in - check subscription status FIRST before proceeding
      try {
        const subResp = await plansApi.getUserSubscription(user.id)
        
        if (subResp.success && subResp.data?.status?.toLowerCase() === 'active') {
          // User has active subscription - check if same plan or different
          const selectedPlan = pendingPayment
          const currentPlan = subResp.data?.plan
          
          if (selectedPlan && currentPlan) {
            // Handle both plan_name (from backend) and name (from interface)
            const currentPlanName = (currentPlan as any).plan_name || currentPlan.name || ''
            const isSamePlan = String(selectedPlan.name).toLowerCase() === String(currentPlanName).toLowerCase()
            
            setCurrentPlanName(currentPlanName || null)
            setSubscriptionModalType(isSamePlan ? 'same' : 'different')
            setShowSubscribedModal(true)
            setShowLoginModal(false)
            setPendingPayment(null)
            return
          } else {
            // Can't determine plan, show generic message
            setSubscriptionModalType('different')
            setCurrentPlanName(null)
            setShowSubscribedModal(true)
            setShowLoginModal(false)
            setPendingPayment(null)
            return
          }
        }
        
        // No active subscription - proceed to payment
        const planToPay = pendingPayment
        setShowLoginModal(false)
        setPendingPayment(null)
        // Small delay to ensure modal closes before payment UI opens
        setTimeout(() => {
          initiatePaymentRef.current(planToPay, user.id)
        }, 100)
      } catch (error) {
        // If subscription check fails, still try to proceed with payment
        console.warn('Subscription check failed after login, proceeding to payment:', error)
        const planToPay = pendingPayment
        setShowLoginModal(false)
        setPendingPayment(null)
        setTimeout(() => {
          initiatePaymentRef.current(planToPay, user.id)
        }, 100)
    }
  }

    // Check when auth changes (fires when LoginForm succeeds)
    const handleAuthChange = () => {
      checkAndContinuePayment()
    }

    window.addEventListener('auth-change', handleAuthChange)

    return () => {
      window.removeEventListener('auth-change', handleAuthChange)
    }
  }, [pendingPayment])

  return (
    <section className="py-16 md:py-24 bg-black" id="pricing">
      <div className="max-w-6xl mx-auto px-4">
        {showSubscribedModal && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70">
            <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#121212] p-6 text-white shadow-xl">
              {subscriptionModalType === 'same' ? (
                <>
                  <div className="text-lg font-semibold mb-2">Already Subscribed</div>
                  <p className="text-white/70 text-sm mb-6">
                    You have already subscribed to {currentPlanName ? `the ${currentPlanName} plan` : 'this plan'}. No additional payment is required.
                  </p>
                  <div className="flex justify-end">
                    <button 
                      onClick={() => { 
                        setShowSubscribedModal(false)
                        setSubscriptionModalType(null)
                        setCurrentPlanName(null)
                        router.push('/dashboard')
                      }} 
                      className="px-6 py-2 rounded-lg bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] text-white font-medium hover:from-[#c4b5fd] hover:to-[#a78bfa] transition"
                    >
                      OK
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="text-lg font-semibold mb-2">Upgrade Required</div>
                  <p className="text-white/70 text-sm mb-6">
                    {currentPlanName 
                      ? `You are currently subscribed to the ${currentPlanName} plan. To upgrade to a different plan, please visit your dashboard.`
                      : 'You already have an active subscription. To change your plan, please visit your dashboard.'}
                  </p>
                  <div className="flex justify-end">
                    <button 
                      onClick={() => { 
                        setShowSubscribedModal(false)
                        setSubscriptionModalType(null)
                        setCurrentPlanName(null)
                        router.push('/dashboard')
                      }} 
                      className="px-6 py-2 rounded-lg bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] text-white font-medium hover:from-[#c4b5fd] hover:to-[#a78bfa] transition"
                    >
                      OK
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
        {subscribedNotice && (
          <div className="mb-4">
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-200 px-4 py-3 flex items-start justify-between">
              <div className="pr-4">
                <div className="font-semibold">Subscription Active</div>
                <div className="text-sm opacity-90">{subscribedNotice}</div>
              </div>
              <button onClick={() => setSubscribedNotice(null)} className="text-emerald-200/80 hover:text-emerald-100">✕</button>
            </div>
          </div>
        )}
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-white">Simple, transparent pricing</h2>
          <p className="text-white/60 mt-2">Choose a plan that fits your needs. Upgrade as you grow.</p>
        </div>

        {loading ? (
          <div className="text-center text-white/60">Loading plans...</div>
        ) : error ? (
          <div className="text-center text-red-400">{error}</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {plans.map((plan) => (
              <div key={plan.id} className={`rounded-2xl border border-white/10 bg-gradient-to-b from-[#0f0f0f] to-[#141414] p-6 h-full flex flex-col ${plan.tag === "Most Popular" ? "ring-2 ring-[#a78bfa]" : ""}`}>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xl font-semibold text-white">{plan.name}</h3>
                  {plan.tag && (
                    <span className="text-xs px-2 py-1 rounded-full bg-[#a78bfa]/20 text-[#c4b5fd] border border-[#a78bfa]/40">{plan.tag}</span>
                  )}
                </div>
                <p className="text-white/60 text-sm mb-4">{plan.description || ""}</p>

                <div className="mb-4">
                  <span className="text-3xl font-bold text-white">{inr(plan.monthly_price || plan.price)}</span>
                  <span className="text-white/60">/month</span>
                  {plan.monthly_price && (
                    <div className="text-sm text-white/60 mt-1">
                      {inr((plan.monthly_price || plan.price) * 12)}/year
                    </div>
                  )}
                </div>

                <ul className="space-y-2 text-sm text-white/80 mb-6 flex-1">
                  {plan.features.map((f, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1 inline-block h-1.5 w-1.5 rounded-full bg-[#a78bfa]"></span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                <div className="text-white/70 text-sm mb-4">
                  <div className="flex justify-between"><span>Documents</span><span>{plan.document_limit?.toLocaleString?.() ?? plan.document_limit}</span></div>
                  <div className="flex justify-between"><span>Total tokens</span><span>{(plan.total_token_limit ?? plan.token_limit)?.toLocaleString?.() ?? (plan.total_token_limit ?? plan.token_limit)}</span></div>
                  {typeof (plan.per_document_char_limit ?? plan.max_doc_characters) === 'number' && (
                    <div className="flex justify-between"><span>Max characters per doc</span><span>{(plan.per_document_char_limit ?? plan.max_doc_characters)?.toLocaleString?.()}</span></div>
                  )}
                </div>

                <button onClick={() => handleCta(plan.name)} className="w-full px-4 py-2 rounded-lg bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] text-white font-medium hover:from-[#c4b5fd] hover:to-[#a78bfa] transition">
                  {plan.name.toLowerCase() === "custom" ? "Contact Sales" : "Get Started"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      
      {verifyingSubscription && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[9999]">
          <div className="bg-[#1a1a1a] rounded-lg p-8 border border-white/10 text-center max-w-md mx-4">
            <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <h3 className="text-xl font-bold text-white mb-2">Activating Subscription</h3>
            <p className="text-white/70 text-sm">Please wait while we confirm your subscription...</p>
          </div>
        </div>
      )}
      
      {showLoginModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => {
          setShowLoginModal(false)
          setPendingPayment(null)
        }}>
          <div className="bg-[#1a1a1a] rounded-lg p-6 w-full max-w-md mx-4 border border-white/10" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold text-white mb-2">Login Required</h2>
            <p className="text-white/70 text-sm mb-6">Please login to continue with payment</p>
            <LoginForm 
              className="w-full"
              onSuccess={() => {
                // LoginForm already updated session and dispatched auth-change
                // Our useEffect will detect and continue payment automatically
                // GoogleSSOButton inside LoginForm will also respect this onSuccess
              }}
            />
            <button
              onClick={() => {
                setShowLoginModal(false)
                setPendingPayment(null)
              }}
              className="mt-4 w-full px-4 py-2 border border-white/20 rounded-lg text-white hover:bg-white/10 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  )
}


