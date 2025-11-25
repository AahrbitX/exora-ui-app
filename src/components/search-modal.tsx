"use client"

import * as React from "react"
import { Search, Plus, Filter, X, MessageSquare, Clock } from "lucide-react"
import { chatApi, ChatSession } from "../lib/api/chat-api"

interface SearchModalProps {
  isOpen: boolean
  onClose: () => void
  searchQuery: string
  onSearchQueryChange: (query: string) => void
  onNewChat: () => void
  onSessionSelect?: (sessionId: string) => void
  selectedSessionId?: string
}

export default function SearchModal({ 
  isOpen, 
  onClose, 
  searchQuery, 
  onSearchQueryChange, 
  onNewChat,
  onSessionSelect,
  selectedSessionId
}: SearchModalProps) {
  const [sessions, setSessions] = React.useState<ChatSession[]>([])
  const [loading, setLoading] = React.useState(false)
  
  const loadSessions = React.useCallback(async () => {
    try {
      setLoading(true)
      const userData = localStorage.getItem("scholarship-agent:user")
      if (!userData) return
      
      const { user } = JSON.parse(userData)
      const response = await chatApi.getUserChatSessions(user.id, 20, 0)
      setSessions(response.sessions)
    } catch (err) {
      console.error("Failed to load sessions:", err)
    } finally {
      setLoading(false)
    }
  }, [])
  
  // Load sessions when modal opens
  React.useEffect(() => {
    if (isOpen) {
      loadSessions()
    }
  }, [isOpen, loadSessions])
  
  // Listen for refresh events and reload sessions
  React.useEffect(() => {
    const handleRefresh = () => {
      if (isOpen) {
        loadSessions()
      }
    }
    
    // Listen for custom refresh event
    window.addEventListener('refresh-chat-sessions', handleRefresh)
    
    // Also reload when page becomes visible (user navigates back)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isOpen) {
        loadSessions()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    
    return () => {
      window.removeEventListener('refresh-chat-sessions', handleRefresh)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [isOpen, loadSessions])
  
  const filteredSessions = sessions.filter(session => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return session.title?.toLowerCase().includes(query) || 
           session.preview.toLowerCase().includes(query)
  })
  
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
  
  const handleSessionClick = (sessionId: string) => {
    onSessionSelect?.(sessionId)
    onClose()
  }
  
  const handleNewChat = async () => {
    onNewChat()
    onClose()
    // Reload sessions to show the new one
    await loadSessions()
  }
  
  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999]"
        onClick={onClose}
      />
      
      {/* Search Modal */}
      <div className="fixed inset-0 z-[10000] flex items-start justify-center pt-20">
        <div className="w-full max-w-2xl mx-4 bg-[#1a1a1a] rounded-xl border border-[#a78bfa]/20 shadow-2xl">
          {/* Search Header */}
          <div className="flex items-center gap-3 p-4 border-b border-[#a78bfa]/10">
            <Search className="size-5 text-white/60" />
            <input
              type="text"
              placeholder="Search chats..."
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              className="flex-1 bg-transparent text-white placeholder:text-white/60 focus:outline-none text-lg"
              autoFocus
            />
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-white/10 transition-colors"
            >
              <X className="size-5 text-white/60" />
            </button>
          </div>

          {/* Search Content */}
          <div className="p-4">
            {/* New Chat Option */}
            <button
              onClick={handleNewChat}
              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors text-left"
            >
              <Plus className="size-5 text-[#a78bfa]" />
              <span className="text-white font-medium">New chat</span>
            </button>

            {/* Filters Section */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-3">
                <Filter className="size-4 text-white/60" />
                <span className="text-sm text-white/60 font-medium">Filters</span>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-white/70 mb-1 block">Sort by</label>
                  <select className="w-full h-8 text-xs bg-white/5 border border-[#a78bfa]/20 text-white rounded-lg px-2 focus:outline-none focus:border-[#a78bfa]/40">
                    <option value="recent">Most Recent</option>
                    <option value="oldest">Oldest First</option>
                    <option value="most_messages">Most Messages</option>
                    <option value="least_messages">Least Messages</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-white/70 mb-1 block">Filter by date</label>
                  <select className="w-full h-8 text-xs bg-white/5 border border-[#a78bfa]/20 text-white rounded-lg px-2 focus:outline-none focus:border-[#a78bfa]/40">
                    <option value="all">All Time</option>
                    <option value="today">Today</option>
                    <option value="week">This Week</option>
                    <option value="month">This Month</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Search Results */}
            <div className="mt-6">
              <div className="text-sm text-white/60 mb-3">Recent chats</div>
              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {loading ? (
                  <div className="text-center py-8 text-white/40">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#a78bfa] mx-auto mb-2"></div>
                    <p className="text-sm">Loading chats...</p>
                  </div>
                ) : filteredSessions.length === 0 ? (
                  <div className="text-center py-8 text-white/40">
                    <Search className="size-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No chats found</p>
                    <p className="text-xs mt-1">Start a new conversation</p>
                  </div>
                ) : (
                  filteredSessions.map((session) => (
                    <button
                      key={session.session_id}
                      onClick={() => handleSessionClick(session.session_id)}
                      className={`w-full flex items-start gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors text-left ${
                        selectedSessionId === session.session_id ? 'bg-[#a78bfa]/10 border border-[#a78bfa]/30' : ''
                      }`}
                    >
                      <MessageSquare className="size-5 text-[#a78bfa]/70 flex-shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-white truncate">{session.title || "New Chat"}</div>
                        <div className="text-sm text-white/60 truncate mt-1">{session.preview}</div>
                        <div className="flex items-center gap-2 mt-2 text-xs text-white/40">
                          <span>{session.message_count} messages</span>
                          <span>•</span>
                          <div className="flex items-center gap-1">
                            <Clock className="size-3" />
                            <span>{formatDate(session.last_active_at)}</span>
                          </div>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
