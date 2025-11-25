"use client"

import * as React from "react"
import { agentSettingsApi, AgentSettings, AvailableModel } from "../lib/api/agent-settings-api"
import { Save, RotateCcw, Loader2 } from "lucide-react"
import { usePlanLimits } from "../lib/hooks/usePlanLimits"
import { userSessionService } from "../lib/services/userSession"

interface AgentSettingsProps {
  orgId: string
}

export default function AgentSettings({ orgId }: AgentSettingsProps) {
  const user = userSessionService.getCurrentUser()
  const { canAgentSettings, loading: planLimitsLoading } = usePlanLimits(user?.id)
  
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [success, setSuccess] = React.useState<string | null>(null)
  const [availableModels, setAvailableModels] = React.useState<AvailableModel[]>([])
  const [defaultModel, setDefaultModel] = React.useState<string>("")
  
  const [settings, setSettings] = React.useState<Partial<AgentSettings>>({
    model_name: "",
    system_prompt: "",
    user_prompt_template: "",
    prompt_structure: "CQET",
    enabled_tools: [],
    tool_schemas: null,
    max_context_chunks: 5,
    max_chunk_length: 500,
    max_history_items: 5,
    temperature: 1.0,
  })

  // Available tools
  const availableTools = [
    { value: "respond_with_citations", label: "Respond with Citations" },
    { value: "graceful_failure", label: "Graceful Failure" },
  ]

  // Prompt structure options
  const promptStructures = [
    { value: "CQET", label: "CQET (Context, Query, Example, Template)" },
    { value: "CIEQ", label: "CIEQ (Context, Intent, Example, Query)" },
    { value: "QEC", label: "QEC (Query, Example, Context)" },
    { value: "custom", label: "Custom" },
  ]


  React.useEffect(() => {
    const fetchData = async () => {
      if (!orgId) return
      
      // Don't make API calls if plan doesn't allow agent settings
      if (!planLimitsLoading && !canAgentSettings) {
        setLoading(false)
        return
      }
      
      // Wait for plan limits to load
      if (planLimitsLoading) {
        return
      }
      
      try {
        setLoading(true)
        setError(null)
        
        // Fetch settings and available models in parallel
        const [settingsResponse, modelsResponse] = await Promise.all([
          agentSettingsApi.getAgentSettings(orgId),
          agentSettingsApi.getAvailableModels(),
        ])
        
        if (settingsResponse.success && settingsResponse.data) {
          setSettings({
            model_name: settingsResponse.data.model_name || "",
            system_prompt: settingsResponse.data.system_prompt || "",
            user_prompt_template: settingsResponse.data.user_prompt_template || "",
            prompt_structure: settingsResponse.data.prompt_structure || "CQET",
            enabled_tools: settingsResponse.data.enabled_tools || [],
            tool_schemas: settingsResponse.data.tool_schemas || null,
            max_context_chunks: settingsResponse.data.max_context_chunks || 5,
            max_chunk_length: settingsResponse.data.max_chunk_length || 500,
            max_history_items: settingsResponse.data.max_history_items || 5,
            temperature: settingsResponse.data.temperature || 1.0,
          })
        }
        
        if (modelsResponse.success) {
          setAvailableModels(modelsResponse.data)
          setDefaultModel(modelsResponse.default)
          // Set default model if not set
          if (!settings.model_name && modelsResponse.default) {
            setSettings(prev => ({ ...prev, model_name: modelsResponse.default }))
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load agent settings")
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [orgId, canAgentSettings, planLimitsLoading])

  const handleSave = async () => {
    if (!orgId) return
    
    // Don't allow save if plan doesn't allow agent settings
    if (!canAgentSettings) {
      setError("Agent settings are not available in your current plan. Please upgrade to access this feature.")
      return
    }
    
    try {
      setSaving(true)
      setError(null)
      setSuccess(null)
      
      const response = await agentSettingsApi.updateAgentSettings(orgId, settings)
      
      if (response.success) {
        setSuccess("Agent settings saved successfully!")
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError(response.error || "Failed to save settings")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings")
    } finally {
      setSaving(false)
    }
  }

  const handleReset = async () => {
    if (!orgId) return
    
    // Don't allow reset if plan doesn't allow agent settings
    if (!canAgentSettings) {
      setError("Agent settings are not available in your current plan. Please upgrade to access this feature.")
      return
    }
    
    if (!confirm("Are you sure you want to reset all agent settings to defaults? This cannot be undone.")) {
      return
    }
    
    try {
      setSaving(true)
      setError(null)
      setSuccess(null)
      
      const response = await agentSettingsApi.resetAgentSettings(orgId)
      
      if (response.success) {
        setSuccess("Agent settings reset to defaults!")
        // Reload settings
        const settingsResponse = await agentSettingsApi.getAgentSettings(orgId)
        if (settingsResponse.success && settingsResponse.data) {
          setSettings({
            model_name: settingsResponse.data.model_name || "",
            system_prompt: settingsResponse.data.system_prompt || "",
            user_prompt_template: settingsResponse.data.user_prompt_template || "",
            prompt_structure: settingsResponse.data.prompt_structure || "CQET",
            enabled_tools: settingsResponse.data.enabled_tools || [],
            tool_schemas: settingsResponse.data.tool_schemas || null,
            max_context_chunks: settingsResponse.data.max_context_chunks || 5,
            max_chunk_length: settingsResponse.data.max_chunk_length || 500,
            max_history_items: settingsResponse.data.max_history_items || 5,
            temperature: settingsResponse.data.temperature || 1.0,
          })
        } else {
          // Reset to defaults
          setSettings({
            model_name: defaultModel || "",
            system_prompt: "",
            user_prompt_template: "",
            prompt_structure: "CQET",
            enabled_tools: [],
            tool_schemas: null,
            max_context_chunks: 5,
            max_chunk_length: 500,
            max_history_items: 5,
            temperature: 1.0,
          })
        }
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError(response.error || "Failed to reset settings")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset settings")
    } finally {
      setSaving(false)
    }
  }

  const handleToolToggle = (toolValue: string) => {
    setSettings(prev => {
      const currentTools = prev.enabled_tools || []
      const newTools = currentTools.includes(toolValue)
        ? currentTools.filter(t => t !== toolValue)
        : [...currentTools, toolValue]
      return { ...prev, enabled_tools: newTools }
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-white/60" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Agent Settings</h2>
          <p className="text-white/60 text-sm mt-1">
            Customize your AI agent's model, prompts, and response tools
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleReset}
            disabled={saving}
            className="px-4 py-2 rounded-lg border border-white/20 text-white/80 hover:text-white hover:border-white/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to Defaults
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
          <p className="text-green-400 text-sm">{success}</p>
        </div>
      )}
      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      {/* Model Selection */}
      <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
        <h3 className="text-lg font-semibold text-white mb-4">Model Selection</h3>
        <div>
          <label className="text-sm text-white/70 mb-2 block">AI Model</label>
          <select
            value={settings.model_name || ""}
            onChange={(e) => setSettings(prev => ({ ...prev, model_name: e.target.value }))}
            className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20"
          >
            <option value="">Select a model</option>
            {availableModels.map((model) => (
              <option key={model.value} value={model.value}>
                {model.label} - {model.description}
              </option>
            ))}
          </select>
          {settings.model_name && (
            <p className="text-white/40 text-xs mt-1">
              {availableModels.find(m => m.value === settings.model_name)?.description}
            </p>
          )}
        </div>
      </div>

      {/* System Prompt */}
      <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
        <h3 className="text-lg font-semibold text-white mb-4">System Prompt</h3>
        <div>
          <label className="text-sm text-white/70 mb-2 block">
            Custom system prompt (leave empty to use default)
          </label>
          <textarea
            value={settings.system_prompt || ""}
            onChange={(e) => setSettings(prev => ({ ...prev, system_prompt: e.target.value }))}
            rows={8}
            className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20 font-mono text-sm"
            placeholder="You are a helpful assistant..."
          />
          <p className="text-white/40 text-xs mt-1">
            This prompt defines the AI's behavior and personality. Use variables like {`{org_name}`} if needed.
          </p>
        </div>
      </div>

      {/* User Prompt Template */}
      <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
        <h3 className="text-lg font-semibold text-white mb-4">User Prompt Template</h3>
        <div>
          <label className="text-sm text-white/70 mb-2 block">
            Custom user prompt template (leave empty to use default)
          </label>
          <textarea
            value={settings.user_prompt_template || ""}
            onChange={(e) => setSettings(prev => ({ ...prev, user_prompt_template: e.target.value }))}
            rows={6}
            className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20 font-mono text-sm"
            placeholder="Use {context}, {history}, and {query} as placeholders"
          />
          <p className="text-white/40 text-xs mt-1">
            Available placeholders: {`{context}`} (retrieved context), {`{history}`} (conversation history), {`{query}`} (user query)
          </p>
        </div>
      </div>

      {/* Prompt Structure */}
      <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
        <h3 className="text-lg font-semibold text-white mb-4">Prompt Structure</h3>
        <div className="space-y-2">
          {promptStructures.map((structure) => (
            <label key={structure.value} className="flex items-center gap-3 cursor-pointer">
              <input
                type="radio"
                name="prompt_structure"
                value={structure.value}
                checked={settings.prompt_structure === structure.value}
                onChange={(e) => setSettings(prev => ({ ...prev, prompt_structure: e.target.value }))}
                className="w-4 h-4 text-purple-500 bg-[#1a1a1a] border-white/20 focus:ring-purple-500"
              />
              <span className="text-white/80">{structure.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Response Tools */}
      <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
        <h3 className="text-lg font-semibold text-white mb-4">Response Tools</h3>
        <div className="space-y-3">
          {availableTools.map((tool) => (
            <label key={tool.value} className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={(settings.enabled_tools || []).includes(tool.value)}
                onChange={() => handleToolToggle(tool.value)}
                className="w-4 h-4 text-purple-500 bg-[#1a1a1a] border-white/20 rounded focus:ring-purple-500"
              />
              <span className="text-white/80">{tool.label}</span>
            </label>
          ))}
        </div>
        <p className="text-white/40 text-xs mt-3">
          Select which tools the AI can use when responding. At least one tool must be enabled.
        </p>
      </div>

      {/* Advanced Settings */}
      <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
        <h3 className="text-lg font-semibold text-white mb-4">Advanced Settings</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-white/70 mb-2 block">Max Context Chunks</label>
            <input
              type="number"
              value={settings.max_context_chunks || 5}
              onChange={(e) => setSettings(prev => ({ ...prev, max_context_chunks: parseInt(e.target.value) || 5 }))}
              min={1}
              max={20}
              className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20"
            />
          </div>
          <div>
            <label className="text-sm text-white/70 mb-2 block">Max Chunk Length</label>
            <input
              type="number"
              value={settings.max_chunk_length || 500}
              onChange={(e) => setSettings(prev => ({ ...prev, max_chunk_length: parseInt(e.target.value) || 500 }))}
              min={100}
              max={2000}
              className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20"
            />
          </div>
          <div>
            <label className="text-sm text-white/70 mb-2 block">Max History Items</label>
            <input
              type="number"
              value={settings.max_history_items || 5}
              onChange={(e) => setSettings(prev => ({ ...prev, max_history_items: parseInt(e.target.value) || 5 }))}
              min={1}
              max={20}
              className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20"
            />
          </div>
          <div>
            <label className="text-sm text-white/70 mb-2 block">Temperature (0.0 - 2.0)</label>
            <input
              type="number"
              value={settings.temperature || 1.0}
              onChange={(e) => setSettings(prev => ({ ...prev, temperature: parseFloat(e.target.value) || 1.0 }))}
              min={0}
              max={2}
              step={0.1}
              className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20"
            />
            <p className="text-white/40 text-xs mt-1">
              Higher values make output more random (default: 1.0)
            </p>
          </div>
        </div>
      </div>

      {/* Tool Schemas (Advanced) */}
      <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
        <h3 className="text-lg font-semibold text-white mb-4">Custom Tool Schemas (Advanced)</h3>
        <div>
          <label className="text-sm text-white/70 mb-2 block">
            JSON tool schemas (leave empty to use defaults)
          </label>
          <textarea
            value={settings.tool_schemas ? JSON.stringify(settings.tool_schemas, null, 2) : ""}
            onChange={(e) => {
              try {
                const parsed = e.target.value ? JSON.parse(e.target.value) : null
                setSettings(prev => ({ ...prev, tool_schemas: parsed }))
              } catch {
                // Invalid JSON, don't update
              }
            }}
            rows={12}
            className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20 font-mono text-xs"
            placeholder='[{"type": "function", "function": {...}}]'
          />
          <p className="text-white/40 text-xs mt-1">
            Define custom tool schemas in JSON format. This overrides default tool schemas.
          </p>
        </div>
      </div>
    </div>
  )
}

