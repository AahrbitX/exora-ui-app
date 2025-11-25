import { config } from '../../lib/config'
import { userSessionService } from '../services/userSession'
import { TokenManager } from '../utils/tokenManager'

const API_BASE_URL = config.apiUrl

export interface ChatRequest {
  user_input: string
  session_id?: string
  org_id?: string
  user_id?: string
}

export interface Citation {
  source_number: number
  url?: string
  anchor?: string
  title?: string
}

export interface ToolResponse {
  answer_html: string
  citations: Citation[]
  confidence_score: number
  next_questions?: string[]
}

export interface GracefulFailureResponse {
  reason: string
  suggested_actions?: string[]
}

export interface ChatResponse {
  question: string
  answer: string
  context: any[]
  history: any[]
  response_type: 'tool_response' | 'markdown' | 'fallback' | 'error'
  citations: Citation[]
  confidence_score: number
  next_questions: string[]
  suggested_links: string[]
  session_id: string
  // Tool schema responses
  tool_response?: ToolResponse
  graceful_failure?: GracefulFailureResponse
  // Markdown content for non-tool responses
  markdown_content?: string
  metadata: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
    response_time_ms: number
    session_id: string
    user_id: string
    org_id: string
  }
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  token_count?: number
  // Response metadata for assistant messages
  response_type?: 'tool_response' | 'markdown' | 'fallback' | 'error'
  citations?: Citation[]
  confidence_score?: number
  next_questions?: string[]
  tool_response?: ToolResponse
  graceful_failure?: GracefulFailureResponse
  markdown_content?: string
}

export interface ChatHistoryResponse {
  session_id: string
  user_id: string
  org_id: string
  title?: string
  started_at: string
  last_active_at: string
  messages: ChatMessage[]
  total_messages: number
}

export interface ChatSession {
  session_id: string
  title?: string
  started_at: string
  last_active_at: string
  message_count: number
  preview: string
}

export interface UserChatSessionsResponse {
  user_id: string
  sessions: ChatSession[]
  total_sessions: number
  limit: number
  offset: number
}

export class ApiError extends Error {
  statusCode: number
  constructor(message: string, statusCode: number) {
    super(message)
    this.name = "ApiError"
    this.statusCode = statusCode
  }
}

async function handleResponse(response: Response) {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: 'Unknown error' }))
    throw new ApiError(errorData.message || `HTTP ${response.status}`, response.status)
  }
  return response.json()
}

export const chatApi = {
  async sendMessage(data: ChatRequest): Promise<ChatResponse> {
    const auth = TokenManager.getAuthorizationHeader()
    const response = await fetch(`${API_BASE_URL}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(auth ? { Authorization: auth } : {}),
      },
      body: JSON.stringify(data),
      credentials: 'include',
    })
    return handleResponse(response)
  },

  async chat(query: string): Promise<ChatResponse | null> {
    let session_id = null
    if (typeof window !== "undefined") {
      session_id = sessionStorage.getItem("session_id")
      console.log("Session ID:", session_id)
    } else {
      console.error("sessionStorage is not available in the current environment.")
    }

    // Get user data from session service
    const userData = userSessionService.getUserDataForAPI()
    if (!userData) {
      throw new ApiError("Please log in to use chat.", 401)
    }

    try {
      const auth = TokenManager.getAuthorizationHeader()
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(auth ? { Authorization: auth } : {}),
        },
        body: JSON.stringify({
          user_input: query,
          session_id: session_id,
          user_id: userData.user_id,
          org_id: userData.org_id
        }),
        credentials: "include",
      })

      if (response.ok) {
        const result = await handleResponse(response)
        console.log(result.session_id)
        return result
      } else {
        const errorResponse = await response.json().catch(() => ({ message: 'Unknown error' }))
        console.log(errorResponse)
        throw new ApiError(errorResponse.message || 'Chat failed', response.status)
      }
    } catch (error) {
      console.error("Chat error:", error)
      if (error instanceof ApiError) {
        throw error
      }
      throw new ApiError("An error occurred during chat. Please try again later.", 500)
    }
  },

  async getChatHistory(sessionId: string): Promise<ChatHistoryResponse> {
    const auth = TokenManager.getAuthorizationHeader()
    // Use user-chat-history endpoint for agent page (user-based sessions only)
    const response = await fetch(`${API_BASE_URL}/user-chat-history/${sessionId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(auth ? { Authorization: auth } : {}),
      },
    })
    return handleResponse(response)
  },

  async getUserChatSessions(userId: string, limit: number = 20, offset: number = 0): Promise<UserChatSessionsResponse> {
    const auth = TokenManager.getAuthorizationHeader()
    const response = await fetch(`${API_BASE_URL}/user-chat-sessions/${userId}?limit=${limit}&offset=${offset}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(auth ? { Authorization: auth } : {}),
      },
    })
    return handleResponse(response)
  },

  async createChatSession(userId: string, orgId: string): Promise<{ success: boolean; session_id: string; created_at: string }> {
    const auth = TokenManager.getAuthorizationHeader()
    const response = await fetch(`${API_BASE_URL}/create-chat-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(auth ? { Authorization: auth } : {}),
      },
      body: JSON.stringify({ user_id: userId, org_id: orgId }),
    })
    return handleResponse(response)
  },
}

