const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')
const TOKEN_KEY = 'w2w-auth-token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const saveToken = token => localStorage.setItem(TOKEN_KEY, token)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

export async function apiRequest(path, {method = 'GET', body} = {}) {
  const headers = {'Content-Type': 'application/json'}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      ...(body === undefined ? {} : {body: JSON.stringify(body)})
    })
  } catch {
    throw new Error('API request failed. Check that the backend is running, VITE_API_URL is correct, and the frontend origin is allowed by backend CORS.')
  }
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || `API request failed (${response.status})`)
  return result
}

export function uploadFiles(path, field, files, onProgress = () => {}) {
  return new Promise((resolve, reject) => {
    const form = new FormData()
    files.forEach(file => form.append(field, file))
    const request = new XMLHttpRequest()
    request.open('POST', `${API_URL}${path}`)
    const token = getToken()
    if (token) request.setRequestHeader('Authorization', `Bearer ${token}`)
    request.upload.onprogress = event => {
      if (event.lengthComputable) onProgress(Math.round(event.loaded / event.total * 100))
    }
    request.onerror = () => reject(new Error('Image upload failed. Check that the backend is running and try again.'))
    request.onload = () => {
      let result = {}
      try { result = JSON.parse(request.responseText || '{}') }
      catch { reject(new Error('The image service returned an unreadable response.')); return }
      if (request.status < 200 || request.status >= 300) {
        reject(new Error(result.error || `Image upload failed (${request.status})`))
        return
      }
      resolve(result)
    }
    request.send(form)
  })
}
