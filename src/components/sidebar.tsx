"use client"

import type React from "react"
import { useState, useEffect, useMemo } from "react"
import { cn } from "../lib/utils"
import { MessageSquare, Plus, Clock, ChevronRight, Search, Filter, ChevronDown } from "lucide-react"
import { chatApi, ChatSession } from "../lib/api/chat-api"

interface SidebarProps {
  onSessionSelect: (sessionId: string) => void
  selectedSessionId?: string
  onNewChat: () => void
}

type SortOption = "recent" | "oldest" | "most_messages" | "least_messages"
type FilterOption = "all" | "today" | "week" | "month"

export default function Sidebar({ onSessionSelect, selectedSessionId, onNewChat }: SidebarProps) {
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [sortBy, setSortBy] = useState<SortOption>("recent")
  const [filterBy, setFilterBy] = useState<FilterOption>("all")
  const [showMore, setShowMore] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  
  const INITIAL_DISPLAY_COUNT = 10
  const LOAD_MORE_COUNT = 20

  const loadSessions = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const userData = localStorage.getItem("scholarship-agent:user")
      if (!userData) {
        setError("User not logged in")
        return
      }

      const { user } = JSON.parse(userData)
      const userId = user.id

      const response = await chatApi.getUserChatSessions(userId, 50, 0)
      setSessions(response.sessions)
    } catch (err) {
      console.error("Failed to load chat sessions:", err)
      setError("Failed to load chat history")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSessions()
    
    // Listen for refresh events
    const handleRefresh = () => {
      loadSessions()
    }
    
    window.addEventListener('refresh-chat-sessions', handleRefresh)
    
    // Also reload when page becomes visible (user navigates back)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadSessions()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    
    return () => {
      window.removeEventListener('refresh-chat-sessions', handleRefresh)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60)
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } else if (diffInHours < 24 * 7) {
      return date.toLocaleDateString([], { weekday: 'short' })
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
    }
  }

  const filteredAndSortedSessions = useMemo(() => {
    let filtered = sessions.filter(session => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase()
        const matchesTitle = session.title?.toLowerCase().includes(query)
        const matchesPreview = session.preview.toLowerCase().includes(query)
        if (!matchesTitle && !matchesPreview) return false
      }

      if (filterBy !== "all") {
        const sessionDate = new Date(session.last_active_at)
        const now = new Date()
        const diffInDays = (now.getTime() - sessionDate.getTime()) / (1000 * 60 * 60 * 24)
        
        switch (filterBy) {
          case "today":
            if (diffInDays > 1) return false
            break
          case "week":
            if (diffInDays > 7) return false
            break
          case "month":
            if (diffInDays > 30) return false
            break
        }
      }

      return true
    })

    filtered.sort((a, b) => {
      switch (sortBy) {
        case "recent":
          return new Date(b.last_active_at).getTime() - new Date(a.last_active_at).getTime()
        case "oldest":
          return new Date(a.last_active_at).getTime() - new Date(b.last_active_at).getTime()
        case "most_messages":
          return b.message_count - a.message_count
        case "least_messages":
          return a.message_count - b.message_count
        default:
          return 0
      }
    })

    return filtered
  }, [sessions, searchQuery, sortBy, filterBy])

  const displayedSessions = useMemo(() => {
    const count = showMore ? LOAD_MORE_COUNT : INITIAL_DISPLAY_COUNT
    return filteredAndSortedSessions.slice(0, count)
  }, [filteredAndSortedSessions, showMore])

  const hasMoreSessions = filteredAndSortedSessions.length > displayedSessions.length

  const handleSessionClick = (sessionId: string) => {
    onSessionSelect(sessionId)
  }

  const handleNewChat = () => {
    onNewChat()
    setTimeout(() => {
      loadSessions()
    }, 1000)
  }

  return (
    <aside className="w-full h-full flex flex-col bg-black/95 backdrop-blur-xl border-r border-[#a78bfa]/20 shadow-2xl shadow-[#7c3aed]/20">
      {/* Search and Filters - Fixed at top */}
      <div className="flex-shrink-0 px-3 pt-4 pb-3">
        <div className="flex items-center gap-2 mb-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 size-4 text-white/50" />
            <input
              aria-label="Search chats"
              placeholder="Search chats..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={cn(
                "w-full h-9 rounded-lg bg-white/5 text-white placeholder:text-white/40 text-sm",
                "pl-10 pr-3 border border-[#a78bfa]/20 focus:border-[#a78bfa]/40 focus:bg-white/10 focus:outline-none transition-all"
              )}
            />
          </div>
          <button
            onClick={handleNewChat}
            className={cn(
              "p-2 rounded-lg transition-colors flex-shrink-0",
              "bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] text-white hover:from-[#c4b5fd] hover:to-[#a78bfa] shadow-lg shadow-[#7c3aed]/20"
            )}
            title="New Chat"
          >
            <Plus className="size-4" />
          </button>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              "p-2 rounded-lg transition-colors flex-shrink-0",
              showFilters ? "bg-[#a78bfa]/20 text-[#a78bfa]" : "text-white/50 hover:text-white/70 hover:bg-white/5"
            )}
            title="Filters"
          >
            <Filter className="size-4" />
          </button>
        </div>

        {/* Filter Dropdown */}
        {showFilters && (
          <div className="p-3 bg-white/5 border border-[#a78bfa]/20 rounded-lg space-y-3 mb-3">
            <div>
              <label className="text-xs font-medium text-white/70 mb-1 block">Sort by</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full h-8 text-xs bg-white/5 border border-[#a78bfa]/20 text-white rounded-lg px-2 focus:outline-none focus:border-[#a78bfa]/40"
              >
                <option value="recent">Most Recent</option>
                <option value="oldest">Oldest First</option>
                <option value="most_messages">Most Messages</option>
                <option value="least_messages">Least Messages</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-white/70 mb-1 block">Filter by date</label>
              <select
                value={filterBy}
                onChange={(e) => setFilterBy(e.target.value as FilterOption)}
                className="w-full h-8 text-xs bg-white/5 border border-[#a78bfa]/20 text-white rounded-lg px-2 focus:outline-none focus:border-[#a78bfa]/40"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Chat List - Scrollable middle section */}
      <div className="flex-1 min-h-0 px-3 flex flex-col overflow-hidden">
        <div className="flex-shrink-0 flex items-center justify-between mb-3">
          <p className="text-xs uppercase tracking-wider text-white/40 font-medium">
            {searchQuery || filterBy !== "all" ? "Filtered Chats" : "Recent Chats"}
          </p>
          {(searchQuery || filterBy !== "all") && (
            <span className="text-xs text-white/50">
              {filteredAndSortedSessions.length}
            </span>
          )}
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto scrollbar-hide pb-2">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#a78bfa] mx-auto mb-2"></div>
              <p className="text-xs text-white/50">Loading chats...</p>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <MessageSquare className="size-6 mx-auto mb-2 text-white/30" />
              <p className="text-xs text-red-400 mb-2">{error}</p>
              <button
                onClick={loadSessions}
                className="text-xs text-[#a78bfa] hover:text-[#c4b5fd] hover:underline"
              >
                Try again
              </button>
            </div>
          ) : displayedSessions.length === 0 ? (
            <div className="text-center py-8">
              <MessageSquare className="size-6 mx-auto mb-2 text-white/30" />
              <p className="text-xs text-white/50">
                {searchQuery || filterBy !== "all" ? "No chats match" : "No chats yet"}
              </p>
              <p className="text-xs text-white/30 mt-1">
                {searchQuery || filterBy !== "all" ? "Try adjusting filters" : "Start chatting!"}
              </p>
            </div>
          ) : (
            <>
              {displayedSessions.map((session) => (
                <button
                  key={session.session_id}
                  onClick={() => handleSessionClick(session.session_id)}
                  className={cn(
                    "w-full text-left rounded-lg px-3 py-2.5 hover:bg-white/5 transition-all group",
                    selectedSessionId === session.session_id && "bg-[#a78bfa]/10 border border-[#a78bfa]/30"
                  )}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <MessageSquare className="size-3.5 text-[#a78bfa]/70 flex-shrink-0" aria-hidden />
                    <span className="text-sm text-white truncate font-medium">{session.title || "New Chat"}</span>
                  </div>
                  <p className="text-xs text-white/50 truncate mb-1 pl-5">{session.preview}</p>
                  <div className="flex items-center justify-between pl-5 text-xs text-white/40">
                    <span>{session.message_count} msg</span>
                    <div className="flex items-center gap-1">
                      <Clock className="size-3" />
                      <span>{formatDate(session.last_active_at)}</span>
                    </div>
                  </div>
                </button>
              ))}
              
              {hasMoreSessions && (
                <button
                  onClick={() => setShowMore(!showMore)}
                  className="w-full text-center py-2 text-xs text-[#a78bfa] hover:text-[#c4b5fd] hover:bg-[#a78bfa]/5 rounded-lg transition-colors mt-2"
                >
                  {showMore ? (
                    <>
                      <ChevronDown className="size-3 inline mr-1" />
                      Show Less
                    </>
                  ) : (
                    <>
                      <ChevronRight className="size-3 inline mr-1" />
                      Show {filteredAndSortedSessions.length - displayedSessions.length} More
                    </>
                  )}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </aside>
  )
}