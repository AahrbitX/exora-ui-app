"use client"

import * as React from "react"
import { 
  Plus, 
  Search, 
  FileText, 
  Globe, 
  Edit, 
  Trash2, 
  Download, 
  Upload,
  Filter,
  MoreVertical,
  CheckSquare,
  Square,
  Database,
  X,
  CheckCircle,
  Loader2,
  Link,
  FileUp,
  Sparkles,
  RefreshCcw
} from "lucide-react"
import { plansApi, OrgDocument, DocumentChunk } from "../lib/api/plans-api"
import PlanLimitGuard from "./common/PlanLimitGuard"

interface Document extends OrgDocument {
  type: 'website' | 'document'
  url?: string
  content: string
  chunks: Chunk[]
  status: 'active' | 'inactive' | 'processing'
}

interface Chunk extends DocumentChunk {
  content: string
  metadata: {
    page_title?: string
    section?: string
    word_count: number
    created_at: string
  }
  is_selected: boolean
}

interface KnowledgeBaseProps {
  userId?: string
  orgId?: string
  userEmail?: string
  userName?: string
}

export default function KnowledgeBase({ userId, orgId, userEmail, userName }: KnowledgeBaseProps) {
  const [documents, setDocuments] = React.useState<Document[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [filterType, setFilterType] = React.useState<'all' | 'website' | 'document'>('all')
  const [selectedChunks, setSelectedChunks] = React.useState<string[]>([])
  const [showAddForm, setShowAddForm] = React.useState(false)
  const [editingChunk, setEditingChunk] = React.useState<Chunk | null>(null)
  const [updatingChunk, setUpdatingChunk] = React.useState<string | null>(null)
  const [deletingDocument, setDeletingDocument] = React.useState<string | null>(null)
  
  // Add Content Modal States
  const [showAddModal, setShowAddModal] = React.useState(false)
  const [contentType, setContentType] = React.useState<'website' | 'document' | 'text' | null>(null)
  const [uploadStep, setUploadStep] = React.useState<'select' | 'upload' | 'processing' | 'success'>('select')
  const [uploadProgress, setUploadProgress] = React.useState(0)
  const [currentPhase, setCurrentPhase] = React.useState<string>('')
  const [phaseProgress, setPhaseProgress] = React.useState(0)
  const [formData, setFormData] = React.useState({
    name: '',
    url: '',
    file: null as File | null,
    title: '',
    chunks: [{ section: '', content: '' }] as Array<{section: string, content: string}>
  })

  // Listen for close-all-modals event
  React.useEffect(() => {
    const handleCloseAllModals = () => {
      setShowAddModal(false)
      handleCloseModal()
    }
    window.addEventListener('close-all-modals', handleCloseAllModals)
    return () => {
      window.removeEventListener('close-all-modals', handleCloseAllModals)
    }
  }, [])

  // Fetch real data from API
  React.useEffect(() => {
    const fetchData = async () => {
      if (!orgId) {
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        
        // Fetch documents first
        const documentsResponse = await plansApi.getOrgDocuments(orgId)
        
        console.log('Documents response:', documentsResponse)
        console.log('Documents count:', documentsResponse.data?.length)

        if (documentsResponse.success) {
          // Transform API data to component format and fetch chunks for each document
          const transformedDocuments: Document[] = await Promise.all(
            documentsResponse.data.map(async doc => {
              console.log(`Fetching chunks for document ${doc.id} (${doc.name})...`)
              
              // Fetch chunks individually for each document
              const chunksResponse = await plansApi.getDocumentChunksById(doc.id)
              
              let chunks = []
              if (chunksResponse.success) {
                chunks = chunksResponse.data.map(chunk => ({
                  id: chunk.id,
                  document_id: doc.id,
                  text: chunk.text,
                  section: chunk.section,
                  created_at: chunk.created_at,
                  updated_at: chunk.created_at, // Use created_at as updated_at since backend doesn't provide it
                  content: chunk.text,
                  metadata: {
                    page_title: chunk.section || 'Document Content',
                    section: chunk.section || 'Main',
                    word_count: chunk.text ? chunk.text.split(' ').length : 0,
                    created_at: chunk.created_at.split('T')[0]
                  },
                  is_selected: false
                }))
                console.log(`Found ${chunks.length} chunks for document ${doc.id}`)
              } else {
                console.log(`No chunks found for document ${doc.id}:`, chunksResponse.error)
              }
              
              return {
                ...doc,
                type: doc.file_type === 'website' ? 'website' : 'document',
                url: doc.file_type === 'website' ? doc.storage_path : undefined,
                content: 'Document content processed...',
                chunks,
                status: 'active' as const
              }
            })
          )
          
          setDocuments(transformedDocuments)
        } else {
          setError(documentsResponse.error || 'Failed to fetch documents')
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [orgId])

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         doc.content.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesFilter = filterType === 'all' || doc.type === filterType
    return matchesSearch && matchesFilter
  })

  const handleChunkSelect = (chunkId: string) => {
    setSelectedChunks(prev => 
      prev.includes(chunkId) 
        ? prev.filter(id => id !== chunkId)
        : [...prev, chunkId]
    )
  }

  const handleSelectAll = (documentId: string) => {
    const doc = documents.find(d => d.id === documentId)
    if (!doc) return

    const allChunkIds = doc.chunks.map(c => c.id)
    const allSelected = allChunkIds.every(id => selectedChunks.includes(id))

    if (allSelected) {
      setSelectedChunks(prev => prev.filter(id => !allChunkIds.includes(id)))
    } else {
      setSelectedChunks(prev => [...new Set([...prev, ...allChunkIds])])
    }
  }

  const handleDeleteChunks = async () => {
    if (selectedChunks.length === 0) return
    
    try {
      // Delete chunks one by one
      const deletePromises = selectedChunks.map(chunkId => 
        plansApi.deleteChunk(chunkId)
      )
      
      const results = await Promise.all(deletePromises)
      const failedDeletes = results.filter(result => !result.success)
      
      if (failedDeletes.length === 0) {
        // Update local state
        setDocuments(prev => prev.map(doc => ({
          ...doc,
          chunks: doc.chunks.filter(chunk => !selectedChunks.includes(chunk.id))
        })))
        setSelectedChunks([])
      } else {
        setError(`Failed to delete ${failedDeletes.length} chunks`)
      }
    } catch (error) {
      console.error('Error deleting chunks:', error)
      setError(error instanceof Error ? error.message : 'Unknown error')
    }
  }

  const handleEditChunk = (chunk: Chunk) => {
    setEditingChunk(chunk)
  }

  const handleSaveChunk = async (chunkId: string, newContent: string) => {
    if (!editingChunk) return
    
    setUpdatingChunk(chunkId)
    
    try {
      // Update chunk in database
      const response = await plansApi.updateChunk(chunkId, newContent, editingChunk.section)
      
      if (response.success) {
        // Update local state to reflect the change
        setDocuments(prev => prev.map(doc => ({
          ...doc,
          chunks: doc.chunks.map(chunk => 
            chunk.id === chunkId 
              ? { 
                  ...chunk, 
                  text: newContent, 
                  content: newContent,
                  updated_at: new Date().toISOString(),
                  metadata: {
                    ...chunk.metadata,
                    word_count: newContent.split(' ').length
                  }
                }
              : chunk
          )
        })))
        
        setEditingChunk(null)
        console.log('Chunk updated successfully')
      } else {
        console.error('Failed to update chunk:', response.error)
        setError(response.error || 'Failed to update chunk')
      }
    } catch (error) {
      console.error('Error updating chunk:', error)
      setError(error instanceof Error ? error.message : 'Unknown error')
    } finally {
      setUpdatingChunk(null)
    }
  }

  const handleDeleteDocument = async (documentId: string) => {
    if (!confirm('Are you sure you want to delete this document? This will also delete all its chunks and cannot be undone.')) {
      return
    }
    
    setDeletingDocument(documentId)
    
    try {
      const response = await plansApi.deleteDocument(documentId)
      
      if (response.success) {
        // Remove document from local state
        setDocuments(prev => prev.filter(doc => doc.id !== documentId))
        console.log('Document deleted successfully')
      } else {
        console.error('Failed to delete document:', response.error)
        setError(response.error || 'Failed to delete document')
      }
    } catch (error) {
      console.error('Error deleting document:', error)
      setError(error instanceof Error ? error.message : 'Unknown error')
    } finally {
      setDeletingDocument(null)
    }
  }

  const handleTextPaste = async () => {
    // Validate that we have a title and at least one chunk with content
    const validChunks = formData.chunks.filter(chunk => chunk.content.trim())
    if (!formData.title.trim() || validChunks.length === 0) {
      setError('Please provide a title and at least one chunk with content')
      return
    }

    setUploadStep('processing')
    setUploadProgress(0)
    setCurrentPhase('Processing text content...')
    setPhaseProgress(0)

    try {
      const response = await plansApi.pasteText(
        formData.title,
        validChunks,
        orgId,
        userId,
        'user@example.com', // TODO: Get from user context
        'User', // TODO: Get from user context
        'admin' // TODO: Get from user context
      )

      if (response.success) {
        setUploadProgress(100)
        setCurrentPhase('Text content added successfully!')
        setPhaseProgress(100)
        
        // Refresh plan limits after successful text paste
        window.dispatchEvent(new CustomEvent('refresh-plan-limits'))
        
        // Refresh documents
        const fetchData = async () => {
          if (!orgId) return
          
          try {
            const documentsResponse = await plansApi.getOrgDocuments(orgId)
            if (documentsResponse.data) {
              const documentsWithChunks = await Promise.all(
                documentsResponse.data.map(async (doc) => {
                  const chunksResponse = await plansApi.getDocumentChunksById(doc.id)
                  return {
                    ...doc,
                    type: (doc.file_type === 'website' ? 'website' : 'document') as 'website' | 'document',
                    url: doc.storage_path,
                    status: 'active' as const,
                    content: '', // Add missing content property
                    chunks: chunksResponse.data?.map(chunk => ({
                      id: chunk.id,
                      document_id: chunk.document_id,
                      text: chunk.text,
                      content: chunk.text,
                      metadata: {
                        section: chunk.section,
                        page_number: chunk.page_number || 1,
                        word_count: chunk.text.split(' ').length,
                        created_at: chunk.created_at
                      },
                      is_selected: false,
                      created_at: chunk.created_at,
                      updated_at: chunk.created_at
                    })) || []
                  }
                })
              )
              setDocuments(documentsWithChunks)
            }
          } catch (error) {
            console.error('Error fetching documents:', error)
          }
        }
        await fetchData()
        
        setTimeout(() => {
          setUploadStep('success')
        }, 1000)
      } else {
        setError(response.error || 'Failed to add text content')
        setUploadStep('upload')
      }
    } catch (error) {
      console.error('Error pasting text:', error)
      setError(error instanceof Error ? error.message : 'Unknown error')
      setUploadStep('upload')
    }
  }

  // Chunk management functions
  const addChunk = () => {
    setFormData(prev => ({
      ...prev,
      chunks: [...prev.chunks, { section: '', content: '' }]
    }))
  }

  const removeChunk = (index: number) => {
    if (formData.chunks.length > 1) {
      setFormData(prev => ({
        ...prev,
        chunks: prev.chunks.filter((_, i) => i !== index)
      }))
    }
  }

  const updateChunk = (index: number, field: 'section' | 'content', value: string) => {
    setFormData(prev => ({
      ...prev,
      chunks: prev.chunks.map((chunk, i) => 
        i === index ? { ...chunk, [field]: value } : chunk
      )
    }))
  }

  // Modal Functions
  const handleCloseModal = () => {
    setShowAddModal(false)
    setUploadStep('upload')
    setContentType(null)
    setFormData({ name: '', url: '', file: null, title: '', chunks: [{ section: '', content: '' }] })
    setUploadProgress(0)
    setCurrentPhase('')
    setPhaseProgress(0)
  }

  const handleFileUpload = (file: File) => {
    setFormData(prev => ({ ...prev, file }))
  }

  // Progress simulation for better UX
  const simulateProgress = (phases: Array<{name: string, duration: number, description: string}>) => {
    let totalProgress = 0
    let currentPhaseIndex = 0
    
    const updateProgress = () => {
      if (currentPhaseIndex >= phases.length) return
      
      const phase = phases[currentPhaseIndex]
      setCurrentPhase(phase.name)
      
      const phaseProgressInterval = setInterval(() => {
        setPhaseProgress(prev => {
          const newProgress = prev + (100 / (phase.duration / 100))
          if (newProgress >= 100) {
            clearInterval(phaseProgressInterval)
            totalProgress += (100 / phases.length)
            setUploadProgress(Math.min(totalProgress, 100))
            currentPhaseIndex++
            setPhaseProgress(0)
            if (currentPhaseIndex < phases.length) {
              setTimeout(updateProgress, 500) // Small delay between phases
            }
            return 0
          }
          return newProgress
        })
      }, 100)
    }
    
    updateProgress()
  }

  const handleUrlSubmit = async () => {
    if (!formData.url || !orgId || !userId || !userEmail || !userName) return
    
    setUploadStep('processing')
    setUploadProgress(0)
    setCurrentPhase('')
    setPhaseProgress(0)
    
    try {
      const response = await plansApi.scrapeWebsiteStream(
        formData.url,
        orgId,
        userId,
        userEmail,
        userName,
        'user',
        'knowledge_base',
        (progressData) => {
          // Handle real-time progress updates from backend
          console.log('Progress update:', progressData)
          
          if (progressData.type === 'progress') {
            setCurrentPhase(progressData.description)
            setUploadProgress(progressData.progress)
            setPhaseProgress(100) // Individual phase is complete when we get the update
          }
        }
      )

      if (response.success) {
        setUploadStep('success')
        // Refresh plan limits after successful URL scrape
        window.dispatchEvent(new CustomEvent('refresh-plan-limits'))
        // Refresh the documents list
        setTimeout(() => {
          // Re-fetch documents instead of full page reload
          const fetchDocuments = async () => {
            try {
              const documentsResponse = await plansApi.getOrgDocuments(orgId)
              if (documentsResponse.success && documentsResponse.data) {
                const transformedDocuments: Document[] = await Promise.all(
                  documentsResponse.data.map(async (doc: OrgDocument) => {
                    const chunksResponse = await plansApi.getDocumentChunksById(doc.id)
                    const chunks: Chunk[] = chunksResponse.success && chunksResponse.data
                      ? chunksResponse.data.map((chunk: any) => ({
                          id: chunk.id,
                          document_id: doc.id,
                          text: chunk.text,
                          section: chunk.section,
                          created_at: chunk.created_at,
                          updated_at: chunk.created_at,
                          content: chunk.text,
                          metadata: {
                            page_title: chunk.section || 'Document Content',
                            section: chunk.section || 'Main',
                            word_count: chunk.text ? chunk.text.split(' ').length : 0,
                            created_at: chunk.created_at.split('T')[0]
                          },
                          is_selected: false
                        }))
                      : []
                    
                    return {
                      ...doc,
                      type: doc.file_type === 'website' ? 'website' : 'document',
                      url: doc.file_type === 'website' ? doc.storage_path : undefined,
                      content: '',
                      chunks,
                      status: 'active'
                    }
                  })
                )
                setDocuments(transformedDocuments)
              }
            } catch (err) {
              console.error('Error refreshing documents:', err)
            }
          }
          fetchDocuments()
        }, 2000)
      } else {
        throw new Error(response.error || 'Failed to scrape website')
      }
    } catch (error) {
      console.error('Error scraping website:', error)
      setError(error instanceof Error ? error.message : 'Unknown error')
      setUploadStep('upload')
    }
  }

  const handleFileSubmit = async () => {
    if (!formData.file || !orgId || !userId || !userEmail || !userName) return
    
    setUploadStep('processing')
    setUploadProgress(0)
    setCurrentPhase('')
    setPhaseProgress(0)
    
    try {
      const response = await plansApi.uploadDocumentStream(
        formData.file,
        orgId,
        userId,
        userEmail,
        userName,
        'user',
        formData.file.type,
        'knowledge_base',
        (progressData) => {
          // Handle real-time progress updates from backend
          console.log('Upload progress update:', progressData)
          
          if (progressData.type === 'progress') {
            setCurrentPhase(progressData.description)
            setUploadProgress(progressData.progress)
            setPhaseProgress(100) // Individual phase is complete when we get the update
          }
        }
      )

      if (response.success) {
        setUploadStep('success')
        // Refresh plan limits after successful file upload
        window.dispatchEvent(new CustomEvent('refresh-plan-limits'))
        // Refresh the documents list after successful upload
        setTimeout(() => {
          // Re-fetch documents instead of full page reload
          const fetchDocuments = async () => {
            try {
              const documentsResponse = await plansApi.getOrgDocuments(orgId)
              if (documentsResponse.success && documentsResponse.data) {
                const transformedDocuments: Document[] = await Promise.all(
                  documentsResponse.data.map(async (doc: OrgDocument) => {
                    const chunksResponse = await plansApi.getDocumentChunksById(doc.id)
                    const chunks: Chunk[] = chunksResponse.success && chunksResponse.data
                      ? chunksResponse.data.map((chunk: any) => ({
                          id: chunk.id,
                          document_id: doc.id,
                          text: chunk.text,
                          section: chunk.section,
                          created_at: chunk.created_at,
                          updated_at: chunk.created_at,
                          content: chunk.text,
                          metadata: {
                            page_title: chunk.section || 'Document Content',
                            section: chunk.section || 'Main',
                            word_count: chunk.text ? chunk.text.split(' ').length : 0,
                            created_at: chunk.created_at.split('T')[0]
                          },
                          is_selected: false
                        }))
                      : []
                    
                    return {
                      ...doc,
                      type: doc.file_type === 'website' ? 'website' : 'document',
                      url: doc.file_type === 'website' ? doc.storage_path : undefined,
                      content: '',
                      chunks,
                      status: 'active'
                    }
                  })
                )
                setDocuments(transformedDocuments)
              }
            } catch (err) {
              console.error('Error refreshing documents:', err)
            }
          }
          fetchDocuments()
        }, 2000)
      } else {
        throw new Error(response.error || 'Failed to upload document')
      }
    } catch (error) {
      console.error('Error uploading document:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      setError(errorMessage)
      setUploadStep('upload')
      // Show error modal/alert - don't redirect
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white/60">Loading knowledge base...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      {/* <div>
        <h1 className="text-2xl font-bold text-white mb-2">Knowledge Base</h1>
        <p className="text-white/60">Manage website content and documents for your chatbot</p>
      </div> */}

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center justify-between">
          <p className="text-red-400">{error}</p>
          <button
            onClick={() => setError(null)}
            className="text-red-400 hover:text-red-300 transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div className="flex flex-col md:flex-row gap-4 flex-1">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/40 size-4" />
            <input
              type="text"
              placeholder="Search documents and chunks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full md:w-80 bg-[#1a1a1a] border border-white/10 text-white rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:border-white/20"
            />
          </div>

          {/* Filter */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as 'all' | 'website' | 'document')}
            className="bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20"
          >
            <option value="all">All Types</option>
            <option value="website">Website Content</option>
            <option value="document">Documents</option>
          </select>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {selectedChunks.length > 0 && (
            <button
              onClick={handleDeleteChunks}
              className="flex items-center gap-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 px-4 py-2 rounded-lg transition-colors"
            >
              <Trash2 className="size-4" />
              Delete ({selectedChunks.length})
            </button>
          )}
          
          {/* Direct Icon Buttons for Content Types */}
          <div className="flex items-center gap-2 ml-auto">
            {/* Website Content Icon */}
            <PlanLimitGuard feature="url_ingest" showUpgradePrompt={true} autoShow={false}>
              <button
                onClick={() => {
                  setContentType('website')
                  setUploadStep('upload')
                  setShowAddModal(true)
                  setFormData({ name: '', url: '', file: null, title: '', chunks: [{ section: '', content: '' }] })
                }}
                className="group w-10 h-10 flex items-center justify-center hover:bg-white/5 rounded-lg transition-all duration-200"
                title="Add Website Content"
              >
                <Globe className="size-5 text-white/60 group-hover:text-white transition-colors" />
              </button>
            </PlanLimitGuard>

            {/* Document Upload Icon */}
            <PlanLimitGuard feature="upload" showUpgradePrompt={true} autoShow={false}>
              <button
                onClick={() => {
                  setContentType('document')
                  setUploadStep('upload')
                  setShowAddModal(true)
                  setFormData({ name: '', url: '', file: null, title: '', chunks: [{ section: '', content: '' }] })
                }}
                className="group w-10 h-10 flex items-center justify-center hover:bg-white/5 rounded-lg transition-all duration-200"
                title="Upload Document"
              >
                <FileUp className="size-5 text-white/60 group-hover:text-white transition-colors" />
              </button>
            </PlanLimitGuard>

            {/* Paste Text Icon */}
            <PlanLimitGuard feature="copy_paste" showUpgradePrompt={true} autoShow={false}>
              <button
                onClick={() => {
                  setContentType('text')
                  setUploadStep('upload')
                  setShowAddModal(true)
                  setFormData({ name: '', url: '', file: null, title: '', chunks: [{ section: '', content: '' }] })
                }}
                className="group w-10 h-10 flex items-center justify-center hover:bg-white/5 rounded-lg transition-all duration-200"
                title="Paste as Text"
              >
                <FileText className="size-5 text-white/60 group-hover:text-white transition-colors" />
              </button>
            </PlanLimitGuard>
          </div>
        </div>
      </div>

      {/* Documents List */}
      <div className="space-y-6">
        {filteredDocuments.length === 0 ? (
          <div className="text-center py-12">
            {/* <Database className="w-16 h-16 text-white/20 mx-auto mb-4" /> */}
            <h3 className="text-xl font-semibold text-white mb-2">No Documents Found</h3>
            <p className="text-white/60 mb-4">Add your first document or website content to get started</p>
            <div className="flex items-center justify-center gap-3">
              {/* Website Content Icon */}
              <PlanLimitGuard feature="url_ingest" showUpgradePrompt={true} autoShow={false}>
                <button
                  onClick={() => {
                    setContentType('website')
                    setUploadStep('upload')
                    setShowAddModal(true)
                    setFormData({ name: '', url: '', file: null, title: '', chunks: [{ section: '', content: '' }] })
                  }}
                  className="group w-14 h-14 flex flex-col items-center justify-center hover:bg-white/5 rounded-xl transition-all duration-200"
                  title="Add Website Content"
                >
                  <Globe className="size-6 text-white/60 group-hover:text-white transition-colors mb-1" />
                  <span className="text-xs text-white/70">Website</span>
                </button>
              </PlanLimitGuard>

              {/* Document Upload Icon */}
              <PlanLimitGuard feature="upload" showUpgradePrompt={true} autoShow={false}>
                <button
                  onClick={() => {
                    setContentType('document')
                    setUploadStep('upload')
                    setShowAddModal(true)
                    setFormData({ name: '', url: '', file: null, title: '', chunks: [{ section: '', content: '' }] })
                  }}
                  className="group w-14 h-14 flex flex-col items-center justify-center hover:bg-white/5 rounded-xl transition-all duration-200"
                  title="Upload Document"
                >
                  <FileUp className="size-6 text-white/60 group-hover:text-white transition-colors mb-1" />
                  <span className="text-xs text-white/70">Upload</span>
                </button>
              </PlanLimitGuard>

              {/* Paste Text Icon */}
              <PlanLimitGuard feature="copy_paste" showUpgradePrompt={true} autoShow={false}>
                <button
                  onClick={() => {
                    setContentType('text')
                    setUploadStep('upload')
                    setShowAddModal(true)
                    setFormData({ name: '', url: '', file: null, title: '', chunks: [{ section: '', content: '' }] })
                  }}
                  className="group w-14 h-14 flex flex-col items-center justify-center hover:bg-white/5 rounded-xl transition-all duration-200"
                  title="Paste as Text"
                >
                  <FileText className="size-6 text-white/60 group-hover:text-white transition-colors mb-1" />
                  <span className="text-xs text-white/70">Paste</span>
                </button>
              </PlanLimitGuard>
            </div>
          </div>
        ) : (
          filteredDocuments.map((document) => (
            <div key={document.id} className="bg-[#2a2a2a] rounded-lg border border-white/10 overflow-hidden">
              {/* Document Header */}
              <div className="p-6 border-b border-white/5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      document.type === 'website' ? 'bg-blue-500/20' : 'bg-green-500/20'
                    }`}>
                      {document.type === 'website' ? (
                        <Globe className="size-5 text-blue-400" />
                      ) : (
                        <FileText className="size-5 text-green-400" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">{document.name}</h3>
                      <div className="flex items-center gap-4 text-sm text-white/60">
                        <span className="capitalize">{document.type}</span>
                        {document.url && <span>{document.url}</span>}
                        <span>{document.chunks.length} chunks</span>
                        <span className={`px-2 py-1 rounded text-xs ${
                          document.status === 'active' 
                            ? 'bg-green-500/20 text-green-400' 
                            : 'bg-yellow-500/20 text-yellow-400'
                        }`}>
                          {document.status}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleSelectAll(document.id)}
                      className="text-white/60 hover:text-white transition-colors"
                      title="Select All Chunks"
                    >
                      {document.chunks.every(c => selectedChunks.includes(c.id)) ? (
                        <CheckSquare className="size-4" />
                      ) : (
                        <Square className="size-4" />
                      )}
                    </button>
                    <button className="text-white/60 hover:text-white transition-colors">
                      <MoreVertical className="size-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteDocument(document.id)}
                      disabled={deletingDocument === document.id}
                      className="text-white/60 hover:text-red-400 disabled:text-white/20 transition-colors"
                      title="Delete Document"
                    >
                      {deletingDocument === document.id ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Trash2 className="size-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Chunks */}
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">Document Chunks</h3>
                  <button
                    onClick={() => {
                      // Refresh chunks for this document
                      const refreshChunks = async () => {
                        try {
                          const response = await plansApi.getDocumentChunksById(document.id)
                          if (response.success) {
                            const updatedChunks = response.data.map(chunk => ({
                              id: chunk.id,
                              document_id: document.id,
                              text: chunk.text,
                              section: chunk.section,
                              created_at: chunk.created_at,
                              updated_at: chunk.created_at, // Use created_at as updated_at since backend doesn't provide it
                              content: chunk.text,
                              metadata: {
                                page_title: chunk.section || 'Document Content',
                                section: chunk.section || 'Main',
                                word_count: chunk.text ? chunk.text.split(' ').length : 0,
                                created_at: chunk.created_at.split('T')[0]
                              },
                              is_selected: false
                            }))
                            
                            setDocuments(prev => prev.map(doc => 
                              doc.id === document.id 
                                ? { ...doc, chunks: updatedChunks }
                                : doc
                            ))
                          }
                        } catch (error) {
                          console.error('Failed to refresh chunks:', error)
                        }
                      }
                      refreshChunks()
                    }}
                    className="text-white/60 hover:text-white transition-colors text-sm"
                  >
                    <RefreshCcw className="size-4 mr-1" />
                  </button>
                </div>
                
                {document.chunks.length === 0 ? (
                  <div className="text-center py-8 text-white/60">
                    <Database className="size-12 mx-auto mb-4 opacity-50" />
                    <p>No chunks found for this document</p>
                    <p className="text-sm mt-2">Try refreshing or check if the document was processed correctly</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {document.chunks.map((chunk) => (
                    <div key={chunk.id} className="bg-[#1a1a1a] rounded-lg p-4 border border-white/5">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleChunkSelect(chunk.id)}
                            className="text-white/60 hover:text-white transition-colors"
                          >
                            {selectedChunks.includes(chunk.id) ? (
                              <CheckSquare className="size-4" />
                            ) : (
                              <Square className="size-4" />
                            )}
                          </button>
                          <div className="text-sm text-white/60">
                            <span>{chunk.metadata.word_count} words</span>
                            {chunk.metadata.page_title && (
                              <span className="ml-2">• {chunk.metadata.page_title}</span>
                            )}
                            {/* {chunk.metadata.section && (
                              <span className="ml-2">• {chunk.metadata.section}</span>
                            )} */}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEditChunk(chunk)}
                            className="text-white/60 hover:text-white transition-colors"
                            title="Edit Chunk"
                          >
                            <Edit className="size-4" />
                          </button>
                          <button
                            onClick={() => handleChunkSelect(chunk.id)}
                            className="text-white/60 hover:text-white transition-colors"
                            title="Delete Chunk"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </div>
                      
                      <div className="text-white/80 text-sm leading-relaxed">
                        {editingChunk?.id === chunk.id ? (
                          <div className="space-y-3">
                            <textarea
                              value={editingChunk.content}
                              onChange={(e) => setEditingChunk(prev => prev ? {...prev, content: e.target.value} : null)}
                              className="w-full bg-[#2a2a2a] border border-white/10 text-white rounded-lg p-3 focus:outline-none focus:border-white/20 resize-none"
                              rows={4}
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleSaveChunk(chunk.id, editingChunk.content)}
                                disabled={updatingChunk === chunk.id}
                                className="bg-[#3a7bd5] hover:bg-[#4a8be5] disabled:bg-[#3a7bd5]/50 text-white px-4 py-2 rounded text-sm transition-colors flex items-center gap-2"
                              >
                                {updatingChunk === chunk.id ? (
                                  <>
                                    <Loader2 className="size-3 animate-spin" />
                                    Saving...
                                  </>
                                ) : (
                                  'Save'
                                )}
                              </button>
                              <button
                                onClick={() => setEditingChunk(null)}
                                className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded text-sm transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p>{chunk.content}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Content Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#2a2a2a] rounded-2xl border border-white/10 w-full max-w-2xl max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <div>
                <h2 className="text-xl font-semibold text-white">Add Content to Knowledge Base</h2>
                <p className="text-white/60 text-sm mt-1">Choose how you want to add content</p>
              </div>
              <button
                onClick={handleCloseModal}
                className="text-white/60 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-lg"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6">
              {uploadStep === 'upload' && contentType === 'website' && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-6">
                    <button
                      onClick={handleCloseModal}
                      className="text-white/60 hover:text-white transition-colors"
                    >
                      <X className="size-5" />
                    </button>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                        <Globe className="size-4 text-blue-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-white">Add Website Content</h3>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-sm text-white/70 mb-2 block">Website Name (Optional)</label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="e.g., Company Website"
                        className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-white/70 mb-2 block">Website URL *</label>
                      <div className="relative">
                        <Link className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/40 size-4" />
                        <input
                          type="url"
                          value={formData.url}
                          onChange={(e) => setFormData(prev => ({ ...prev, url: e.target.value }))}
                          placeholder="https://example.com"
                          className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:border-white/20"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <PlanLimitGuard feature="url_ingest" showUpgradePrompt={true} autoShow={false}>
                    <button
                      onClick={handleUrlSubmit}
                      disabled={!formData.url}
                      className="flex-1 bg-[#3a7bd5] hover:bg-[#4a8be5] disabled:bg-white/10 disabled:cursor-not-allowed text-white px-6 py-2 rounded-lg font-medium transition-colors"
                    >
                      Process Website
                    </button>
                    </PlanLimitGuard>
                    <button
                      onClick={handleCloseModal}
                      className="bg-white/10 hover:bg-white/20 text-white px-6 py-2 rounded-lg font-medium transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {uploadStep === 'upload' && contentType === 'document' && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-6">
                    <button
                      onClick={handleCloseModal}
                      className="text-white/60 hover:text-white transition-colors"
                    >
                      <X className="size-5" />
                    </button>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
                        <FileUp className="size-4 text-green-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-white">Upload Document</h3>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-sm text-white/70 mb-2 block">Document Name (Optional)</label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="e.g., Product Manual"
                        className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-white/70 mb-2 block">Select File *</label>
                      <div className="border-2 border-dashed border-white/20 rounded-lg p-8 text-center hover:border-white/30 transition-colors">
                        <FileUp className="w-12 h-12 text-white/40 mx-auto mb-4" />
                        <p className="text-white/60 mb-2">Drop your file here or click to browse</p>
                        <p className="text-white/40 text-sm">Supports PDF, DOC, DOCX, TXT files up to 10MB</p>
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx,.txt"
                          onChange={(e) => e.target.files && handleFileUpload(e.target.files[0])}
                          className="hidden"
                          id="file-upload"
                        />
                        <label
                          htmlFor="file-upload"
                          className="inline-block mt-4 bg-[#3a7bd5] hover:bg-[#4a8be5] text-white px-6 py-2 rounded-lg cursor-pointer transition-colors"
                        >
                          Choose File
                        </label>
                      </div>
                      {formData.file && (
                        <div className="mt-3 p-3 bg-[#1a1a1a] rounded-lg border border-white/10">
                          <div className="flex items-center gap-3">
                            <FileText className="size-4 text-white/60" />
                            <span className="text-white text-sm">{formData.file.name}</span>
                            <span className="text-white/40 text-xs ml-auto">
                              {(formData.file.size / 1024 / 1024).toFixed(2)} MB
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <PlanLimitGuard feature="upload" showUpgradePrompt={true} autoShow={false}>
                    <button
                      onClick={handleFileSubmit}
                      disabled={!formData.file}
                      className="flex-1 bg-[#3a7bd5] hover:bg-[#4a8be5] disabled:bg-white/10 disabled:cursor-not-allowed text-white px-6 py-2 rounded-lg font-medium transition-colors"
                    >
                      Upload Document
                    </button>
                    </PlanLimitGuard>
                    <button
                      onClick={handleCloseModal}
                      className="bg-white/10 hover:bg-white/20 text-white px-6 py-2 rounded-lg font-medium transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {uploadStep === 'upload' && contentType === 'text' && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-6">
                    <button
                      onClick={handleCloseModal}
                      className="text-white/60 hover:text-white transition-colors"
                    >
                      <X className="size-5" />
                    </button>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center">
                        <FileText className="size-4 text-purple-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-white">Paste Text Content</h3>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <label className="text-sm text-white/70 mb-2 block">Document Title *</label>
                      <input
                        type="text"
                        value={formData.title}
                        onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                        placeholder="e.g., Company Policies, Meeting Notes, etc."
                        className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20"
                      />
                    </div>

                    {/* Chunks Section */}
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <label className="text-sm text-white/70">Content Chunks</label>
                        <button
                          onClick={addChunk}
                          className="text-purple-400 hover:text-purple-300 text-sm font-medium flex items-center gap-1"
                        >
                          <Plus className="size-4" />
                          Add Chunk
                        </button>
                      </div>
                      
                      <div className="space-y-4">
                        {formData.chunks.map((chunk, index) => (
                          <div key={index} className="bg-[#1a1a1a] border border-white/10 rounded-lg p-4">
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-sm text-white/60">Chunk {index + 1}</span>
                              {formData.chunks.length > 1 && (
                                <button
                                  onClick={() => removeChunk(index)}
                                  className="text-red-400 hover:text-red-300 text-sm"
                                >
                                  <Trash2 className="size-4" />
                                </button>
                              )}
                            </div>
                            
                            <div className="space-y-3">
                              <div>
                                <label className="text-xs text-white/50 mb-1 block">Section Title (optional)</label>
                                <input
                                  type="text"
                                  value={chunk.section}
                                  onChange={(e) => updateChunk(index, 'section', e.target.value)}
                                  placeholder="e.g., Introduction, Overview, etc."
                                  className="w-full bg-[#0a0a0a] border border-white/5 text-white rounded px-3 py-2 text-sm focus:outline-none focus:border-white/20"
                                />
                              </div>
                              <div>
                                <label className="text-xs text-white/50 mb-1 block">Content *</label>
                                <textarea
                                  value={chunk.content}
                                  onChange={(e) => updateChunk(index, 'content', e.target.value)}
                                  placeholder="Paste your text content here..."
                                  rows={4}
                                  className="w-full bg-[#0a0a0a] border border-white/5 text-white rounded px-3 py-2 text-sm focus:outline-none focus:border-white/20 resize-none"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <PlanLimitGuard feature="copy_paste" showUpgradePrompt={true} autoShow={false}>
                    <button
                      onClick={handleTextPaste}
                      disabled={!formData.title.trim() || formData.chunks.every(chunk => !chunk.content.trim())}
                      className="flex-1 bg-[#3a7bd5] hover:bg-[#4a8be5] disabled:bg-white/10 disabled:cursor-not-allowed text-white px-6 py-2 rounded-lg font-medium transition-colors"
                    >
                      Add Text Content
                    </button>
                    </PlanLimitGuard>
                    <button
                      onClick={handleCloseModal}
                      className="bg-white/10 hover:bg-white/20 text-white px-6 py-2 rounded-lg font-medium transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {uploadStep === 'processing' && (
                <div className="py-12">
                  <div className="text-center mb-8">
                    <div className="relative mb-6">
                      <div className="w-20 h-20 bg-[#3a7bd5]/20 rounded-full flex items-center justify-center mx-auto">
                        <Loader2 className="size-8 text-[#3a7bd5] animate-spin" />
                      </div>
                      <div className="absolute inset-0 w-20 h-20 border-2 border-[#3a7bd5]/30 rounded-full mx-auto animate-pulse"></div>
                    </div>
                    <h3 className="text-xl font-semibold text-white mb-2">Processing Content</h3>
                    <p className="text-white/60 mb-6">
                      {contentType === 'website' 
                        ? 'Scraping and analyzing website content...' 
                        : 'Extracting and processing document content...'
                      }
                    </p>
                  </div>

                  
                  {/* Overall Progress */}
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-white/70 text-sm">Overall Progress</span>
                      <span className="text-white/60 text-sm">{Math.round(uploadProgress)}%</span>
                    </div>
                    <div className="w-full bg-white/10 rounded-full h-1.5">
                      <div 
                        className="bg-[#3a7bd5] h-1.5 rounded-full transition-all duration-300 ease-out"
                        style={{ width: `${uploadProgress}%` }}
                      ></div>
                    </div>
                  </div>
                  
                  {/* Phase List */}
                  {/* <div className="space-y-3">
                    <h4 className="text-white/70 text-sm font-medium mb-3">Processing Steps:</h4>
                    <div className="space-y-2">
                      {[
                        { name: 'Initializing services', icon: Globe, phase: 'initializing', completed: uploadProgress > 5 },
                        { name: 'Setting up organization', icon: Database, phase: 'organization_setup', completed: uploadProgress > 10 },
                        { name: 'Creating document record', icon: FileText, phase: 'document_creation', completed: uploadProgress > 15 },
                        { name: 'Processing file content', icon: FileUp, phase: 'file_processing', completed: uploadProgress > 35 },
                        { name: 'Processing chunks', icon: Database, phase: 'chunk_processing', completed: uploadProgress > 60 },
                        { name: 'Generating embeddings', icon: Sparkles, phase: 'embedding_generation', completed: uploadProgress > 85 },
                        { name: 'Storing vectors', icon: CheckCircle, phase: 'vector_storage', completed: uploadProgress > 95 }
                      ].map((step, index) => {
                        const Icon = step.icon
                        const isCurrent = currentPhase.includes(step.name) || currentPhase.includes(step.phase)
                        const isCompleted = step.completed
                        
                        return (
                          <div key={index} className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${
                            isCurrent ? 'bg-[#3a7bd5]/10' : isCompleted ? 'bg-green-500/10' : 'bg-white/5'
                          }`}>
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                              isCompleted ? 'bg-green-500/20' : isCurrent ? 'bg-[#3a7bd5]/20' : 'bg-white/10'
                            }`}>
                              {isCompleted ? (
                                <CheckCircle className="size-3 text-green-400" />
                              ) : isCurrent ? (
                                <Loader2 className="size-3 text-[#3a7bd5] animate-spin" />
                              ) : (
                                <Icon className="size-3 text-white/40" />
                              )}
                            </div>
                            <span className={`text-sm ${
                              isCompleted ? 'text-green-400' : isCurrent ? 'text-[#3a7bd5]' : 'text-white/60'
                            }`}>
                              {step.name}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div> */}
                </div>
              )}

              {uploadStep === 'success' && (
                <div className="text-center py-12">
                  <div className="relative mb-6">
                    <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto">
                      <CheckCircle className="size-8 text-green-400" />
                    </div>
                    <div className="absolute inset-0 w-20 h-20 border-2 border-green-500/30 rounded-full mx-auto animate-ping"></div>
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-2">Content Added Successfully!</h3>
                  <p className="text-white/60 mb-6">
                    Your {contentType === 'website' ? 'website content' : contentType === 'document' ? 'document' : 'text content'} has been processed and added to your knowledge base.
                  </p>
                  
                  <div className="flex items-center justify-center gap-2 text-green-400 mb-6">
                    <Sparkles className="size-4" />
                    <span className="text-sm font-medium">Ready for AI training</span>
                    <Sparkles className="size-4" />
                  </div>

                  <button
                    onClick={handleCloseModal}
                    className="bg-[#3a7bd5] hover:bg-[#4a8be5] text-white px-8 py-3 rounded-lg font-medium transition-colors"
                  >
                    Continue
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
