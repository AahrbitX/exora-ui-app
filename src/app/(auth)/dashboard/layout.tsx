"use client"

import React from "react"
import { usePathname } from "next/navigation"
import SubscriptionGate from "../../../components/common/SubscriptionGate"
import TopNav from "../../../components/top-nav"
import SearchModal from "../../../components/search-modal"
import { useState, useEffect } from "react"
import { userSessionService } from "../../../lib/services/userSession"

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [selectedSessionId, setSelectedSessionId] = useState<string>("")
  const [showSearchModal, setShowSearchModal] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  
  // Determine if we're on chat/agents page
  const isChatPage = pathname === '/dashboard' || 
                      pathname === '/dashboard/agent' || 
                      pathname?.includes('/dashboard/chat')

  const handleSessionSelect = (sessionId: string) => {
    setSelectedSessionId(sessionId)
    // Dispatch event so agent page can listen and update its state
    window.dispatchEvent(new CustomEvent('chat-session-selected', { detail: { sessionId } }))
  }

  const handleNewChat = () => {
    setSelectedSessionId("")
    // Dispatch event to clear session in agent page
    window.dispatchEvent(new CustomEvent('chat-session-selected', { detail: { sessionId: "" } }))
  }

  const handleSearchClick = () => {
    setShowSearchModal(true)
  }

  const handleCloseSearch = () => {
    setShowSearchModal(false)
    setSearchQuery("")
  }

  const handleSearchQueryChange = (query: string) => {
    setSearchQuery(query)
  }

  return (
    <SubscriptionGate>
      <div className="flex h-screen bg-gradient-to-b from-black to-black text-white overflow-hidden relative z-10">
        {/* Background gradient effect */}
        <div className="absolute inset-0 flex items-center justify-center -z-10">
          <svg
            width="1200"
            height="600"
            viewBox="0 0 1200 600"
            fill="none"
            className="w-[1200px] h-[600px] rounded-3xl"
            style={{ filter: "blur(80px)", opacity: 0.6 }}
          >
            <defs>
              <linearGradient id="wave-gradient" x1="0" y1="0" x2="1200" y2="600" gradientUnits="userSpaceOnUse">
                <stop stopColor="#a78bfa" />
                <stop offset="0.5" stopColor="#7c3aed" />
                <stop offset="1" stopColor="#3b0764" />
              </linearGradient>
            </defs>
            <path
              d="M0,400 Q300,300 600,400 T1200,400 V600 H0 Z"
              fill="url(#wave-gradient)"
            />
          </svg>
        </div>

        {/* Main Content - Full Width */}
        <main className="flex-1 relative z-10 flex flex-col w-full">
          {/* Header with Navigation */}
          <header className="h-16 flex items-center justify-between relative border-b border-[#a78bfa]/10 bg-black/20 backdrop-blur-sm px-4">
            <TopNav 
              onSessionSelect={handleSessionSelect}
              selectedSessionId={selectedSessionId}
              onNewChat={handleNewChat}
              showSearchModal={showSearchModal}
              onSearchClick={handleSearchClick}
              onCloseSearch={handleCloseSearch}
              searchQuery={searchQuery}
              onSearchQueryChange={handleSearchQueryChange}
            />
          </header>

          {/* Content Area */}
          <section className="flex-1 overflow-hidden">
            {children}
          </section>
        </main>

        {/* Search Modal */}
        <SearchModal
          isOpen={showSearchModal}
          onClose={handleCloseSearch}
          searchQuery={searchQuery}
          onSearchQueryChange={handleSearchQueryChange}
          onNewChat={handleNewChat}
          onSessionSelect={handleSessionSelect}
          selectedSessionId={selectedSessionId}
        />
      </div>
    </SubscriptionGate>
  )
}