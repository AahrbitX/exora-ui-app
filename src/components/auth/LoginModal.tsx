"use client"

import React, { useState } from "react"
import { TokenManager } from "../../lib/utils/tokenManager"
import { userSessionService } from "../../lib/services/userSession"

interface LoginModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
  message?: string
}

export default function LoginModal({ isOpen, onClose, onSuccess, message }: LoginModalProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
      const resp = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })

      const data = await resp.json()

      if (!resp.ok || !data.success) {
        throw new Error(data.detail || data.message || 'Login failed')
      }

      // Store tokens
      if (data.data?.access_token) {
        TokenManager.setToken(data.data.access_token)
        userSessionService.setCurrentUser(data.data)
        
        // Dispatch event for navbar update
        window.dispatchEvent(new Event('auth-change'))
      }

      onSuccess?.()
      onClose()
      setEmail("")
      setPassword("")
    } catch (err: any) {
      setError(err?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-[#1a1a1a] rounded-lg p-6 w-full max-w-md mx-4 border border-white/10" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-bold text-white mb-4">Login Required</h2>
        {message && <p className="text-white/70 text-sm mb-4">{message}</p>}
        
        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2 bg-black/50 border border-white/20 rounded-lg text-white mb-3 placeholder:text-white/40"
            required
            disabled={loading}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2 bg-black/50 border border-white/20 rounded-lg text-white mb-4 placeholder:text-white/40"
            required
            disabled={loading}
          />
          
          {error && <p className="text-red-400 text-sm mb-4">{error}</p>}
          
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-4 py-2 border border-white/20 rounded-lg text-white hover:bg-white/10 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] text-white rounded-lg hover:from-[#c4b5fd] hover:to-[#a78bfa] disabled:opacity-50"
            >
              {loading ? "Logging in..." : "Login"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

