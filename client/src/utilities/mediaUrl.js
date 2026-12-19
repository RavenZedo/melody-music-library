export function getApiBaseUrl() {
  return import.meta.env.VITE_API_URL || '/api'
}

export function resolveMediaUrl(url) {
  if (!url) return ''
  if (/^https?:\/\//i.test(url) || url.startsWith('data:') || url.startsWith('blob:')) {
    return url
  }

  const apiBase = getApiBaseUrl()
  if (/^https?:\/\//i.test(apiBase)) {
    try {
      const origin = new URL(apiBase).origin
      return `${origin}${url.startsWith('/') ? url : `/${url}`}`
    } catch {
      return url
    }
  }

  return url
}
