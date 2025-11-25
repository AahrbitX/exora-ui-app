"use client"

import * as React from "react"
import { widgetCustomizationApi, WidgetCustomization } from "../lib/api/widget-customization-api"
import { Save, RotateCcw, Loader2, Eye } from "lucide-react"
import { usePlanLimits } from "../lib/hooks/usePlanLimits"
import { userSessionService } from "../lib/services/userSession"

interface WidgetCustomizationProps {
  orgId: string
}

export default function WidgetCustomization({ orgId }: WidgetCustomizationProps) {
  const user = userSessionService.getCurrentUser()
  const { canCustomizeSettings, loading: planLimitsLoading } = usePlanLimits(user?.id)
  
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [success, setSuccess] = React.useState<string | null>(null)
  const [showPreview, setShowPreview] = React.useState(false)
  
  const [customization, setCustomization] = React.useState<Partial<WidgetCustomization>>({
    widget_position: "bottom-right",
    widget_theme: "dark",
    primary_color: "#3a7bd5",
    secondary_color: "#7c3aed",
    background_color: "#1a1a1a",
    text_color: "#ffffff",
    border_radius: 12,
    font_family: "Inter",
    font_size: 14,
    custom_css: "",
    enabled_tabs: [],
    tab_config: null,
    widget_size: "medium",
  })

  // Widget position options
  const widgetPositions = [
    { value: "bottom-right", label: "Bottom Right" },
    { value: "bottom-left", label: "Bottom Left" },
    { value: "top-right", label: "Top Right" },
    { value: "top-left", label: "Top Left" },
    { value: "center", label: "Center" },
  ]

  // Widget theme options
  const widgetThemes = [
    { value: "dark", label: "Dark" },
    { value: "light", label: "Light" },
    { value: "auto", label: "Auto (System)" },
    { value: "custom", label: "Custom" },
  ]

  // Widget size options
  const widgetSizes = [
    { value: "small", label: "Small" },
    { value: "medium", label: "Medium" },
    { value: "large", label: "Large" },
    { value: "custom", label: "Custom" },
  ]

  // Available tabs
  const availableTabs = [
    { value: "chat", label: "Chat" },
    { value: "history", label: "History" },
    { value: "settings", label: "Settings" },
  ]


  React.useEffect(() => {
    const fetchData = async () => {
      if (!orgId) return
      
      // Don't make API calls if plan doesn't allow widget customization
      if (!planLimitsLoading && !canCustomizeSettings) {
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
        
        const response = await widgetCustomizationApi.getWidgetCustomization(orgId)
        
        if (response.success && response.data) {
          setCustomization({
            widget_position: response.data.widget_position || "bottom-right",
            widget_theme: response.data.widget_theme || "dark",
            primary_color: response.data.primary_color || "#3a7bd5",
            secondary_color: response.data.secondary_color || "#7c3aed",
            background_color: response.data.background_color || "#1a1a1a",
            text_color: response.data.text_color || "#ffffff",
            border_radius: response.data.border_radius || 12,
            font_family: response.data.font_family || "Inter",
            font_size: response.data.font_size || 14,
            custom_css: response.data.custom_css || "",
            enabled_tabs: response.data.enabled_tabs || [],
            tab_config: response.data.tab_config || null,
            widget_size: response.data.widget_size || "medium",
          })
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load widget customization")
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [orgId, canCustomizeSettings, planLimitsLoading])

  const handleSave = async () => {
    if (!orgId) return
    
    // Don't allow save if plan doesn't allow widget customization
    if (!canCustomizeSettings) {
      setError("Widget customization is not available in your current plan. Please upgrade to access this feature.")
      return
    }
    
    try {
      setSaving(true)
      setError(null)
      setSuccess(null)
      
      const response = await widgetCustomizationApi.updateWidgetCustomization(orgId, customization)
      
      if (response.success) {
        setSuccess("Widget customization saved successfully!")
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError(response.error || "Failed to save customization")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save customization")
    } finally {
      setSaving(false)
    }
  }

  const handleReset = async () => {
    if (!orgId) return
    
    // Don't allow reset if plan doesn't allow widget customization
    if (!canCustomizeSettings) {
      setError("Widget customization is not available in your current plan. Please upgrade to access this feature.")
      return
    }
    
    if (!confirm("Are you sure you want to reset all widget customizations to defaults? This cannot be undone.")) {
      return
    }
    
    try {
      setSaving(true)
      setError(null)
      setSuccess(null)
      
      const response = await widgetCustomizationApi.resetWidgetCustomization(orgId)
      
      if (response.success) {
        setSuccess("Widget customization reset to defaults!")
        // Reset to defaults
        setCustomization({
          widget_position: "bottom-right",
          widget_theme: "dark",
          primary_color: "#3a7bd5",
          secondary_color: "#7c3aed",
          background_color: "#1a1a1a",
          text_color: "#ffffff",
          border_radius: 12,
          font_family: "Inter",
          font_size: 14,
          custom_css: "",
          enabled_tabs: [],
          tab_config: null,
          widget_size: "medium",
        })
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError(response.error || "Failed to reset customization")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset customization")
    } finally {
      setSaving(false)
    }
  }

  const handleTabToggle = (tabValue: string) => {
    setCustomization(prev => {
      const currentTabs = prev.enabled_tabs || []
      const newTabs = currentTabs.includes(tabValue)
        ? currentTabs.filter(t => t !== tabValue)
        : [...currentTabs, tabValue]
      return { ...prev, enabled_tabs: newTabs }
    })
  }

  // Generate preview CSS
  const previewStyles = React.useMemo(() => {
    return {
      '--widget-primary': customization.primary_color || '#3a7bd5',
      '--widget-secondary': customization.secondary_color || '#7c3aed',
      '--widget-bg': customization.background_color || '#1a1a1a',
      '--widget-text': customization.text_color || '#ffffff',
      '--widget-radius': `${customization.border_radius || 12}px`,
      '--widget-font': customization.font_family || 'Inter',
      '--widget-font-size': `${customization.font_size || 14}px`,
    } as React.CSSProperties
  }, [customization])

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
          <h2 className="text-xl font-bold text-white">Widget Customization</h2>
          <p className="text-white/60 text-sm mt-1">
            Customize the appearance, position, and behavior of your chat widget
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowPreview(!showPreview)}
            className="px-4 py-2 rounded-lg border border-white/20 text-white/80 hover:text-white hover:border-white/40 transition-colors flex items-center gap-2"
          >
            <Eye className="w-4 h-4" />
            {showPreview ? 'Hide' : 'Show'} Preview
          </button>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Settings */}
        <div className="lg:col-span-2 space-y-6">
          {/* Widget Position */}
          <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
            <h3 className="text-lg font-semibold text-white mb-4">Widget Position</h3>
            <div className="grid grid-cols-2 gap-3">
              {widgetPositions.map((position) => (
                <label key={position.value} className="flex items-center gap-3 cursor-pointer p-3 rounded-lg border border-white/10 hover:border-white/20 transition-colors">
                  <input
                    type="radio"
                    name="widget_position"
                    value={position.value}
                    checked={customization.widget_position === position.value}
                    onChange={(e) => setCustomization(prev => ({ ...prev, widget_position: e.target.value }))}
                    className="w-4 h-4 text-purple-500 bg-[#1a1a1a] border-white/20 focus:ring-purple-500"
                  />
                  <span className="text-white/80">{position.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Widget Size */}
          <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
            <h3 className="text-lg font-semibold text-white mb-4">Widget Size</h3>
            <select
              value={customization.widget_size || "medium"}
              onChange={(e) => setCustomization(prev => ({ ...prev, widget_size: e.target.value }))}
              className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20"
            >
              {widgetSizes.map((size) => (
                <option key={size.value} value={size.value}>
                  {size.label}
                </option>
              ))}
            </select>
          </div>

          {/* Theme */}
          <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
            <h3 className="text-lg font-semibold text-white mb-4">Theme</h3>
            <div className="grid grid-cols-2 gap-3">
              {widgetThemes.map((theme) => (
                <label key={theme.value} className="flex items-center gap-3 cursor-pointer p-3 rounded-lg border border-white/10 hover:border-white/20 transition-colors">
                  <input
                    type="radio"
                    name="widget_theme"
                    value={theme.value}
                    checked={customization.widget_theme === theme.value}
                    onChange={(e) => setCustomization(prev => ({ ...prev, widget_theme: e.target.value }))}
                    className="w-4 h-4 text-purple-500 bg-[#1a1a1a] border-white/20 focus:ring-purple-500"
                  />
                  <span className="text-white/80">{theme.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Color Palette */}
          <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
            <h3 className="text-lg font-semibold text-white mb-4">Color Palette</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-white/70 mb-2 block">Primary Color</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={customization.primary_color || "#3a7bd5"}
                    onChange={(e) => setCustomization(prev => ({ ...prev, primary_color: e.target.value }))}
                    className="w-16 h-10 rounded border border-white/10 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={customization.primary_color || "#3a7bd5"}
                    onChange={(e) => setCustomization(prev => ({ ...prev, primary_color: e.target.value }))}
                    className="flex-1 bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20 font-mono text-sm"
                    placeholder="#3a7bd5"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm text-white/70 mb-2 block">Secondary Color</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={customization.secondary_color || "#7c3aed"}
                    onChange={(e) => setCustomization(prev => ({ ...prev, secondary_color: e.target.value }))}
                    className="w-16 h-10 rounded border border-white/10 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={customization.secondary_color || "#7c3aed"}
                    onChange={(e) => setCustomization(prev => ({ ...prev, secondary_color: e.target.value }))}
                    className="flex-1 bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20 font-mono text-sm"
                    placeholder="#7c3aed"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm text-white/70 mb-2 block">Background Color</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={customization.background_color || "#1a1a1a"}
                    onChange={(e) => setCustomization(prev => ({ ...prev, background_color: e.target.value }))}
                    className="w-16 h-10 rounded border border-white/10 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={customization.background_color || "#1a1a1a"}
                    onChange={(e) => setCustomization(prev => ({ ...prev, background_color: e.target.value }))}
                    className="flex-1 bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20 font-mono text-sm"
                    placeholder="#1a1a1a"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm text-white/70 mb-2 block">Text Color</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={customization.text_color || "#ffffff"}
                    onChange={(e) => setCustomization(prev => ({ ...prev, text_color: e.target.value }))}
                    className="w-16 h-10 rounded border border-white/10 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={customization.text_color || "#ffffff"}
                    onChange={(e) => setCustomization(prev => ({ ...prev, text_color: e.target.value }))}
                    className="flex-1 bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20 font-mono text-sm"
                    placeholder="#ffffff"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Typography */}
          <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
            <h3 className="text-lg font-semibold text-white mb-4">Typography</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-white/70 mb-2 block">Font Family</label>
                <select
                  value={customization.font_family || "Inter"}
                  onChange={(e) => setCustomization(prev => ({ ...prev, font_family: e.target.value }))}
                  className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20"
                >
                  <option value="Inter">Inter</option>
                  <option value="Roboto">Roboto</option>
                  <option value="Open Sans">Open Sans</option>
                  <option value="Lato">Lato</option>
                  <option value="Montserrat">Montserrat</option>
                  <option value="Poppins">Poppins</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-white/70 mb-2 block">Font Size (px)</label>
                <input
                  type="number"
                  value={customization.font_size || 14}
                  onChange={(e) => setCustomization(prev => ({ ...prev, font_size: parseInt(e.target.value) || 14 }))}
                  min={10}
                  max={24}
                  className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20"
                />
              </div>
            </div>
          </div>

          {/* Border & Styling */}
          <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
            <h3 className="text-lg font-semibold text-white mb-4">Border & Styling</h3>
            <div>
              <label className="text-sm text-white/70 mb-2 block">
                Border Radius: {customization.border_radius || 12}px
              </label>
              <input
                type="range"
                value={customization.border_radius || 12}
                onChange={(e) => setCustomization(prev => ({ ...prev, border_radius: parseInt(e.target.value) || 12 }))}
                min={0}
                max={30}
                className="w-full"
              />
            </div>
          </div>

          {/* Tabs Configuration */}
          <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
            <h3 className="text-lg font-semibold text-white mb-4">Tabs Configuration</h3>
            <div className="space-y-3">
              {availableTabs.map((tab) => (
                <label key={tab.value} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={(customization.enabled_tabs || []).includes(tab.value)}
                    onChange={() => handleTabToggle(tab.value)}
                    className="w-4 h-4 text-purple-500 bg-[#1a1a1a] border-white/20 rounded focus:ring-purple-500"
                  />
                  <span className="text-white/80">{tab.label}</span>
                </label>
              ))}
            </div>
            <p className="text-white/40 text-xs mt-3">
              Select which tabs should be visible in the widget. At least one tab must be enabled.
            </p>
          </div>

          {/* Custom CSS */}
          <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10">
            <h3 className="text-lg font-semibold text-white mb-4">Custom CSS</h3>
            <div>
              <label className="text-sm text-white/70 mb-2 block">
                Additional CSS styles (optional)
              </label>
              <textarea
                value={customization.custom_css || ""}
                onChange={(e) => setCustomization(prev => ({ ...prev, custom_css: e.target.value }))}
                rows={8}
                className="w-full bg-[#1a1a1a] border border-white/10 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-white/20 font-mono text-sm"
                placeholder=".widget-container { ... }"
              />
              <p className="text-white/40 text-xs mt-1">
                Add custom CSS to further customize the widget appearance.
              </p>
            </div>
          </div>
        </div>

        {/* Preview Panel */}
        {showPreview && (
          <div className="lg:col-span-1">
            <div className="bg-[#2a2a2a] rounded-lg p-6 border border-white/10 sticky top-6">
              <h3 className="text-lg font-semibold text-white mb-4">Live Preview</h3>
              <div 
                className="relative border-2 border-dashed border-white/20 rounded-lg p-8 min-h-[400px]"
                style={previewStyles}
              >
                <div 
                  className="bg-[var(--widget-bg)] text-[var(--widget-text)] rounded-[var(--widget-radius)] p-4 shadow-lg"
                  style={{
                    fontFamily: customization.font_family || 'Inter',
                    fontSize: `${customization.font_size || 14}px`,
                    borderColor: customization.primary_color || '#3a7bd5',
                    borderWidth: '2px',
                    borderStyle: 'solid',
                  }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <div 
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: customization.primary_color || '#3a7bd5' }}
                    />
                    <span className="font-semibold">Chat Widget Preview</span>
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 bg-white/10 rounded" style={{ width: '80%' }} />
                    <div className="h-4 bg-white/10 rounded" style={{ width: '60%' }} />
                    <div className="h-4 bg-white/10 rounded" style={{ width: '90%' }} />
                  </div>
                  {(customization.enabled_tabs || []).length > 0 && (
                    <div className="flex gap-2 mt-4 pt-4 border-t border-white/10">
                      {(customization.enabled_tabs || []).map((tab) => (
                        <div
                          key={tab}
                          className="px-3 py-1 rounded text-xs"
                          style={{
                            backgroundColor: customization.primary_color || '#3a7bd5',
                            color: '#ffffff',
                          }}
                        >
                          {tab}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <p className="text-white/40 text-xs mt-4 text-center">
                  Position: {customization.widget_position || 'bottom-right'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

