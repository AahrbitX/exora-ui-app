import React from 'react'
import ChatMessageRenderer from './ChatMessageRenderer'

// Test component to demonstrate both response types
export default function ChatResponseTest() {
  // Example tool response
  const toolResponse = {
    response_type: 'tool_response' as const,
    answer: 'This is a fallback answer',
    tool_response: {
      answer_html: '## Machine Learning Overview\n\nMachine learning is a subset of artificial intelligence that enables computers to learn and make decisions from data without being explicitly programmed.',
      citations: [
        {
          source_number: 1,
          title: 'Introduction to Machine Learning',
          url: 'https://example.com/ml-intro'
        },
        {
          source_number: 2,
          title: 'AI Fundamentals',
          url: 'https://example.com/ai-fundamentals'
        }
      ],
      confidence_score: 0.85,
      next_questions: [
        'What are the different types of machine learning?',
        'How does supervised learning work?',
        'What is the difference between AI and ML?'
      ]
    }
  }

  // Example graceful failure response
  const gracefulFailureResponse = {
    response_type: 'tool_response' as const,
    answer: 'This is a fallback answer',
    graceful_failure: {
      reason: 'I don\'t have enough information about quantum computing to provide a comprehensive answer.',
      suggested_actions: [
        'Try asking about classical computing instead',
        'Upload a document about quantum computing',
        'Ask a more specific question about quantum mechanics'
      ]
    }
  }

  // Example markdown response
  const markdownResponse = {
    response_type: 'markdown' as const,
    answer: 'This is a markdown response',
    markdown_content: `# Welcome to Exora!

## What I can help you with:

- **Document Analysis**: Upload PDFs, Word docs, or text files
- **Website Scraping**: Extract content from websites
- **Knowledge Base**: Search through your uploaded content
- **Q&A**: Ask questions about your documents

### Getting Started

1. Upload a document or scrape a website
2. Ask questions about the content
3. Get detailed answers with citations

> **Tip**: The more specific your questions, the better answers I can provide!`
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <h1 className="text-3xl font-bold text-white mb-8">Chat Response Types Demo</h1>
      
      {/* Tool Response Example */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-blue-400">Tool Schema Response</h2>
        <div className="bg-gradient-to-br from-[#1a0b2e]/60 to-[#3b0764]/30 backdrop-blur-xl text-white border border-[#a78bfa]/20 rounded-xl p-4">
          <ChatMessageRenderer response={toolResponse} />
        </div>
      </div>

      {/* Graceful Failure Example */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-yellow-400">Graceful Failure Response</h2>
        <div className="bg-gradient-to-br from-[#1a0b2e]/60 to-[#3b0764]/30 backdrop-blur-xl text-white border border-[#a78bfa]/20 rounded-xl p-4">
          <ChatMessageRenderer response={gracefulFailureResponse} />
        </div>
      </div>

      {/* Markdown Response Example */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-green-400">Markdown Response</h2>
        <div className="bg-gradient-to-br from-[#1a0b2e]/60 to-[#3b0764]/30 backdrop-blur-xl text-white border border-[#a78bfa]/20 rounded-xl p-4">
          <ChatMessageRenderer response={markdownResponse} />
        </div>
      </div>
    </div>
  )
}
