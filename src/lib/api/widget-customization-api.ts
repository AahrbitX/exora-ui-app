// API functions for widget customization
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
import { TokenManager } from '../utils/tokenManager'

export interface WidgetCustomization {
  id?: string
  org_id: string
  integration_id?: string
  widget_position?: string
  widget_theme?: string
  primary_color?: string
  secondary_color?: string
  background_color?: string
  text_color?: string
  border_radius?: number
  font_family?: string
  font_size?: number
  custom_css?: string
  enabled_tabs?: string[]
  tab_config?: any
  widget_size?: string
  is_active?: boolean
  created_at?: string
  updated_at?: string
}

export interface WidgetCustomizationResponse {
  success: boolean
  data: WidgetCustomization | null
  message?: string
  error?: string
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = TokenManager.getAccessToken()
  
  if (!token) {
    throw new Error('No access token found')
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers,
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(error.detail || `HTTP error! status: ${response.status}`)
  }

  return response.json()
}

export const widgetCustomizationApi = {
  /**
   * Get widget customization for an organization
   */
  async getWidgetCustomization(
    orgId: string,
    integrationId?: string
  ): Promise<WidgetCustomizationResponse> {
    const params = integrationId ? `?integration_id=${integrationId}` : ''
    return apiRequest<WidgetCustomizationResponse>(
      `/widget-customization/${orgId}${params}`
    )
  },

  /**
   * Create or update widget customization
   */
  async updateWidgetCustomization(
    orgId: string,
    customization: Partial<WidgetCustomization>,
    integrationId?: string
  ): Promise<WidgetCustomizationResponse> {
    const payload = {
      ...customization,
      ...(integrationId && { integration_id: integrationId }),
    }
    return apiRequest<WidgetCustomizationResponse>(
      `/widget-customization/${orgId}`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    )
  },

  /**
   * Reset widget customization to defaults
   */
  async resetWidgetCustomization(
    orgId: string,
    integrationId?: string
  ): Promise<{ success: boolean; message: string }> {
    const params = integrationId ? `?integration_id=${integrationId}` : ''
    return apiRequest<{ success: boolean; message: string }>(
      `/widget-customization/${orgId}${params}`,
      {
        method: 'DELETE',
      }
    )
  },
}

