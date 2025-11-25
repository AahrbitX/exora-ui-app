import { config } from '../../lib/config'

const API_BASE_URL = config.apiUrl

export interface UserRegistrationStep1 {
  email: string
  password: string
  full_name?: string
  phone?: string
  university?: string
  other_info?: string
}

export interface UserRegistrationStep2 {
  user_id: string
  passport?: string
  english_exam?: string
  english_score?: string
  gre?: string
  gre_score?: string
  planning_usa?: string
}

export interface UserRegistrationStep3 {
  user_id: string
  cgpa?: string
  country?: string
  course?: string
  degree_type?: string
  financial_need?: string
  gender?: string
}

export interface UserRegistrationStep4 {
  user_id: string
}

export interface UserLoginRequest {
  email: string
  password: string
}

// Google SSO Interfaces
export interface GoogleAuthResponse {
  auth_url: string
  state: string
}

export interface GoogleCallbackRequest {
  code: string
  state: string
}

export interface GoogleCallbackResponse {
  success: boolean
  message: string
  data: {
    user_id?: string
    email?: string
    org_id?: string
    role?: string
    full_name?: string
    is_new_user?: boolean
    access_token?: string
    refresh_token?: string
    expires_in?: number
    token_type?: string
    google_id?: string
    google_user_info?: {
      email: string
      name: string
      google_id: string
      picture?: string
    }
    redirect_to_onboarding?: boolean
  }
}

export interface GoogleCreateOrgRequest {
  org_name: string
  google_user_info: {
    email: string
    name: string
    google_id: string
    picture?: string
  }
  access_token: string
}

export interface GoogleCreateOrgResponse {
  success: boolean
  message: string
  data: {
    organisation: {
      id: string
      name: string
      created_at: string
    }
    user: {
      id: string
      email: string
      full_name: string
      role: string
      org_id: string
    }
    subscription: {
      id: string
      status: string
      plan_name: string
    }
    access_token: string
    google_id: string
  }
}

export interface GoogleVerifyRequest {
  access_token: string
}

export interface GoogleVerifyResponse {
  success: boolean
  message: string
  data: {
    user_id: string
    email: string
    org_id: string
    role: string
    full_name: string
    google_info: any
  }
}

export interface GoogleCompleteOnboardingRequest {
  org_name: string
  google_user_info: {
    email: string
    name: string
    google_id: string
    picture?: string
  }
  access_token: string
  onboarding_data: {
    phone?: string
    password?: string
    university?: string
    other?: string
    passport?: string
    english_exam?: string
    english_score?: string
    gre?: string
    gre_score?: string
    planning_usa?: string
    cgpa?: string
    country?: string
    course?: string
    degree_type?: string
    financial_need?: string
    gender?: string
  }
}

export interface GoogleCompleteOnboardingResponse {
  success: boolean
  message: string
  data: {
    organisation: {
      id: string
      name: string
      created_at: string
    }
    user: {
      id: string
      email: string
      full_name: string
      role: string
      org_id: string
      phone?: string
    }
    subscription: {
      id: string
      status: string
      plan_name: string
    }
    access_token: string
    google_id: string
  }
}

export interface UserProfileUpdate {
  user_id: string
  full_name?: string
  phone?: string
  university?: string
  other_info?: string
  passport?: string
  english_exam?: string
  english_score?: string
  gre?: string
  gre_score?: string
  planning_usa?: string
  cgpa?: string
  country?: string
  course?: string
  degree_type?: string
  financial_need?: string
  gender?: string
}

export interface UserResponse {
  id: string
  email: string
  name?: string
  full_name?: string
  phone?: string
  university?: string
  other_info?: string
  passport?: string
  english_exam?: string
  english_score?: string
  gre?: string
  gre_score?: string
  planning_usa?: string
  cgpa?: string
  country?: string
  course?: string
  degree_type?: string
  financial_need?: string
  gender?: string
  profile_completed: boolean
  registration_step: number
  created_at?: string
  updated_at?: string
  access_token?: string
  refresh_token?: string
  expires_in?: number
  token_type?: string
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

// Helper to get authorization header
function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('exora:access_token')
  if (token) {
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  }
  return {
    'Content-Type': 'application/json'
  }
}

export const userApi = {
  async registerStep1(data: UserRegistrationStep1): Promise<UserResponse> {
    const response = await fetch(`${API_BASE_URL}/register/step1`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },

  async registerStep2(data: UserRegistrationStep2): Promise<UserResponse> {
    const response = await fetch(`${API_BASE_URL}/register/step2`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },

  async registerStep3(data: UserRegistrationStep3): Promise<UserResponse> {
    const response = await fetch(`${API_BASE_URL}/register/step3`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },

  async registerStep4(data: UserRegistrationStep4): Promise<UserResponse> {
    const response = await fetch(`${API_BASE_URL}/register/step4`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },

  async login(data: UserLoginRequest): Promise<{ success: boolean; message: string; data: UserResponse }> {
    const response = await fetch(`${API_BASE_URL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })
    const result = await handleResponse(response)
    
    // Store tokens
    if (result.data.access_token && typeof window !== 'undefined') {
      import('../utils/tokenManager').then(({ TokenManager }) => {
        TokenManager.setTokens(
          result.data.access_token!,
          result.data.refresh_token!,
          result.data.expires_in || 86400
        )
      })
    }
    
    return result
  },

  async updateProfile(data: UserProfileUpdate): Promise<UserResponse> {
    const response = await fetch(`${API_BASE_URL}/profile/update`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },

  async getProfile(userId: string): Promise<UserResponse> {
    const response = await fetch(`${API_BASE_URL}/profile/${userId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    })
    return handleResponse(response)
  },

  // Google SSO methods
  async initiateGoogleAuth(): Promise<GoogleAuthResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/google`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    })
    return handleResponse(response)
  },

  async handleGoogleCallback(data: GoogleCallbackRequest): Promise<GoogleCallbackResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/google/callback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },

  async createOrgWithGoogleUser(data: GoogleCreateOrgRequest): Promise<GoogleCreateOrgResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/google/create-org`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },

  async completeGoogleOnboarding(data: GoogleCompleteOnboardingRequest): Promise<GoogleCompleteOnboardingResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/google/complete-onboarding`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },

  async verifyGoogleToken(data: GoogleVerifyRequest): Promise<GoogleVerifyResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/google/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },
}

