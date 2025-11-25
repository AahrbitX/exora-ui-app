/**
 * Token Manager
 * Handles storing and retrieving JWT tokens from localStorage
 */

const ACCESS_TOKEN_KEY = 'exora:access_token'
const REFRESH_TOKEN_KEY = 'exora:refresh_token'
const TOKEN_EXPIRY_KEY = 'exora:token_expiry'

export class TokenManager {
  /**
   * Store tokens in localStorage
   */
  static setTokens(accessToken: string, refreshToken: string, expiresIn: number): void {
    if (typeof window === 'undefined') return
    
    const expiry = new Date().getTime() + (expiresIn * 1000)
    
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
    localStorage.setItem(TOKEN_EXPIRY_KEY, expiry.toString())
  }

  /**
   * Get access token
   */
  static getAccessToken(): string | null {
    if (typeof window === 'undefined') return null
    return localStorage.getItem(ACCESS_TOKEN_KEY)
  }

  /**
   * Get refresh token
   */
  static getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null
    return localStorage.getItem(REFRESH_TOKEN_KEY)
  }

  /**
   * Check if token is expired
   */
  static isTokenExpired(): boolean {
    if (typeof window === 'undefined') return true
    
    const expiryStr = localStorage.getItem(TOKEN_EXPIRY_KEY)
    if (!expiryStr) return true
    
    const expiry = parseInt(expiryStr, 10)
    return Date.now() >= expiry
  }

  /**
   * Clear all tokens
   */
  static clearTokens(): void {
    if (typeof window === 'undefined') return
    
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
    localStorage.removeItem(TOKEN_EXPIRY_KEY)
  }

  /**
   * Get authorization header
   */
  static getAuthorizationHeader(): string | null {
    const token = this.getAccessToken()
    return token ? `Bearer ${token}` : null
  }

  /**
   * Convenience method: Get access token (alias for getAccessToken)
   */
  static getToken(): string | null {
    return this.getAccessToken()
  }

  /**
   * Convenience method: Set access token (single token, no expiry tracking)
   */
  static setToken(accessToken: string): void {
    if (typeof window === 'undefined') return
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
  }

  /**
   * Convenience method: Clear tokens (alias for clearTokens)
   */
  static clearToken(): void {
    this.clearTokens()
  }
}

