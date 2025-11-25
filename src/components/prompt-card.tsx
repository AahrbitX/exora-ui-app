"use client"

import type React from "react"
import { useState, useEffect, useRef, useCallback } from "react"
import { Cloud, ChevronDown } from "lucide-react"
import { chatApi, ApiError, ChatMessage } from "../lib/api/chat-api"
import ChatMessageRenderer from './chat/ChatMessageRenderer'
import { userSessionService } from "../lib/services/userSession"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
  // Response metadata for assistant messages
  response_type?: 'tool_response' | 'markdown' | 'fallback' | 'error'
  citations?: Array<{
    source_number: number
    url?: string
    anchor?: string
    title?: string
  }>
  confidence_score?: number
  next_questions?: string[]
  tool_response?: {
    answer_html: string
    citations: Array<{
      source_number: number
      url?: string
      anchor?: string
      title?: string
    }>
    confidence_score: number
    next_questions?: string[]
  }
  graceful_failure?: {
    reason: string
    suggested_actions?: string[]
  }
  markdown_content?: string
}

interface PromptCardProps {
  selectedSessionId?: string
  onSessionChange?: (sessionId: string) => void
}

export default function PromptCard({ selectedSessionId, onSessionChange }: PromptCardProps) {
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const hasRestoredRef = useRef(false)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Make loadChatHistory stable with useCallback
  const loadChatHistory = useCallback(async (sessionIdToLoad: string) => {
    if (!sessionIdToLoad || sessionIdToLoad.trim() === "") {
      console.error("Invalid session ID provided to loadChatHistory:", sessionIdToLoad)
      return
    }
    
    try {
      setLoadingHistory(true)
      console.log("Fetching chat history for session:", sessionIdToLoad)
      const history = await chatApi.getChatHistory(sessionIdToLoad)
      
      console.log("Loaded chat history:", history) // Debug log
      
      if (!history || !history.messages) {
        console.warn("No messages found in history response:", history)
        setMessages([])
        return
      }
      
      const formattedMessages: Message[] = history.messages.map(msg => {
        const formatted: Message = {
          id: msg.id || `${msg.role}-${Date.now()}-${Math.random()}`, // Ensure unique ID
          role: msg.role,
          content: msg.content || '', // Ensure content is never undefined
          timestamp: new Date(msg.timestamp || Date.now()),
        }
        
        // Add response metadata for assistant messages
        if (msg.role === 'assistant') {
          formatted.response_type = msg.response_type
          formatted.citations = msg.citations
          formatted.confidence_score = msg.confidence_score
          formatted.next_questions = msg.next_questions
          formatted.tool_response = msg.tool_response
          formatted.graceful_failure = msg.graceful_failure
          formatted.markdown_content = msg.markdown_content
        }
        
        return formatted
      })
      
      console.log("Formatted messages:", formattedMessages) // Debug log
      console.log("Setting messages count:", formattedMessages.length)
      
      setMessages(formattedMessages)
      setSessionId(sessionIdToLoad)
      localStorage.setItem("scholarship-agent:session", sessionIdToLoad)
      hasRestoredRef.current = true
      
    } catch (err) {
      console.error("Failed to load chat history:", err)
      // Show error to user
      setMessages([])
      setSessionId(null)
    } finally {
      setLoadingHistory(false)
    }
  }, [])

  // Restore session from localStorage on mount and when page becomes visible
  useEffect(() => {
    const restoreSession = () => {
      // Skip if we've already restored or if there's a selected session from parent
      if (hasRestoredRef.current || (selectedSessionId && selectedSessionId !== "")) {
        return
      }
      
      const savedSessionId = localStorage.getItem("scholarship-agent:session")
      // Restore if we have a saved session and no messages are loaded yet
      if (savedSessionId && savedSessionId.trim() !== "" && messages.length === 0 && !sessionId) {
        console.log("Restoring session from localStorage:", savedSessionId)
        loadChatHistory(savedSessionId)
      }
    }
    
    // Try to restore immediately on mount
    restoreSession()
    
    // Also restore when page becomes visible (user navigates back or switches tabs)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        restoreSession()
      }
    }
    
    // Listen for focus events (when user switches back to tab)
    const handleFocus = () => {
      restoreSession()
    }
    
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('focus', handleFocus)
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('focus', handleFocus)
    }
  }, [messages.length, sessionId, selectedSessionId, loadChatHistory])

  useEffect(() => {
    if (selectedSessionId && selectedSessionId !== "" && selectedSessionId !== sessionId) {
      console.log("Loading chat history for selected session:", selectedSessionId, "Current sessionId:", sessionId)
      // Clear existing messages immediately to show loading state
      setMessages([])
      setSessionId(null) // Clear current session to ensure we load the new one
      hasRestoredRef.current = true // Mark as restored to prevent restore logic from interfering
      loadChatHistory(selectedSessionId)
    } else if (selectedSessionId === "" && sessionId) {
      // When selectedSessionId is cleared (new chat clicked), call startNewChat
      startNewChat()
    }
  }, [selectedSessionId, sessionId, loadChatHistory])

  const startNewChat = () => {
    // Do NOT create a backend session yet. We only create a session
    // on the first message send. This prevents empty sessions.
    setMessages([])
    setSessionId(null)
    localStorage.removeItem("scholarship-agent:session")
    hasRestoredRef.current = false // Reset restore flag for new chat
    if (onSessionChange) {
      onSessionChange("")
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || loading) return

    const userData = userSessionService.getUserDataForAPI()
    if (!userData) {
      console.error("User not logged in")
      return
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setLoading(true)

    try {
      const response = await chatApi.sendMessage({
        user_input: userMessage.content,
        user_id: userData.user_id,
        org_id: userData.org_id,
        session_id: sessionId || undefined,
      })

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: response.answer,
        timestamp: new Date(),
        // Extract response metadata
        response_type: response.response_type,
        citations: response.citations,
        confidence_score: response.confidence_score,
        next_questions: response.next_questions,
        tool_response: response.tool_response,
        graceful_failure: response.graceful_failure,
        markdown_content: response.markdown_content,
      }

      setMessages((prev) => [...prev, assistantMessage])
      setSessionId(response.session_id)
      localStorage.setItem("scholarship-agent:session", response.session_id)
      
      if (onSessionChange) {
        onSessionChange(response.session_id)
      }
      
      // Dispatch event to refresh session list in sidebar/search modal
      window.dispatchEvent(new CustomEvent('refresh-chat-sessions'))
    } catch (err) {
      if (err instanceof ApiError) {
        console.error("Chat error:", err.message)
      } else {
        console.error("Chat failed:", err)
      }
    } finally {
      setLoading(false)
    }
  }

  if (loadingHistory) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-40rem)] w-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#a78bfa] mx-auto mb-4"></div>
          <p className="text-white/60">Loading chat history...</p>
        </div>
      </div>
    )
  }

  // Empty state
  if (messages.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-40rem)] w-full">
        <div className="w-full max-w-4xl px-4 mt-40">
          <div className="rounded-xl  shadow-xl shadow-[#7c3aed]/10">
            <form onSubmit={handleSubmit} className="relative">
              <textarea
                rows={3}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about scholarships, deadlines, or eligibility..."
                className="w-full resize-none bg-transparent px-6 pt-6 pb-16 text-white placeholder:text-white/40 outline-none"
                disabled={loading}
              />
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
                <button
                  type="button"
                  className="inline-flex items-center gap-2 h-9 rounded-lg px-4 bg-white/5 border border-[#a78bfa]/20 text-white/80 hover:bg-white/10 transition-all"
                >
                  <Cloud className="size-4 opacity-70" aria-hidden />
                  <span className="text-sm">Scholar Mate</span>
                  <ChevronDown className="size-4 opacity-70" aria-hidden />
                </button>
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="h-9 px-6 rounded-lg bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] text-white font-medium hover:from-[#c4b5fd] hover:to-[#a78bfa] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-[#7c3aed]/30"
                >
                  {loading ? "Sending..." : "Send"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    )
  }

  // Chat view
  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] max-w-4xl mx-auto w-full">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto mb-4 pr-2 scrollbar-hide">
        <div className="space-y-4 pb-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[80%] rounded-xl px-4 py-3 ${
                  message.role === "user"
                    ? "bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] text-white shadow-lg shadow-[#7c3aed]/20"
                    : "bg-gradient-to-br from-[#1a0b2e]/60 to-[#3b0764]/30 backdrop-blur-xl text-white border border-[#a78bfa]/20"
                }`}
              >
                {message.role === "user" ? (
                  <p className="text-sm whitespace-pre-wrap leading-relaxed">
                    {message.content}
                  </p>
                ) : (
                  <ChatMessageRenderer 
                    response={{
                      response_type: message.response_type || 'fallback',
                      answer: message.content,
                      tool_response: message.tool_response,
                      graceful_failure: message.graceful_failure,
                      markdown_content: message.markdown_content,
                      citations: message.citations,
                      confidence_score: message.confidence_score,
                      next_questions: message.next_questions
                    }} 
                  />
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="flex-shrink-0 pb-4">
        <div className="rounded-xl  shadow-xl shadow-[#7c3aed]/10 bg-gradient-to-br from-[#1b1b1b] to-[#1f1e1f] backdrop-blur-xl">
          <form onSubmit={handleSubmit} className="relative">
            <textarea
              rows={3}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about scholarships, deadlines, or eligibility..."
              className="w-full resize-none bg-transparent px-6 pt-6 pb-16 text-white placeholder:text-white/40 outline-none"
              disabled={loading}
            />
            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
              <button
                type="button"
                className="inline-flex items-center gap-2 h-9 rounded-lg px-4 bg-white/5 border border-[#a78bfa]/20 text-white/80 hover:bg-white/10 transition-all"
              >
                <Cloud className="size-4 opacity-70" aria-hidden />
                <span className="text-sm">Scholar Mate</span>
                <ChevronDown className="size-4 opacity-70" aria-hidden />
              </button>
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="h-9 px-6 rounded-lg bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] text-white font-medium hover:from-[#c4b5fd] hover:to-[#a78bfa] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-[#7c3aed]/30"
              >
                {loading ? "Sending..." : "Send"}
              </button>
            </div>
          </form>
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
    </div>
  )
}