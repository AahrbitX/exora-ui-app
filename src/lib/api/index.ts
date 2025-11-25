// Export all API modules for easy importing
export { userApi, ApiError as UserApiError } from './user-api'
export { chatApi, ApiError as ChatApiError } from './chat-api'
export { uploadApi, ApiError as UploadApiError } from './upload-api'

// Re-export types for convenience
export type {
  UserRegistrationStep1,
  UserRegistrationStep2,
  UserRegistrationStep3,
  UserRegistrationStep4,
  UserLoginRequest,
  UserProfileUpdate,
  UserResponse
} from './user-api'

export type {
  ChatRequest,
  ChatResponse,
  ChatMessage,
  ChatHistoryResponse,
  ChatSession,
  UserChatSessionsResponse
} from './chat-api'

export type {
  UploadResponse,
  UploadProgressCallback
} from './upload-api'

