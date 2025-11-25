"use client"

import * as React from "react"
import { ArrowLeft, Plus, Globe, Settings, Palette, Shield, Copy, Check } from "lucide-react"
import { plansApi, Integration, CreateWebsiteIntegrationRequest } from "../lib/api/plans-api"
import PlanLimitGuard from "./common/PlanLimitGuard"

interface WebsiteIntegrationsProps {
  userId?: string
  orgId?: string
  onBack?: () => void
}

interface IntegrationType {
  id: string
  name: string
  displayName: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  color: string
  isAvailable: boolean
}

export default function WebsiteIntegrations({ userId, orgId, onBack }: WebsiteIntegrationsProps) {
  const [integrations, setIntegrations] = React.useState<Integration[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [showAddForm, setShowAddForm] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [showScriptModal, setShowScriptModal] = React.useState(false)
  const [selectedIntegration, setSelectedIntegration] = React.useState<Integration | null>(null)
  const [copiedStates, setCopiedStates] = React.useState<{[key: string]: boolean}>({})
  const [selectedIntegrationType, setSelectedIntegrationType] = React.useState<string | null>(null)

  // Integration types data
  const integrationTypes: IntegrationType[] = [
    {
      id: 'website',
      name: 'website',
      displayName: 'Website Integration',
      description: 'Add chatbot widget to your website',
      icon: Globe,
      color: '#3a7bd5',
      isAvailable: true
    },
    {
      id: 'slack',
      name: 'slack',
      displayName: 'Slack Integration',
      description: 'Connect chatbot to Slack workspace',
      icon: Settings,
      color: '#4A154B',
      isAvailable: false
    },
    {
      id: 'discord',
      name: 'discord',
      displayName: 'Discord Integration',
      description: 'Add bot to Discord server',
      icon: Settings,
      color: '#5865F2',
      isAvailable: false
    },
    {
      id: 'telegram',
      name: 'telegram',
      displayName: 'Telegram Bot',
      description: 'Create Telegram bot',
      icon: Settings,
      color: '#0088CC',
      isAvailable: false
    }
  ]

  // Form state
  const [formData, setFormData] = React.useState({
    name: '',
    domain: '',
    cors_enabled: true,
    widget_enabled: true,
    widget_position: 'bottom-right',
    widget_theme: 'dark'
  })

  React.useEffect(() => {
    const fetchIntegrations = async () => {
      if (!orgId) return
      
      try {
        setLoading(true)
        const response = await plansApi.getIntegrations(orgId)
        if (response.success) {
          console.log('[website-integrations] Fetched integrations:', {
            count: response.data.length,
            integrations: response.data
          })
          setIntegrations(response.data)
        } else {
          setError(response.error || 'Failed to fetch integrations')
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      } finally {
        setLoading(false)
      }
    }

    fetchIntegrations()
  }, [orgId])

  // Log when component renders with website integration type selected
  React.useEffect(() => {
    if (selectedIntegrationType === 'website') {
      console.log('[website-integrations] Website integration module rendered', {
        orgId,
        userId,
        integrationsCount: integrations.length,
        showAddForm
      })
    }
  }, [selectedIntegrationType, orgId, userId, integrations.length, showAddForm])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!orgId) return
    
    setSaving(true)

    try {
      const integrationData: CreateWebsiteIntegrationRequest = {
        name: formData.name || 'Website Integration',
        domain: formData.domain,
        cors_enabled: formData.cors_enabled,
        widget_enabled: formData.widget_enabled,
        widget_position: formData.widget_position,
        widget_theme: formData.widget_theme
      }

      const response = await plansApi.createWebsiteIntegration(orgId, integrationData)
      if (response.success) {
        // Refresh plan limits after successful domain addition
        window.dispatchEvent(new CustomEvent('refresh-plan-limits'))
        // Refresh integrations list
        const integrationsResponse = await plansApi.getIntegrations(orgId)
        if (integrationsResponse.success) {
          setIntegrations(integrationsResponse.data)
        }
        setShowAddForm(false)
        setFormData({
          name: '',
          domain: '',
          cors_enabled: true,
          widget_enabled: true,
          widget_position: 'bottom-right',
          widget_theme: 'dark'
        })
      } else {
        setError(response.error || 'Failed to create integration')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setSaving(false)
    }
  }

  const handleCopyScript = async (script: string, key: string) => {
    try {
      await navigator.clipboard.writeText(script)
      setCopiedStates(prev => ({ ...prev, [key]: true }))
      setTimeout(() => {
        setCopiedStates(prev => ({ ...prev, [key]: false }))
      }, 2000)
    } catch (err) {
      console.error('Failed to copy script:', err)
    }
  }

  const generateIntegrationScript = (integration: Integration) => {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
    
    return `<!-- EXORA Chatbot Integration Script -->
<script src="${baseUrl}/static/config.js" defer></script>
<script
  src="${baseUrl}/static/widget.js"
  data-client-id="${orgId}"
  defer
></script>`
  }

  // Render integration type cards
  const renderIntegrationCards = () => {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {integrationTypes.map((integrationType) => {
          const Icon = integrationType.icon
          const isActive = integrations.some(integration => 
            integration.integration_type.name === integrationType.name
          )
          
          return (
            <div
              key={integrationType.id}
              onClick={() => {
                if (integrationType.isAvailable) {
                  setSelectedIntegrationType(integrationType.id)
                }
              }}
              className={`relative bg-[#2a2a2a] rounded-lg p-6 border transition-all cursor-pointer ${
                integrationType.isAvailable 
                  ? 'border-white/10 hover:border-white/20 hover:bg-[#2a2a2a]/80' 
                  : 'border-white/5 opacity-50 cursor-not-allowed'
              }`}
            >
              {/* Status indicator */}
              <div className="absolute top-4 right-4">
                {isActive ? (
                  <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                ) : (
                  <div className="w-3 h-3 bg-white/20 rounded-full"></div>
                )}
              </div>

              {/* Icon */}
              <div 
                className="w-12 h-12 rounded-lg flex items-center justify-center mb-4"
                style={{ backgroundColor: integrationType.color }}
              >
                <Icon className="size-6 text-white" />
              </div>

              {/* Content */}
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">
                  {integrationType.displayName}
                </h3>
                <p className="text-white/60 text-sm mb-4">
                  {integrationType.description}
                </p>
                
                {/* Status */}
                <div className="flex items-center justify-between">
                  <span className={`text-xs px-2 py-1 rounded ${
                    isActive 
                      ? 'bg-green-500/20 text-green-400' 
                      : 'bg-white/10 text-white/60'
                  }`}>
                    {isActive ? 'Active' : 'Not Configured'}
                  </span>
                  
                  {!integrationType.isAvailable && (
                    <span className="text-xs text-white/40">Coming Soon</span>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  // Render specific integration module
  const renderIntegrationModule = () => {
    if (!selectedIntegrationType) return null

    switch (selectedIntegrationType) {
      case 'website':
        return (
          <div className="space-y-6">
            {/* Header with back button */}
            <div className="space-y-4">
              <button
                onClick={() => setSelectedIntegrationType(null)}
                className="flex items-center gap-2 text-white/60 hover:text-white transition-colors"
              >
                <ArrowLeft className="size-4" />
                Back to Integrations
              </button>
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">Website Integration</h2>
                <p className="text-white/60">Configure chatbot widgets for your websites</p>
              </div>
            </div>

            {/* Add Integration Button */}
            <div>
              <PlanLimitGuard feature="add_domain" showUpgradePrompt={true}>
              <button
                  onClick={() => {
                    console.log('[website-integrations] Add Website Integration button clicked', {
                      orgId,
                      userId,
                      integrationsCount: integrations.length
                    })
                    setShowAddForm(true)
                  }}
                className="flex items-center gap-2 bg-[#3a7bd5] hover:bg-[#4a8be5] text-white px-4 py-2 rounded-lg transition-colors"
              >
                <Plus className="size-4" />
                Add Website Integration
              </button>
              </PlanLimitGuard>
            </div>

            {/* Add Integration Form */}
            {showAddForm && (
              <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
                <h2 className="text-xl font-semibold text-white mb-4">Add New Website Integration</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-white/70 mb-2 block">Integration Name</label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20"
                        placeholder="My Website Integration"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-white/70 mb-2 block">Domain</label>
                      <input
                        type="text"
                        value={formData.domain}
                        onChange={(e) => setFormData(prev => ({ ...prev, domain: e.target.value }))}
                        className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20"
                        placeholder="example.com"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-white/70 mb-2 block">Widget Position</label>
                      <select
                        value={formData.widget_position}
                        onChange={(e) => setFormData(prev => ({ ...prev, widget_position: e.target.value }))}
                        className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20"
                      >
                        <option value="bottom-right">Bottom Right</option>
                        <option value="bottom-left">Bottom Left</option>
                        <option value="top-right">Top Right</option>
                        <option value="top-left">Top Left</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-sm text-white/70 mb-2 block">Widget Theme</label>
                      <select
                        value={formData.widget_theme}
                        onChange={(e) => setFormData(prev => ({ ...prev, widget_theme: e.target.value }))}
                        className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20"
                      >
                        <option value="dark">Dark</option>
                        <option value="light">Light</option>
                        <option value="auto">Auto</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.cors_enabled}
                        onChange={(e) => setFormData(prev => ({ ...prev, cors_enabled: e.target.checked }))}
                        className="w-4 h-4 text-[#3a7bd5] bg-[#1a1a1a] border-white/10 rounded focus:ring-[#3a7bd5]/40"
                      />
                      <span className="text-white/70">Enable CORS Access</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.widget_enabled}
                        onChange={(e) => setFormData(prev => ({ ...prev, widget_enabled: e.target.checked }))}
                        className="w-4 h-4 text-[#3a7bd5] bg-[#1a1a1a] border-white/10 rounded focus:ring-[#3a7bd5]/40"
                      />
                      <span className="text-white/70">Enable Widget</span>
                    </label>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      type="submit"
                      disabled={saving}
                      className="bg-[#3a7bd5] hover:bg-[#4a8be5] disabled:bg-white/10 disabled:cursor-not-allowed text-white px-6 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                      {saving ? 'Creating...' : 'Create Integration'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="bg-white/10 hover:bg-white/20 text-white px-6 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Integrations List */}
            <div className="space-y-4">
              {integrations.length === 0 ? (
                <div className="text-center py-12">
                  <Globe className="w-16 h-16 text-white/20 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">No Website Integrations</h3>
                  <p className="text-white/60 mb-4">Add your first website integration to get started</p>
                  <PlanLimitGuard feature="add_domain" showUpgradePrompt={true}>
                  <button
                      onClick={() => {
                        console.log('[website-integrations] Empty state - Add Integration button clicked', {
                          orgId,
                          userId,
                          integrationsCount: integrations.length
                        })
                        setShowAddForm(true)
                      }}
                    className="bg-[#3a7bd5] hover:bg-[#4a8be5] text-white px-6 py-2 rounded-lg transition-colors"
                  >
                    Add Integration
                  </button>
                  </PlanLimitGuard>
                </div>
              ) : (
                integrations.map((integration) => (
                  <div key={integration.id} className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#3a7bd5] rounded-lg flex items-center justify-center">
                          <Globe className="size-5 text-white" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-white">{integration.name}</h3>
                          <p className="text-white/60 text-sm">{integration.integration_type.display_name}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => {
                            setSelectedIntegration(integration)
                            setShowScriptModal(true)
                          }}
                          className="text-white/60 hover:text-white transition-colors"
                          title="Get Integration Script"
                        >
                          <Settings className="size-4" />
                        </button>
                      </div>
                    </div>

                    {/* Website Configs */}
                    <div className="space-y-3">
                      {integration.website_configs.map((config) => (
                        <div key={config.id} className="bg-[#1a1a1a] rounded-lg p-4 border border-white/5">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <Globe className="size-4 text-white/60" />
                              <span className="text-white font-medium">{config.domain}</span>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-white/60">Position:</span>
                              <span className="text-white ml-1">{config.widget_position}</span>
                            </div>
                            <div>
                              <span className="text-white/60">Theme:</span>
                              <span className="text-white ml-1">{config.widget_theme}</span>
                            </div>
                            <div>
                              <span className="text-white/60">Created:</span>
                              <span className="text-white ml-1">
                                {config.created_at ? new Date(config.created_at).toLocaleDateString() : 'Unknown'}
                              </span>
                            </div>
                            <div>
                              <span className="text-white/60">Status:</span>
                              <span className={`ml-1 ${config.is_active ? 'text-green-400' : 'text-red-400'}`}>
                                {config.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )
      
      default:
        return (
          <div className="text-center py-20">
            <h2 className="text-2xl font-bold text-white mb-4">Coming Soon</h2>
            <p className="text-white/60">This integration type is not available yet</p>
            <button
              onClick={() => setSelectedIntegrationType(null)}
              className="mt-4 bg-[#3a7bd5] hover:bg-[#4a8be5] text-white px-6 py-2 rounded-lg transition-colors"
            >
              Back to Integrations
            </button>
          </div>
        )
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white/60">Loading integrations...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        {onBack && (
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-white/60 hover:text-white transition-colors"
          >
            <ArrowLeft className="size-4" />
            Back
          </button>
        )}
        {/* <div>
          <h1 className="text-2xl font-bold text-white mb-2">Integrations</h1>
          <p className="text-white/60">Connect your chatbot to various platforms</p>
        </div> */}
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {/* Conditional Rendering */}
      {selectedIntegrationType ? renderIntegrationModule() : renderIntegrationCards()}

      {/* Integration Script Modal */}
      {showScriptModal && selectedIntegration && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#2a2a2a] rounded-lg border border-white/10 max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <div>
                <h2 className="text-xl font-semibold text-white">Widget Integration Script</h2>
                <p className="text-white/60 text-sm mt-1">
                  Copy and paste this script into your website. The widget will load dynamically based on your organization settings.
                </p>
              </div>
              <button
                onClick={() => setShowScriptModal(false)}
                className="text-white/60 hover:text-white transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-white/70 mb-2 block">Organization Details</label>
                  <div className="bg-[#1a1a1a] rounded-lg p-4 border border-white/5">
                    <div className="grid grid-cols-1 gap-4 text-sm">
                      <div>
                        <span className="text-white/60">Organization ID:</span>
                        <span className="text-white ml-2 font-mono text-xs">{orgId}</span>
                      </div>
                      <div>
                        <span className="text-white/60">Widget Configuration:</span>
                        <span className="text-white ml-2">Widget position, theme, CORS settings, and domain restrictions</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm text-white/70">Integration Script</label>
                    <button
                      onClick={() => handleCopyScript(generateIntegrationScript(selectedIntegration), selectedIntegration.id)}
                      className="flex items-center gap-2 bg-[#3a7bd5] hover:bg-[#4a8be5] text-white px-3 py-1.5 rounded text-sm transition-colors"
                    >
                      {copiedStates[selectedIntegration.id] ? (
                        <>
                          <Check className="size-4" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="size-4" />
                          Copy Script
                        </>
                      )}
                    </button>
                  </div>
                  <div className="bg-[#1a1a1a] rounded-lg border border-white/5 overflow-hidden">
                    <pre className="text-xs text-white/80 p-4 overflow-x-auto">
                      <code>{generateIntegrationScript(selectedIntegration)}</code>
                    </pre>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
