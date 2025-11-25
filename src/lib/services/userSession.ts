/**
 * User Session Management Service
 * Handles loading user data from database and managing session storage
 */

import { config } from '../config'
import { TokenManager } from '../utils/tokenManager'

const API_BASE_URL = config.apiUrl

export interface User {
  id: string
  email: string
  org_id: string
  role: string
  full_name: string
  phone?: string
  // Backward compatibility
  user_id?: string
}

export interface UserSession {
  user?: User
  user_id?: string  // Backward compatibility
  org_id?: string   // Backward compatibility
  loginTime: string
  authMethod: 'manual' | 'google'
  sessionId?: string
  access_token?: string
  refresh_token?: string
  expires_in?: number
  token_type?: string
}

export interface Organization {
  id: string
  name: string
  description?: string
  is_active: boolean
}

class UserSessionService {
  private static instance: UserSessionService
  private currentUser: UserSession | null = null
  private currentOrg: Organization | null = null

  private constructor() {
    this.loadFromStorage()
  }

  public static getInstance(): UserSessionService {
    if (!UserSessionService.instance) {
      UserSessionService.instance = new UserSessionService()
    }
    return UserSessionService.instance
  }

  /**
   * Load user data from localStorage
   */
  private loadFromStorage(): void {
    // Check if we're in a browser environment
    if (typeof window === 'undefined') {
      return
    }

    try {
      const userData = localStorage.getItem("scholarship-agent:user")
      if (userData) {
        this.currentUser = JSON.parse(userData)
        console.log("User session loaded from storage:", this.currentUser)
      }
    } catch (error) {
      console.error("Error loading user session from storage:", error)
      this.clearSession()
    }
  }

  /**
   * Save user session to localStorage
   */
  private saveToStorage(): void {
    // Check if we're in a browser environment
    if (typeof window === 'undefined') {
      return
    }

    if (this.currentUser) {
      localStorage.setItem("scholarship-agent:user", JSON.stringify(this.currentUser))
    }
  }

  /**
   * Set user session data
   */
  public setUserSession(userData: UserSession): void {
    this.currentUser = userData
    this.saveToStorage()
    console.log("User session set:", userData)
  }

  /**
   * Set current user (helper method for compatibility)
   */
  public setCurrentUser(userData: any): void {
    if (!userData) {
      this.clearSession()
      return
    }
    
    // Convert to UserSession format
    const user: User = {
      id: userData.id || userData.user_id,
      email: userData.email,
      org_id: userData.org_id,
      role: userData.role || 'user',
      full_name: userData.full_name || userData.name,
      phone: userData.phone,
    }
    
    const session: UserSession = {
      user: user,
      loginTime: new Date().toISOString(),
      authMethod: userData.authMethod || 'manual',
      access_token: userData.access_token,
      refresh_token: userData.refresh_token,
      expires_in: userData.expires_in,
      token_type: userData.token_type || 'Bearer',
    }
    
    // IMPORTANT: Also store tokens in TokenManager for API calls (synchronous)
    if (userData.access_token && typeof window !== 'undefined') {
      if (userData.refresh_token && userData.expires_in) {
        TokenManager.setTokens(
          userData.access_token,
          userData.refresh_token,
          userData.expires_in
        )
      } else {
        // Fallback: store just access token
        TokenManager.setToken(userData.access_token)
      }
    }
    
    this.setUserSession(session)
  }

  /**
   * Get current user
   */
  public getCurrentUser(): User | null {
    if (!this.currentUser?.user) {
      return null
    }
    
    const user = this.currentUser.user
    
    // Backward compatibility: handle old format with user_id field
    if (user.user_id && !user.id) {
      user.id = user.user_id
    }
    
    return user
  }

  /**
   * Get current organization ID
   */
  public getCurrentOrgId(): string | null {
    return this.currentUser?.user?.org_id || null
  }

  /**
   * Get current user ID
   */
  public getCurrentUserId(): string | null {
    return this.currentUser?.user?.id || null
  }

  /**
   * Get current organization
   */
  public getCurrentOrganization(): Organization | null {
    return this.currentOrg
  }

  /**
   * Set current organization
   */
  public setCurrentOrganization(org: Organization): void {
    this.currentOrg = org
  }

  /**
   * Check if user is logged in
   */
  public isLoggedIn(): boolean {
    return this.currentUser !== null && this.currentUser.user !== null
  }

  /**
   * Clear user session
   */
  public clearSession(): void {
    this.currentUser = null
    this.currentOrg = null
    
    // Check if we're in a browser environment
    if (typeof window !== 'undefined') {
      localStorage.removeItem("scholarship-agent:user")
      localStorage.removeItem("scholarship-agent:session")
    }
    
    console.log("User session cleared")
  }

  /**
   * Load user data from database
   */
  public async loadUserFromDatabase(userId: string): Promise<User | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include'
      })

      if (!response.ok) {
        console.error("Failed to load user from database:", response.status)
        return null
      }

      const userData = await response.json()
      console.log("User data loaded from database:", userData)
      return userData
    } catch (error) {
      console.error("Error loading user from database:", error)
      return null
    }
  }

  /**
   * Load organization data from database
   */
  public async loadOrganizationFromDatabase(orgId: string): Promise<Organization | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/organizations/${orgId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include'
      })

      if (!response.ok) {
        console.error("Failed to load organization from database:", response.status)
        return null
      }

      const orgData = await response.json()
      console.log("Organization data loaded from database:", orgData)
      return orgData
    } catch (error) {
      console.error("Error loading organization from database:", error)
      return null
    }
  }

  /**
   * Refresh user session from database
   */
  public async refreshUserSession(): Promise<boolean> {
    if (!this.currentUser?.user?.id) {
      console.warn("No user ID available for refresh")
      return false
    }

    try {
      const userData = await this.loadUserFromDatabase(this.currentUser.user.id)
      if (userData) {
        this.currentUser.user = userData
        this.saveToStorage()
        console.log("User session refreshed from database")
        return true
      }
    } catch (error) {
      console.error("Error refreshing user session:", error)
    }

    return false
  }

  /**
   * Get user data for API calls
   */
  public getUserDataForAPI(): { user_id: string; org_id: string } | null {
    const user = this.getCurrentUser()
    const orgId = this.getCurrentOrgId()
    
    if (!user || !orgId) {
      // Try to get from old format
      if (this.currentUser?.user_id) {
        return {
          user_id: this.currentUser.user_id,
          org_id: this.currentUser.org_id || ''
        }
      }
      return null
    }

    return {
      user_id: user.id || user.user_id || '',
      org_id: orgId
    }
  }

  /**
   * Get authorization header for authenticated requests
   */
  public getAuthorizationHeader(): string | null {
    if (this.currentUser?.access_token) {
      const tokenType = this.currentUser.token_type || "Bearer"
      return `${tokenType} ${this.currentUser.access_token}`
    }
    return null
  }

  /**
   * Validate session and refresh if needed
   */
  public async validateSession(): Promise<boolean> {
    if (!this.isLoggedIn()) {
      return false
    }

    // Check if session is older than 24 hours
    const loginTime = new Date(this.currentUser!.loginTime)
    const now = new Date()
    const hoursSinceLogin = (now.getTime() - loginTime.getTime()) / (1000 * 60 * 60)

    if (hoursSinceLogin > 24) {
      console.log("Session expired, refreshing...")
      return await this.refreshUserSession()
    }

    return true
  }
}

// Export singleton instance
export const userSessionService = UserSessionService.getInstance()

// All interfaces are already exported above
