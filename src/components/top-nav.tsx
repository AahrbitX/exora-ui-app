"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import Link from "next/link"
import { Search, Plus, Filter, X } from "lucide-react"
import HeaderAvatar from "./header-avatar"
import { cn } from "../lib/utils"

interface TopNavProps {
  onSessionSelect?: (sessionId: string) => void
  selectedSessionId?: string
  onNewChat?: () => void
  currentPage?: 'agents' | 'dashboard'
  showSearchModal?: boolean
  onSearchClick?: () => void
  onCloseSearch?: () => void
  searchQuery?: string
  onSearchQueryChange?: (query: string) => void
}

export default function TopNav({ 
  onSessionSelect, 
  selectedSessionId, 
  onNewChat, 
  currentPage = 'agents', 
  showSearchModal = false,
  onSearchClick,
  onCloseSearch,
  searchQuery = "",
  onSearchQueryChange
}: TopNavProps) {
  const pathname = usePathname()
  const router = useRouter()
  
  // Determine current page from pathname
  const isChatPage = pathname === '/dashboard' || 
                      pathname === '/dashboard/agent' || 
                      pathname?.includes('/dashboard/chat')
  const isDashboardPage = pathname?.startsWith('/dashboard/overview') || 
                           pathname?.startsWith('/dashboard/knowledgebase') ||
                           pathname?.startsWith('/dashboard/settings') ||
                           pathname?.startsWith('/dashboard/integrations') ||
                           pathname?.startsWith('/dashboard/usage') ||
                           pathname?.startsWith('/dashboard/billing') ||
                           pathname?.startsWith('/dashboard/docs') ||
                           pathname?.startsWith('/dashboard/contact')

  const handleSearchClick = () => {
    onSearchClick?.()
  }

  const handleNewChat = async () => {
    onNewChat?.()
  }

  const handleNavigation = (page: 'agents' | 'dashboard') => {
    if (page === 'agents') {
      router.push('/dashboard')
    } else {
      router.push('/dashboard/overview')
    }
  }

  return (
    <>
      <div className="w-full flex items-center justify-between px-6">
        {/* Left: Logo + Search + New Chat */}
        <div className="flex items-center gap-4">
          <Link href="/dashboard/agent" className="tracking-wide font-bold text-white text-3xl hover:opacity-80 transition-opacity">
            Ξ
          </Link>
          
          {/* Only show search and new chat on agents page */}
          {isChatPage && (
            <>
              {/* Small Search Bar */}
              <button
                onClick={handleSearchClick}
                className="h-8 w-48 rounded-lg bg-white/5 border border-[#a78bfa]/20 text-white/60 hover:text-white hover:bg-white/10 transition-all flex items-center gap-2 px-3"
              >
                <Search className="size-3" />
                <span className="text-xs">Search chats...</span>
              </button>

              {/* New Chat Icon */}
              <button
                onClick={handleNewChat}
                className="p-1.5 rounded-lg bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] text-white hover:from-[#c4b5fd] hover:to-[#a78bfa] shadow-lg shadow-[#7c3aed]/20 transition-all"
                title="New Chat"
              >
                <Plus className="size-3" />
              </button>
            </>
          )}
        </div>

        {/* Center: Navigation Tabs */}
        <nav className="flex items-center gap-6 text-sm">
          <Link
            href="/dashboard/agent"
            className={cn(
              "transition-colors",
              isChatPage ? "text-white font-semibold" : "text-white/60 hover:text-white"
            )}
          >
            Agents
          </Link>
          <Link
            href="/dashboard/overview"
            className={cn(
              "transition-colors",
              isDashboardPage ? "text-white font-semibold" : "text-white/60 hover:text-white"
            )}
          >
            Dashboard
          </Link>
        </nav>

        {/* Right: Profile - Will load initials from session */}
        <div className="flex-shrink-0">
          <HeaderAvatar />
        </div>
      </div>
    </>
  )
}