// API functions for plan and subscription data
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
import { TokenManager } from '../utils/tokenManager'

export interface Plan {
  id: string
  name: string
  plan_name?: string
  document_limit: number
  token_limit: number
  // explicit alias from backend: total tokens available
  total_token_limit?: number
  // explicit alias from backend: per-document character limit
  per_document_char_limit?: number
  // extended fields from backend
  max_input_token?: number
  max_output_token?: number
  max_documents?: number
  max_doc_characters?: number
  max_websites?: number
  domains_limit?: number
  features?: any
  allow_upload_file?: boolean
  allow_url_ingest?: boolean
  allow_copy_paste?: boolean
  allow_custom_branding?: boolean
  allow_custom_ui?: boolean
  allow_agent_settings?: boolean
  allow_customize_settings?: boolean
  price: number
  monthly_price?: number
  daily_price?: number
  billing_duration_months?: number  // Subscription duration in months (default: 12)
  description: string
  is_active: boolean
}

export interface UserSubscription {
  subscription_id: string
  status: string
  starts_at?: string
  expires_at?: string
  remaining_days?: number
  is_expired?: boolean
  plan: Plan
  org_id: string
}

export interface PlansResponse {
  success: boolean
  data: Plan[]
  error?: string
}

export interface SubscriptionResponse {
  success: boolean
  data: UserSubscription
  error?: string
}

export interface UserUsageStats {
  user_id: string
  email: string
  org_id: string
  role: string
  session_count: number
  total_messages: number
  documents_count?: number
  last_login_at: string
  created_at: string
}

export interface UsageStatsResponse {
  success: boolean
  data: UserUsageStats
  error?: string
}

export interface OrgUsageStats {
  total_sessions: number
  total_input_tokens: number
  total_output_tokens: number
  avg_response_time_ms: number
  max_response_time_ms: number
  unique_users: number
  top_questions: any[]
  daily_usage: any[]
  weekly_usage: any[]
  monthly_usage: any[]
}

export interface OrgUsageResponse {
  success: boolean
  data: OrgUsageStats
  error?: string
}

export interface UserProfile {
  user_id: string
  email: string
  org_id: string
  role: string
  full_name: string | null
  phone: string | null
  last_login_at: string | null
  created_at: string | null
}

export interface UserProfileResponse {
  success: boolean
  data: UserProfile
  error?: string
}

export interface UpdateProfileRequest {
  full_name?: string
  phone?: string
}

export interface UpdateProfileResponse {
  success: boolean
  message: string
  data: {
    user_id: string
    email: string
    full_name: string | null
    phone: string | null
    updated_at: string | null
  }
  error?: string
}

export interface UsageAnalytics {
  total_sessions: number
  total_input_tokens: number
  total_output_tokens: number
  avg_response_time_ms: number
  max_response_time_ms: number
  unique_users: number
  top_questions: string[]
  daily_usage: Array<{date: string, count: number}>
  weekly_usage: Array<{week: string, count: number}>
  monthly_usage: Array<{month: string, count: number}>
}

export interface UsageAnalyticsResponse {
  success: boolean
  data: UsageAnalytics
  error?: string
}

export interface WebsiteConfig {
  id: string
  domain: string
  cors_enabled: boolean
  widget_enabled: boolean
  widget_position: string
  widget_theme: string
  is_active: boolean
  created_at: string | null
}

export interface IntegrationType {
  name: string
  display_name: string
  description: string
  icon_url: string
}

export interface Integration {
  id: string
  name: string
  status: string
  integration_type: IntegrationType
  website_configs: WebsiteConfig[]
  last_sync_at: string | null
  created_at: string | null
}

// Document and Chunk interfaces
export interface DocumentChunk {
  id: string
  document_id: string
  text: string
  section?: string
  page_number?: number
  created_at: string
  updated_at: string
}

export interface OrgDocument {
  id: string
  org_id: string
  name: string
  file_type: string
  storage_path: string
  uploaded_by_user_id?: string
  uploaded_by_org_user_id?: string
  created_at: string
  updated_at: string
  chunks?: DocumentChunk[]
}

export interface DocumentsResponse {
  success: boolean
  data: OrgDocument[]
  error?: string
}

export interface IndividualChunksResponse {
  success: boolean
  data: Array<{
    id: string
    document_id: string
    text: string
    section: string
    page_number?: number
    created_at: string
  }>
  error?: string
}

export interface UploadResponse {
  success: boolean
  data: {
    message: string
    session_id?: string
    document_id: string
  }
  error?: string
}

export interface ScrapeResponse {
  success: boolean
  data: {
    message: string
    session_id?: string
    document_id: string
  }
  error?: string
}

export interface IntegrationsResponse {
  success: boolean
  data: Integration[]
  error?: string
}

export interface DeleteChunkResponse {
  success: boolean
  data: {
    message: string
  }
  error?: string
}

export interface CreateWebsiteIntegrationRequest {
  name?: string
  domain?: string
  cors_enabled?: boolean
  widget_enabled?: boolean
  widget_position?: string
  widget_theme?: string
  configuration?: any
}

export interface CreateWebsiteIntegrationResponse {
  success: boolean
  message: string
  data: {
    integration_id: string
    name: string
    status: string
  }
  error?: string
}

export const plansApi = {
  // Create payment order via backend Payment-System proxy
  async createPaymentOrder(params: { userId: string; planId?: string; planName?: string; amount?: number; productImage?: string }): Promise<{ 
    success: boolean
    data?: {
      razorpay_order_id?: string
      transaction_id?: string
      amount?: number
      currency?: string
      razorpay_key_id?: string
      upgrade_type?: "upgrade" | "renewal" | "new"
      pro_rated_amount?: number
      yearly_amount?: number
      remaining_days?: number
      old_monthly_price?: number
      new_monthly_price?: number
      old_daily_price?: number
      new_daily_price?: number
      monthly_price?: number
      billing_duration_months?: number
      actual_amount_rupees?: number  // Actual amount to be charged (may be capped)
      amount_capped?: boolean  // Whether amount was capped due to limits
      original_pro_rated_amount?: number  // Original pro-rated amount before capping
    }
    error?: string
    code?: string
    is_same_plan?: boolean
    current_plan_name?: string
  }> {
    try {
      if (!params.userId) return { success: false, error: 'Missing userId' }
      const auth = TokenManager.getAuthorizationHeader()
      
      // Log for debugging
      if (!auth) {
        console.warn('No authorization token found when creating payment order')
      }
      
      const response = await fetch(`${API_BASE_URL}/payments/create-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        },
        body: JSON.stringify({
          user_id: params.userId,
          plan_id: params.planId,
          plan_name: params.planName,
          product_image: params.productImage,
          // Note: amount is NOT sent - backend calculates from plan price in database
        }),
      })
      const data = await response.json()
      
      // Handle 401 specifically - user needs to login
      if (response.status === 401 || data?.detail?.includes('Login required') || data?.detail?.includes('Invalid or expired token')) {
        return { 
          success: false, 
          error: 'Login required to proceed with payment',
          code: 'LOGIN_REQUIRED'
        }
      }
      
      if (!response.ok || data?.success === false) {
        return { 
          success: false, 
          error: data?.error || data?.detail || `HTTP ${response.status}`, 
          code: data?.code,
          is_same_plan: data?.is_same_plan,
          current_plan_name: data?.current_plan_name
        }
      }
      return { success: true, data: data.data }
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Unknown error' }
    }
  },

  // Verify payment and activate subscription
  async verifyPayment(params: { userId: string; planId?: string; planName?: string; razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string; transaction_id: string }): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/payments/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        },
        body: JSON.stringify({
          user_id: params.userId,
          plan_id: params.planId,
          plan_name: params.planName,
          razorpay_order_id: params.razorpay_order_id,
          razorpay_payment_id: params.razorpay_payment_id,
          razorpay_signature: params.razorpay_signature,
          transaction_id: params.transaction_id,
        }),
      })
      const data = await response.json()
      if (!response.ok || data?.success === false) {
        return { success: false, error: data?.error || `HTTP ${response.status}` }
      }
      return { success: true, data: data.data }
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Unknown error' }
    }
  },

  // Preview payment price calculation WITHOUT creating a Razorpay order
  // This ensures frontend displays the exact same price that will be charged
  async previewPaymentPrice(params: { userId: string; planId?: string; planName?: string }): Promise<{ 
    success: boolean
    data?: {
      upgrade_type?: "upgrade" | "renewal" | "new"
      pro_rated_amount?: number
      yearly_amount?: number
      remaining_days?: number
      old_monthly_price?: number
      new_monthly_price?: number
      old_daily_price?: number
      new_daily_price?: number
      billing_duration_months?: number
      actual_amount_rupees?: number  // Actual amount to be charged
      amount_paise?: number
    }
    error?: string
    code?: string
  }> {
    try {
      if (!params.userId) return { success: false, error: 'Missing userId' }
      const auth = TokenManager.getAuthorizationHeader()
      
      const response = await fetch(`${API_BASE_URL}/payments/preview-price`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        },
        body: JSON.stringify({
          user_id: params.userId,
          plan_id: params.planId,
          plan_name: params.planName,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Network error' }))
        return { success: false, error: errorData.error || `HTTP ${response.status}` }
      }

      const result = await response.json()
      return result
    } catch (error: any) {
      console.error('Preview payment price error:', error)
      return { success: false, error: error.message || 'Failed to preview payment price' }
    }
  },
  // Get all available plans
  async getAllPlans(): Promise<PlansResponse> {
    try {
      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/plans`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return data
    } catch (error) {
      console.error('Error fetching plans:', error)
      return {
        success: false,
        data: [],
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Get user's current subscription
  async getUserSubscription(userId: string): Promise<SubscriptionResponse> {
    try {
      // Skip API call if userId is not provided or invalid
      if (!userId || userId === 'undefined' || typeof userId !== 'string' || userId.trim() === '') {
        return {
          success: false,
          data: {} as UserSubscription,
          error: 'No user ID provided'
        }
      }

      const auth = TokenManager.getAuthorizationHeader()
      
      // If no auth token, user is not logged in
      if (!auth) {
        return {
          success: false,
          data: {} as UserSubscription,
          error: 'Unauthorized - Please login'
        }
      }

      const response = await fetch(`${API_BASE_URL}/user-subscription/${userId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: auth,
        },
      })

      if (!response.ok) {
        // Handle all error statuses gracefully
        if (response.status === 404) {
          return {
            success: false,
            data: {} as UserSubscription,
            error: 'No subscription found'
          }
        }
        if (response.status === 401 || response.status === 403) {
          return {
            success: false,
            data: {} as UserSubscription,
            error: 'Unauthorized - Please login'
          }
        }
        // For any other error, return gracefully instead of throwing
        return {
          success: false,
          data: {} as UserSubscription,
          error: `Failed to fetch subscription: HTTP ${response.status}`
        }
      }

      const data = await response.json()
      return data
    } catch (error) {
      console.error('Error fetching user subscription:', error)
      return {
        success: false,
        data: {} as UserSubscription,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Get user statistics
  async getUserStats(userId: string): Promise<UsageStatsResponse> {
    try {
      if (!userId || userId === 'undefined') {
        return {
          success: false,
          data: {} as UserUsageStats,
          error: 'No user ID provided'
        }
      }

      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/user-stats/${userId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return { success: true, data }
    } catch (error) {
      console.error('Error fetching user stats:', error)
      return {
        success: false,
        data: {} as UserUsageStats,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Get organization usage statistics
  async getOrgUsage(orgId: string): Promise<OrgUsageResponse> {
    try {
      if (!orgId || orgId === 'undefined') {
        return {
          success: false,
          data: {} as OrgUsageStats,
          error: 'No organization ID provided'
        }
      }

      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/usage/${orgId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return { success: true, data }
    } catch (error) {
      console.error('Error fetching org usage:', error)
      return {
        success: false,
        data: {} as OrgUsageStats,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Get user profile
  async getUserProfile(userId: string): Promise<UserProfileResponse> {
    try {
      if (!userId || userId === 'undefined') {
        return {
          success: false,
          data: {} as UserProfile,
          error: 'No user ID provided'
        }
      }

      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/user-profile/${userId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return data
    } catch (error) {
      console.error('Error fetching user profile:', error)
      return {
        success: false,
        data: {} as UserProfile,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Update user profile
  async updateUserProfile(userId: string, profileData: UpdateProfileRequest): Promise<UpdateProfileResponse> {
    try {
      if (!userId || userId === 'undefined') {
        return {
          success: false,
          message: 'No user ID provided',
          data: {} as any,
          error: 'No user ID provided'
        }
      }

      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/user-profile/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        },
        body: JSON.stringify(profileData)
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return data
    } catch (error) {
      console.error('Error updating user profile:', error)
      return {
        success: false,
        message: 'Failed to update profile',
        data: {} as any,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Get usage analytics for charts
  async getUsageAnalytics(orgId: string): Promise<UsageAnalyticsResponse> {
    try {
      if (!orgId || orgId === 'undefined') {
        return {
          success: false,
          data: {} as UsageAnalytics,
          error: 'No organization ID provided'
        }
      }

      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/usage-analytics/${orgId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return data
    } catch (error) {
      console.error('Error fetching usage analytics:', error)
      return {
        success: false,
        data: {} as UsageAnalytics,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Get organization integrations
  async getIntegrations(orgId: string): Promise<IntegrationsResponse> {
    try {
      if (!orgId || orgId === 'undefined') {
        return {
          success: false,
          data: [],
          error: 'No organization ID provided'
        }
      }

      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/integrations/${orgId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return data
    } catch (error) {
      console.error('Error fetching integrations:', error)
      return {
        success: false,
        data: [],
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Create website integration
  async createWebsiteIntegration(orgId: string, integrationData: CreateWebsiteIntegrationRequest): Promise<CreateWebsiteIntegrationResponse> {
    try {
      if (!orgId || orgId === 'undefined') {
        return {
          success: false,
          message: 'No organization ID provided',
          data: {} as any,
          error: 'No organization ID provided'
        }
      }

      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/integrations/${orgId}/website`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        },
        body: JSON.stringify(integrationData)
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return data
    } catch (error) {
      console.error('Error creating website integration:', error)
      return {
        success: false,
        message: 'Failed to create website integration',
        data: {} as any,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Get organization documents
  async getOrgDocuments(orgId: string): Promise<DocumentsResponse> {
    try {
      if (!orgId || orgId === 'undefined') {
        return {
          success: false,
          data: [],
          error: 'No organization ID provided'
        }
      }

      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/org-documents/${orgId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        }
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const backendResponse = await response.json()
      // Transform backend response to frontend format
      return {
        success: true,
        data: backendResponse.documents || []
      }
    } catch (error) {
      console.error('Error fetching organization documents:', error)
      return {
        success: false,
        data: [],
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },


  // Get chunks for a specific document
  async getDocumentChunksById(documentId: string): Promise<IndividualChunksResponse> {
    try {
      if (!documentId || documentId === 'undefined') {
        return {
          success: false,
          data: [],
          error: 'No document ID provided'
        }
      }

      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/chunks/document/${documentId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        }
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const backendResponse = await response.json()
      console.log('Document chunks response:', backendResponse)
      
      return {
        success: true,
        data: backendResponse.chunks || []
      }
    } catch (error) {
      console.error('Error fetching document chunks:', error)
      return {
        success: false,
        data: [],
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Update document chunk
  async updateChunk(chunkId: string, text: string, section?: string): Promise<{ success: boolean; error?: string }> {
    try {
      const requestData = {
        updates: [{
          id: chunkId,
          text: text,
          section: section || 'General'
        }]
      }

      console.log('Updating chunk:', requestData)

      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/edit-knowledge-base`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        },
        body: JSON.stringify(requestData)
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('Update chunk API error:', response.status, errorText)
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const backendResponse = await response.json()
      console.log('Update chunk API response:', backendResponse)
      
      return {
        success: backendResponse.success === true
      }
    } catch (error) {
      console.error('Error updating chunk:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Delete document
  async deleteDocument(documentId: string): Promise<{ success: boolean; error?: string }> {
    try {
      console.log('Deleting document:', documentId)

      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/documents/${documentId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        }
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('Delete document API error:', response.status, errorText)
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const backendResponse = await response.json()
      console.log('Delete document API response:', backendResponse)
      
      return {
        success: backendResponse.success === true
      }
    } catch (error) {
      console.error('Error deleting document:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Paste text content
  async pasteText(title: string, chunks: Array<{section: string, content: string}>, orgId: string, userId: string, email: string, name: string, role: string): Promise<{ success: boolean; error?: string; documentId?: string; chunksCreated?: number }> {
    try {
      console.log('Pasting text content:', { title, chunksCount: chunks.length })

      const formData = new FormData()
      formData.append('title', title)
      formData.append('chunks_data', JSON.stringify(chunks))
      formData.append('org_id', orgId)
      formData.append('user_id', userId)
      formData.append('email', email)
      formData.append('name', name)
      formData.append('role', role)

      const response = await fetch(`${API_BASE_URL}/paste-text`, {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('Paste text API error:', response.status, errorText)
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const backendResponse = await response.json()
      console.log('Paste text API response:', backendResponse)
      
      return {
        success: backendResponse.success === true,
        documentId: backendResponse.document_id,
        chunksCreated: backendResponse.chunks_created
      }
    } catch (error) {
      console.error('Error pasting text:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Upload document with streaming progress
  async uploadDocumentStream(file: File, orgId: string, userId: string, email: string, name: string, role: string, fileType: string, channel: string, onProgress: (progress: any) => void): Promise<UploadResponse> {
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('org_id', orgId)
      formData.append('user_id', userId)
      formData.append('email', email)
      formData.append('name', name)
      formData.append('role', role)
      formData.append('file_type', fileType)
      formData.append('channel', channel)

      console.log('Uploading document with streaming:', {
        filename: file.name,
        fileSize: file.size,
        orgId,
        userId
      })

      const response = await fetch(`${API_BASE_URL}/upload-stream`, {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('Upload stream API error:', response.status, errorText)
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()
      let result: UploadResponse | null = null

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value)
          const lines = chunk.split('\n')
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6))
                console.log('Upload stream progress:', data)
                
                if (data.type === 'progress') {
                  onProgress(data)
                } else if (data.type === 'complete') {
                  result = {
                    success: true,
                    data: {
                      message: data.result.message || 'Document uploaded successfully',
                      session_id: data.result.session_id,
                      document_id: data.result.document_id
                    }
                  }
                } else if (data.type === 'error') {
                  throw new Error(data.message)
                }
              } catch (parseError) {
                console.warn('Failed to parse upload stream data:', parseError)
              }
            }
          }
        }
      }

      if (!result) {
        throw new Error('No result received from upload stream')
      }

      return result
    } catch (error) {
      console.error('Error uploading document stream:', error)
      return {
        success: false,
        data: {
          message: 'Failed to upload document',
          document_id: ''
        },
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Upload document (legacy non-streaming version)
  async uploadDocument(file: File, orgId: string, userId: string, email: string, name: string, role: string, fileType: string, channel: string): Promise<UploadResponse> {
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('org_id', orgId)
      formData.append('user_id', userId)
      formData.append('email', email)
      formData.append('name', name)
      formData.append('role', role)
      formData.append('file_type', fileType)
      formData.append('channel', channel)

      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const backendResponse = await response.json()
      // Transform backend response to frontend format
      return {
        success: backendResponse.status === 'success',
        data: {
          message: backendResponse.message || 'Document uploaded successfully',
          session_id: backendResponse.session_id,
          document_id: backendResponse.document_id
        },
        error: backendResponse.status !== 'success' ? backendResponse.message : undefined
      }
    } catch (error) {
      console.error('Error uploading document:', error)
      return {
        success: false,
        data: {
          message: 'Failed to upload document',
          document_id: ''
        },
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Scrape website content with streaming progress
  async scrapeWebsiteStream(url: string, orgId: string, userId: string, email: string, name: string, role: string, channel: string, onProgress: (progress: any) => void): Promise<ScrapeResponse> {
    try {
      const requestData = {
        url,
        max_depth: 2,
        org_id: orgId,
        user_id: userId,
        email,
        name,
        role,
        file_type: 'website',
        channel
      }
      
      console.log('Scraping website with streaming:', requestData)

      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/deep-scrape-stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        },
        body: JSON.stringify(requestData)
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('Scrape stream API error:', response.status, errorText)
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()
      let result: ScrapeResponse | null = null

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value)
          const lines = chunk.split('\n')
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6))
                console.log('Stream progress:', data)
                
                if (data.type === 'progress') {
                  onProgress(data)
                } else if (data.type === 'complete') {
                  result = {
                    success: true,
                    data: {
                      message: 'Website scraped successfully',
                      session_id: data.result.session_id,
                      document_id: data.result.document_id
                    }
                  }
                } else if (data.type === 'error') {
                  throw new Error(data.message)
                }
              } catch (parseError) {
                console.warn('Failed to parse stream data:', parseError)
              }
            }
          }
        }
      }

      if (!result) {
        throw new Error('No result received from stream')
      }

      return result
    } catch (error) {
      console.error('Error scraping website stream:', error)
      return {
        success: false,
        data: {
          message: 'Failed to scrape website',
          document_id: ''
        },
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Scrape website content (legacy non-streaming version)
  async scrapeWebsite(url: string, orgId: string, userId: string, email: string, name: string, role: string, channel: string): Promise<ScrapeResponse> {
    try {
      const requestData = {
        url,
        max_depth: 2,
        org_id: orgId,
        user_id: userId,
        email,
        name,
        role,
        file_type: 'website',
        channel
      }
      
      console.log('Scraping website with data:', requestData)

      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/deep-scrape`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        },
        body: JSON.stringify(requestData)
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('Scrape API error:', response.status, errorText)
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const backendResponse = await response.json()
      console.log('Scrape API response:', backendResponse)
      
      // Transform backend response to frontend format
      return {
        success: backendResponse.status === 'success',
        data: {
          message: backendResponse.message || 'Website scraped successfully',
          session_id: backendResponse.session_id,
          document_id: backendResponse.document_id
        },
        error: backendResponse.status !== 'success' ? backendResponse.message : undefined
      }
    } catch (error) {
      console.error('Error scraping website:', error)
      return {
        success: false,
        data: {
          message: 'Failed to scrape website',
          document_id: ''
        },
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Delete chunk
  async deleteChunk(chunkId: string): Promise<DeleteChunkResponse> {
    try {
      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/chunks/${chunkId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        }
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const backendResponse = await response.json()
      // Transform backend response to frontend format
      return {
        success: backendResponse.success === true,
        data: {
          message: backendResponse.success ? 'Chunk deleted successfully' : 'Failed to delete chunk'
        },
        error: backendResponse.success !== true ? 'Failed to delete chunk' : undefined
      }
    } catch (error) {
      console.error('Error deleting chunk:', error)
      return {
        success: false,
        data: {
          message: 'Failed to delete chunk'
        },
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Get plan usage (documents, domains counts and limits)
  async getPlanUsage(userId: string): Promise<{ success: boolean; data?: { documents: { current: number; limit: number; remaining: number; plan_name?: string }; domains: { current: number; limit: number; remaining: number; plan_name?: string } }; error?: string }> {
    try {
      if (!userId) return { success: false, error: 'Missing userId' }
      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/plan-usage/${userId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(auth ? { Authorization: auth } : {}),
        },
      })
      const data = await response.json()
      if (!response.ok || data?.success === false) {
        return { success: false, error: data?.error || data?.detail || `HTTP ${response.status}` }
      }
      return { success: true, data: data.data }
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Unknown error' }
    }
  },
}
