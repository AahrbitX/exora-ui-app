import { config } from '../../lib/config'

const API_BASE_URL = config.apiUrl

export interface UploadResponse {
  message: string
  session_id?: string
  file_id?: string
  filename?: string
  size?: number
  uploaded_at?: string
}

export interface UploadProgressCallback {
  (status: string): void
}

export class ApiError extends Error {
  statusCode: number
  constructor(message: string, statusCode: number) {
    super(message)
    this.name = "ApiError"
    this.statusCode = statusCode
  }
}

async function handleResponse(response: Response) {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: 'Unknown error' }))
    throw new ApiError(errorData.message || `HTTP ${response.status}`, response.status)
  }
  return response.json()
}

export const uploadApi = {
  async uploadFile(file: File, setUploadStatus?: UploadProgressCallback): Promise<UploadResponse> {
    if (!file) {
      const errorMsg = "Please select a file to upload."
      setUploadStatus?.(errorMsg)
      throw new ApiError(errorMsg, 400)
    }

    const formData = new FormData()
    formData.append("file", file)

    try {
      setUploadStatus?.("Uploading...")
      
      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: "POST",
        body: formData,
        headers: {
          Accept: "application/json",
        },
        credentials: "include",
      })

      if (response.ok) {
        setUploadStatus?.("Uploaded")
        const result = await handleResponse(response)
        setUploadStatus?.(
          `File uploaded successfully! Server Response: ${
            result.message || "Success"
          }`
        )
        return result
      } else {
        setUploadStatus?.("Upload Failed")
        const errorResponse = await response.json().catch(() => ({ message: 'Unknown error' }))
        setUploadStatus?.(
          `Failed to upload file. Error: ${
            errorResponse.message || "Unknown error"
          }`
        )
        throw new ApiError(errorResponse.message || 'Upload failed', response.status)
      }
    } catch (error) {
      setUploadStatus?.("Error In Upload")
      console.error("Upload error:", error)
      setUploadStatus?.("An error occurred during upload. Please try again later.")
      
      if (error instanceof ApiError) {
        throw error
      }
      throw new ApiError("An error occurred during upload. Please try again later.", 500)
    }
  }
}
