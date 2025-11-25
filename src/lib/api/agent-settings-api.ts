// API functions for agent settings
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
import { TokenManager } from '../utils/tokenManager'

export interface AgentSettings {
  id?: string
  org_id: string
  model_name?: string
  system_prompt?: string
  user_prompt_template?: string
  prompt_structure?: string
  enabled_tools?: string[]
  tool_schemas?: any[]
  max_context_chunks?: number
  max_chunk_length?: number
  max_history_items?: number
  temperature?: number
  is_active?: boolean
  created_at?: string
  updated_at?: string
}

export interface AgentSettingsResponse {
  success: boolean
  data: AgentSettings | null
  message?: string
  error?: string
}

export interface AvailableModel {
  value: string
  label: string
  description: string
}

export interface AvailableModelsResponse {
  success: boolean
  data: AvailableModel[]
  default: string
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

export const agentSettingsApi = {
  /**
   * Get agent settings for an organization
   */
  async getAgentSettings(orgId: string): Promise<AgentSettingsResponse> {
    return apiRequest<AgentSettingsResponse>(`/agent-settings/${orgId}`)
  },

  /**
   * Create or update agent settings
   */
  async updateAgentSettings(
    orgId: string,
    settings: Partial<AgentSettings>
  ): Promise<AgentSettingsResponse> {
    return apiRequest<AgentSettingsResponse>(`/agent-settings/${orgId}`, {
      method: 'POST',
      body: JSON.stringify(settings),
    })
  },

  /**
   * Reset agent settings to defaults
   */
  async resetAgentSettings(orgId: string): Promise<{ success: boolean; message: string }> {
    return apiRequest<{ success: boolean; message: string }>(
      `/agent-settings/${orgId}`,
      {
        method: 'DELETE',
      }
    )
  },

  /**
   * Get list of available AI models
   */
  async getAvailableModels(): Promise<AvailableModelsResponse> {
    return apiRequest<AvailableModelsResponse>('/agent-settings/models')
  },
}

