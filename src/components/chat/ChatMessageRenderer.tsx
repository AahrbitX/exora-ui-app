import React from 'react'
import ReactMarkdown from 'react-markdown'
import { Citation, ToolResponse, GracefulFailureResponse } from '../../lib/api/chat-api'

interface ChatMessageRendererProps {
  response: {
    response_type: 'tool_response' | 'markdown' | 'fallback' | 'error'
    answer?: string
    tool_response?: ToolResponse
    graceful_failure?: GracefulFailureResponse
    markdown_content?: string
    citations?: Citation[]
    confidence_score?: number
    next_questions?: string[]
  }
}

export default function ChatMessageRenderer({ response }: ChatMessageRendererProps) {
  const { response_type } = response

  // Handle tool schema responses
  if (response_type === 'tool_response' && response.tool_response) {
    const { answer_html, citations, confidence_score, next_questions } = response.tool_response
    
    return (
      <div className="space-y-4">
        {/* Main Answer */}
        <div className="prose prose-invert max-w-none">
          <ReactMarkdown>{answer_html}</ReactMarkdown>
        </div>

        {/* Citations */}
        {citations && citations.length > 0 && (
          <div className="mt-4 p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
            <h4 className="text-sm font-semibold text-blue-400 mb-2">Sources:</h4>
            <div className="space-y-1">
              {citations.map((citation, index) => (
                <div key={index} className="text-xs text-blue-300">
                  <span className="font-medium">[{citation.source_number}]</span>
                  {citation.title && <span className="ml-1">{citation.title}</span>}
                  {citation.url && (
                    <a 
                      href={citation.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="ml-2 text-blue-400 hover:text-blue-300 underline"
                    >
                      View Source
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Confidence Score */}
        {confidence_score !== undefined && (
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <span>Confidence:</span>
            <div className="flex-1 bg-gray-700 rounded-full h-2">
              <div 
                className={`h-2 rounded-full ${
                  confidence_score >= 0.8 ? 'bg-green-500' : 
                  confidence_score >= 0.6 ? 'bg-yellow-500' : 'bg-red-500'
                }`}
                style={{ width: `${confidence_score * 100}%` }}
              />
            </div>
            <span>{Math.round(confidence_score * 100)}%</span>
          </div>
        )}

        {/* Next Questions */}
        {next_questions && next_questions.length > 0 && (
          <div className="mt-4 p-3 bg-purple-500/10 rounded-lg border border-purple-500/20">
            <h4 className="text-sm font-semibold text-purple-400 mb-2">Suggested Questions:</h4>
            <div className="space-y-1">
              {next_questions.map((question, index) => (
                <div key={index} className="text-xs text-purple-300">
                  • {question}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  // Handle graceful failure responses
  if (response_type === 'tool_response' && response.graceful_failure) {
    const { reason, suggested_actions } = response.graceful_failure
    
    return (
      <div className="space-y-4">
        <div className="p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
          <h4 className="text-sm font-semibold text-yellow-400 mb-2">Unable to provide answer</h4>
          <p className="text-sm text-yellow-300">{reason}</p>
        </div>

        {suggested_actions && suggested_actions.length > 0 && (
          <div className="p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
            <h4 className="text-sm font-semibold text-blue-400 mb-2">Suggested Actions:</h4>
            <div className="space-y-1">
              {suggested_actions.map((action, index) => (
                <div key={index} className="text-xs text-blue-300">
                  • {action}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  // Handle markdown responses (default case)
  const content = response.markdown_content || response.answer || 'No response available'
  
  return (
    <div className="prose prose-invert max-w-none">
      <ReactMarkdown
        components={{
          // Custom styling for markdown elements
          h1: ({ children }) => <h1 className="text-xl font-bold text-white mb-2">{children}</h1>,
          h2: ({ children }) => <h2 className="text-lg font-semibold text-white mb-2">{children}</h2>,
          h3: ({ children }) => <h3 className="text-base font-semibold text-white mb-1">{children}</h3>,
          p: ({ children }) => <p className="text-sm text-gray-300 mb-2 leading-relaxed">{children}</p>,
          ul: ({ children }) => <ul className="list-disc list-inside text-sm text-gray-300 mb-2 space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal list-inside text-sm text-gray-300 mb-2 space-y-1">{children}</ol>,
          li: ({ children }) => <li className="text-sm text-gray-300">{children}</li>,
          code: ({ children }) => (
            <code className="bg-gray-800 text-green-400 px-1 py-0.5 rounded text-xs font-mono">
              {children}
            </code>
          ),
          pre: ({ children }) => (
            <pre className="bg-gray-800 text-green-400 p-3 rounded-lg overflow-x-auto text-xs font-mono mb-2">
              {children}
            </pre>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-blue-500 pl-4 italic text-gray-400 mb-2">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => (
            <a 
              href={href} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-300 underline"
            >
              {children}
            </a>
          ),
          strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
          em: ({ children }) => <em className="italic text-gray-200">{children}</em>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
