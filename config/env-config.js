// Dynamic Environment Configuration for EXORA Frontend
// This file provides runtime configuration based on environment variables

const config = {
  // Application Configuration
  app: {
    name: process.env.NEXT_PUBLIC_APP_NAME || 'EXORA',
    version: process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0',
    description: process.env.NEXT_PUBLIC_APP_DESCRIPTION || 'AI-Powered Document Processing Platform',
    url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  },

  // API Configuration
  api: {
    baseUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
    backendUrl: process.env.NEXT_PUBLIC_BACKEND_URL || 'http://backend:8000',
    baseApiUrl: process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api',
    authUrl: process.env.NEXT_PUBLIC_API_AUTH_URL || 'http://localhost:8000/api/auth',
    uploadUrl: process.env.NEXT_PUBLIC_API_UPLOAD_URL || 'http://localhost:8000/api/upload',
    chatUrl: process.env.NEXT_PUBLIC_API_CHAT_URL || 'http://localhost:8000/api/chat',
    documentsUrl: process.env.NEXT_PUBLIC_API_DOCUMENTS_URL || 'http://localhost:8000/api/documents',
    usersUrl: process.env.NEXT_PUBLIC_API_USERS_URL || 'http://localhost:8000/api/users',
  },

  // WebSocket Configuration
  websocket: {
    url: process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000/ws',
    chatUrl: process.env.NEXT_PUBLIC_WS_CHAT_URL || 'ws://localhost:8000/ws/chat',
    uploadUrl: process.env.NEXT_PUBLIC_WS_UPLOAD_URL || 'ws://localhost:8000/ws/upload',
  },

  // Authentication Configuration
  auth: {
    enabled: process.env.NEXT_PUBLIC_AUTH_ENABLED === 'true',
    provider: process.env.NEXT_PUBLIC_AUTH_PROVIDER || 'local',
    redirectUrl: process.env.NEXT_PUBLIC_AUTH_REDIRECT_URL || 'http://localhost:3000/auth/callback',
    googleClientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '',
    githubClientId: process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID || '',
    microsoftClientId: process.env.NEXT_PUBLIC_MICROSOFT_CLIENT_ID || '',
  },

  // File Upload Configuration
  upload: {
    maxFileSize: parseInt(process.env.NEXT_PUBLIC_MAX_FILE_SIZE) || 10485760, // 10MB
    allowedFileTypes: (process.env.NEXT_PUBLIC_ALLOWED_FILE_TYPES || 'pdf,txt,doc,docx,md').split(','),
    chunkSize: parseInt(process.env.NEXT_PUBLIC_UPLOAD_CHUNK_SIZE) || 1048576, // 1MB
    concurrentLimit: parseInt(process.env.NEXT_PUBLIC_UPLOAD_CONCURRENT_LIMIT) || 3,
  },

  // Chat Configuration
  chat: {
    enabled: process.env.NEXT_PUBLIC_CHAT_ENABLED === 'true',
    maxMessages: parseInt(process.env.NEXT_PUBLIC_CHAT_MAX_MESSAGES) || 100,
    typingIndicator: process.env.NEXT_PUBLIC_CHAT_TYPING_INDICATOR === 'true',
    autoScroll: process.env.NEXT_PUBLIC_CHAT_AUTO_SCROLL === 'true',
    markdownSupport: process.env.NEXT_PUBLIC_CHAT_MARKDOWN_SUPPORT === 'true',
  },

  // UI/UX Configuration
  ui: {
    theme: process.env.NEXT_PUBLIC_THEME || 'light',
    primaryColor: process.env.NEXT_PUBLIC_PRIMARY_COLOR || '#3b82f6',
    secondaryColor: process.env.NEXT_PUBLIC_SECONDARY_COLOR || '#64748b',
    accentColor: process.env.NEXT_PUBLIC_ACCENT_COLOR || '#f59e0b',
    darkMode: process.env.NEXT_PUBLIC_DARK_MODE === 'true',
    animationsEnabled: process.env.NEXT_PUBLIC_ANIMATIONS_ENABLED === 'true',
    soundsEnabled: process.env.NEXT_PUBLIC_SOUNDS_ENABLED === 'true',
  },

  // Features Configuration
  features: {
    chat: process.env.NEXT_PUBLIC_FEATURE_CHAT === 'true',
    upload: process.env.NEXT_PUBLIC_FEATURE_UPLOAD === 'true',
    documents: process.env.NEXT_PUBLIC_FEATURE_DOCUMENTS === 'true',
    search: process.env.NEXT_PUBLIC_FEATURE_SEARCH === 'true',
    analytics: process.env.NEXT_PUBLIC_FEATURE_ANALYTICS === 'true',
    export: process.env.NEXT_PUBLIC_FEATURE_EXPORT === 'true',
    sharing: process.env.NEXT_PUBLIC_FEATURE_SHARING === 'true',
    collaboration: process.env.NEXT_PUBLIC_FEATURE_COLLABORATION === 'true',
  },

  // Performance Configuration
  performance: {
    cacheEnabled: process.env.NEXT_PUBLIC_CACHE_ENABLED === 'true',
    cacheTTL: parseInt(process.env.NEXT_PUBLIC_CACHE_TTL) || 3600,
    lazyLoading: process.env.NEXT_PUBLIC_LAZY_LOADING === 'true',
    imageOptimization: process.env.NEXT_PUBLIC_IMAGE_OPTIMIZATION === 'true',
    preloadResources: process.env.NEXT_PUBLIC_PRELOAD_RESOURCES === 'true',
  },

  // Monitoring Configuration
  monitoring: {
    analyticsEnabled: process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === 'true',
    analyticsId: process.env.NEXT_PUBLIC_ANALYTICS_ID || '',
    errorReporting: process.env.NEXT_PUBLIC_ERROR_REPORTING === 'true',
    performanceMonitoring: process.env.NEXT_PUBLIC_PERFORMANCE_MONITORING === 'true',
    heatmapTracking: process.env.NEXT_PUBLIC_HEATMAP_TRACKING === 'true',
  },

  // Development Configuration
  development: {
    debug: process.env.NEXT_PUBLIC_DEBUG === 'true',
    devTools: process.env.NEXT_PUBLIC_DEV_TOOLS === 'true',
    hotReload: process.env.NEXT_PUBLIC_HOT_RELOAD === 'true',
    sourceMaps: process.env.NEXT_PUBLIC_SOURCE_MAPS === 'true',
  },

  // Production Configuration
  production: {
    cdnUrl: process.env.NEXT_PUBLIC_CDN_URL || '',
    staticUrl: process.env.NEXT_PUBLIC_STATIC_URL || 'http://localhost:3000/static',
    mediaUrl: process.env.NEXT_PUBLIC_MEDIA_URL || 'http://localhost:3000/media',
    siteName: process.env.NEXT_PUBLIC_SITE_NAME || 'EXORA',
    siteDescription: process.env.NEXT_PUBLIC_SITE_DESCRIPTION || 'AI-Powered Document Processing Platform',
    siteKeywords: process.env.NEXT_PUBLIC_SITE_KEYWORDS || 'AI,document,processing,chatbot,automation',
    siteAuthor: process.env.NEXT_PUBLIC_SITE_AUTHOR || 'EXORA Team',
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  },

  // Security Configuration
  security: {
    cspEnabled: process.env.NEXT_PUBLIC_CSP_ENABLED === 'true',
    corsEnabled: process.env.NEXT_PUBLIC_CORS_ENABLED === 'true',
    xssProtection: process.env.NEXT_PUBLIC_XSS_PROTECTION === 'true',
    contentTypeNoSniff: process.env.NEXT_PUBLIC_CONTENT_TYPE_NOSNIFF === 'true',
    frameOptions: process.env.NEXT_PUBLIC_FRAME_OPTIONS || 'DENY',
  },

  // Internationalization
  i18n: {
    defaultLocale: process.env.NEXT_PUBLIC_DEFAULT_LOCALE || 'en',
    supportedLocales: (process.env.NEXT_PUBLIC_SUPPORTED_LOCALES || 'en,es,fr,de,it,pt,ru,ja,ko,zh').split(','),
    rtlSupport: process.env.NEXT_PUBLIC_RTL_SUPPORT === 'true',
  },

  // Notifications Configuration
  notifications: {
    enabled: process.env.NEXT_PUBLIC_NOTIFICATIONS_ENABLED === 'true',
    pushNotifications: process.env.NEXT_PUBLIC_PUSH_NOTIFICATIONS === 'true',
    emailNotifications: process.env.NEXT_PUBLIC_EMAIL_NOTIFICATIONS === 'true',
    smsNotifications: process.env.NEXT_PUBLIC_SMS_NOTIFICATIONS === 'true',
  },

  // Integration Configuration
  integrations: {
    googleDrive: process.env.NEXT_PUBLIC_INTEGRATION_GOOGLE_DRIVE === 'true',
    dropbox: process.env.NEXT_PUBLIC_INTEGRATION_DROPBOX === 'true',
    oneDrive: process.env.NEXT_PUBLIC_INTEGRATION_ONEDRIVE === 'true',
    slack: process.env.NEXT_PUBLIC_INTEGRATION_SLACK === 'true',
    teams: process.env.NEXT_PUBLIC_INTEGRATION_TEAMS === 'true',
    discord: process.env.NEXT_PUBLIC_INTEGRATION_DISCORD === 'true',
  },

  // Customization Configuration
  customization: {
    customLogo: process.env.NEXT_PUBLIC_CUSTOM_LOGO || '',
    customFavicon: process.env.NEXT_PUBLIC_CUSTOM_FAVICON || '',
    customCSS: process.env.NEXT_PUBLIC_CUSTOM_CSS || '',
    customJS: process.env.NEXT_PUBLIC_CUSTOM_JS || '',
    brandColors: process.env.NEXT_PUBLIC_BRAND_COLORS || '',
  },

  // Experimental Features
  experimental: {
    voiceChat: process.env.NEXT_PUBLIC_EXPERIMENTAL_VOICE_CHAT === 'true',
    aiSuggestions: process.env.NEXT_PUBLIC_EXPERIMENTAL_AI_SUGGESTIONS === 'true',
    darkMode: process.env.NEXT_PUBLIC_EXPERIMENTAL_DARK_MODE === 'true',
    offlineMode: process.env.NEXT_PUBLIC_EXPERIMENTAL_OFFLINE_MODE === 'true',
  },

  // Build Configuration
  build: {
    buildId: process.env.NEXT_PUBLIC_BUILD_ID || '',
    buildTime: process.env.NEXT_PUBLIC_BUILD_TIME || '',
    gitCommit: process.env.NEXT_PUBLIC_GIT_COMMIT || '',
    gitBranch: process.env.NEXT_PUBLIC_GIT_BRANCH || '',
    versionHash: process.env.NEXT_PUBLIC_VERSION_HASH || '',
  },
};

// Helper functions
export const getConfig = (path) => {
  const keys = path.split('.');
  let value = config;
  
  for (const key of keys) {
    if (value && typeof value === 'object' && key in value) {
      value = value[key];
    } else {
      return undefined;
    }
  }
  
  return value;
};

export const isFeatureEnabled = (feature) => {
  return config.features[feature] === true;
};

export const isDevelopment = () => {
  return process.env.NODE_ENV === 'development';
};

export const isProduction = () => {
  return process.env.NODE_ENV === 'production';
};

export const getApiUrl = (endpoint = '') => {
  return `${config.api.baseUrl}${endpoint}`;
};

export const getWebSocketUrl = (endpoint = '') => {
  return `${config.websocket.url}${endpoint}`;
};

export default config;

