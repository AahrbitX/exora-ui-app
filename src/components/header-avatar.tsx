"use client"

import { useState, useEffect } from "react"
import { User, LogOut, Settings } from "lucide-react"
import { useRouter } from "next/navigation"
import { userSessionService } from "../lib/services/userSession"
import { TokenManager } from "../lib/utils/tokenManager"

type Props = { initials?: string }

export default function HeaderAvatar({ initials }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const [userInitials, setUserInitials] = useState(initials || "AK")
  const router = useRouter()

  const updateUserInitials = () => {
    if (initials) {
      setUserInitials(initials)
    } else {
    const user = userSessionService.getCurrentUser()
    if (user && user.full_name) {
      // Generate initials from user's full name
      const names = user.full_name.split(' ')
      if (names.length >= 2) {
        setUserInitials(`${names[0][0]}${names[1][0]}`.toUpperCase())
        } else if (names.length === 1 && names[0].length >= 2) {
          setUserInitials(`${names[0][0]}${names[0][1]}`.toUpperCase())
      } else if (names.length === 1) {
          setUserInitials(names[0][0].toUpperCase())
        }
      } else if (user?.email) {
        setUserInitials(user.email.substring(0, 2).toUpperCase())
      } else {
        setUserInitials("AK") // Default fallback
      }
    }
  }

  useEffect(() => {
    // Initial load
    updateUserInitials()
    
    // Listen for auth changes (login/logout)
    const handleAuthChange = () => {
      updateUserInitials()
    }
    
    // Listen for storage changes (cross-tab)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'scholarship-agent:user' || e.key?.includes('user')) {
        updateUserInitials()
      }
    }
    
    window.addEventListener('auth-change', handleAuthChange)
    window.addEventListener('storage', handleStorageChange)
    
    return () => {
      window.removeEventListener('auth-change', handleAuthChange)
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [initials])

  const handleLogout = async () => {
    // Call backend logout endpoint if we have a token
    try {
      const token = TokenManager.getAccessToken()
      if (token) {
          const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
          await fetch(`${apiUrl}/logout`, {
            method: 'POST',
            headers: {
            'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          })
      }
    } catch (error) {
      console.error('Logout API call failed:', error)
    }
    
    // Clear tokens and user session
    TokenManager.clearToken()
    userSessionService.clearSession()
    
    // Dispatch custom event for navbar update
    window.dispatchEvent(new Event('auth-change'))
    
    // Redirect to home page
    router.push("/")
  }

  const handleSettings = () => {
    router.push("/dashboard")
    setIsOpen(false)
  }

  const handleProfile = () => {
    router.push("/dashboard")
    setIsOpen(false)
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-center size-9 rounded-full bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] text-white hover:from-[#c4b5fd] hover:to-[#a78bfa] transition-all shadow-lg shadow-purple-500/20"
        aria-label="User menu"
      >
        <span className="text-sm font-semibold">
          {userInitials}
        </span>
      </button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
          />
          
          {/* Dropdown Menu */}
          <div className="absolute right-0 top-12 z-50 w-48 rounded-lg border border-white/10 bg-[#1a1a1a] shadow-xl backdrop-blur-sm">
            <div className="py-2">
              <button
                onClick={handleProfile}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-white hover:bg-white/10 transition-colors"
              >
                <User className="size-4" />
                Dashboard
              </button>
              <button
                onClick={handleSettings}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-white hover:bg-white/10 transition-colors"
              >
                <Settings className="size-4" />
                Settings
              </button>
              <div className="border-t border-white/10 my-1"></div>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:bg-red-400/10 transition-colors"
              >
                <LogOut className="size-4" />
                Logout
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
