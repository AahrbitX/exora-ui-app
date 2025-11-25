"use client"

import React, { useState, useEffect } from "react"
import PromptCard from "../../../../components/prompt-card"
import { usePathname } from "next/navigation"

export default function AgentPage() {
  const [selectedSessionId, setSelectedSessionId] = useState<string>("")
  const pathname = usePathname()

  const handleSessionChange = (sessionId: string) => {
    setSelectedSessionId(sessionId)
  }

  // Listen for session selection events from SearchModal (via dashboard layout)
  useEffect(() => {
    const handleSessionSelected = (event: CustomEvent) => {
      const sessionId = event.detail?.sessionId || ""
      console.log("Received session selection event:", sessionId)
      // Update selectedSessionId regardless of whether it's empty or not
      // This allows clearing the session when "new chat" is clicked
      setSelectedSessionId(sessionId)
    }
    
    window.addEventListener('chat-session-selected', handleSessionSelected as EventListener)
    
    return () => {
      window.removeEventListener('chat-session-selected', handleSessionSelected as EventListener)
    }
  }, [])

  // Reload sessions when navigating back to agent page
  useEffect(() => {
    // Dispatch refresh event when component mounts or pathname changes
    // This will trigger session reload in SearchModal/Sidebar
    const handleFocus = () => {
      window.dispatchEvent(new CustomEvent('refresh-chat-sessions'))
    }
    
    // Reload when page becomes visible
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        window.dispatchEvent(new CustomEvent('refresh-chat-sessions'))
      }
    }
    
    // Listen for focus events (when user switches back to tab)
    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    
    // Also dispatch immediately when component mounts (user navigated to this page)
    window.dispatchEvent(new CustomEvent('refresh-chat-sessions'))
    
    return () => {
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [pathname])

  return (
    <div className="px-4 md:px-8 py-6 overflow-y-auto h-full">
      <div className="max-w-4xl mx-auto h-full">
        <PromptCard 
          selectedSessionId={selectedSessionId}
          onSessionChange={handleSessionChange}
        />
      </div>
    </div>
  )
}
