/**
 * Custom hook for user session management
 * Ensures user session service is only used on the client side
 */

import { useEffect, useState } from 'react'
import { userSessionService, User, UserSession, Organization } from '../services/userSession'

export function useUserSession() {
  const [isClient, setIsClient] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [organization, setOrganization] = useState<Organization | null>(null)
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  useEffect(() => {
    // Mark as client-side
    setIsClient(true)
    
    // Load initial user data
    const currentUser = userSessionService.getCurrentUser()
    const currentOrg = userSessionService.getCurrentOrganization()
    
    setUser(currentUser)
    setOrganization(currentOrg)
    setIsLoggedIn(userSessionService.isLoggedIn())
  }, [])

  const setUserSession = (userData: UserSession) => {
    if (!isClient) return
    
    userSessionService.setUserSession(userData)
    setUser(userData.user)
    setIsLoggedIn(true)
  }

  const clearSession = () => {
    if (!isClient) return
    
    userSessionService.clearSession()
    setUser(null)
    setOrganization(null)
    setIsLoggedIn(false)
  }

  const getUserDataForAPI = () => {
    if (!isClient) return null
    return userSessionService.getUserDataForAPI()
  }

  const refreshUserSession = async () => {
    if (!isClient) return false
    return await userSessionService.refreshUserSession()
  }

  const validateSession = async () => {
    if (!isClient) return false
    return await userSessionService.validateSession()
  }

  return {
    isClient,
    user,
    organization,
    isLoggedIn,
    setUserSession,
    clearSession,
    getUserDataForAPI,
    refreshUserSession,
    validateSession,
    // Direct access to service methods (use with caution)
    userSessionService: isClient ? userSessionService : null
  }
}
