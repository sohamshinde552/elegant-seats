export interface ApiRequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

function getCsrfToken(): string | null {
  // Try document.cookie first
  const match = document.cookie.match(new RegExp('(^| )tf_csrf_token=([^;]+)'));
  if (match) return decodeURIComponent(match[2]);
  // Fallback to localStorage / sessionStorage if stored during login
  return sessionStorage.getItem('tf_csrf_token') || localStorage.getItem('tf_csrf_token') || null;
}

export function setStoredCsrfToken(token: string): void {
  if (token) {
    sessionStorage.setItem('tf_csrf_token', token);
    localStorage.setItem('tf_csrf_token', token);
  }
}

export function clearStoredCsrfToken(): void {
  sessionStorage.removeItem('tf_csrf_token');
  localStorage.removeItem('tf_csrf_token');
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  let url = endpoint;
  if (options.params) {
    const searchParams = new URLSearchParams();
    for (const [key, val] of Object.entries(options.params)) {
      if (val !== undefined) {
        searchParams.append(key, String(val));
      }
    }
    const queryString = searchParams.toString();
    if (queryString) {
      url += (url.includes('?') ? '&' : '?') + queryString;
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  // Add CSRF token for state-changing requests
  const method = (options.method || 'GET').toUpperCase();
  if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) {
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include', // Ensure httpOnly cookies are passed
  });

  if (response.status === 401 && !url.includes('/auth/login') && !url.includes('/auth/refresh')) {
    // Attempt automatic token refresh
    try {
      const refreshRes = await fetch('/api/v1/auth/refresh', {
        method: 'POST',
        credentials: 'include',
      });
      if (refreshRes.ok) {
        const refreshData = await refreshRes.json().catch(() => ({}));
        if (refreshData.csrf_token) {
          setStoredCsrfToken(refreshData.csrf_token);
        }
        // Retry original request once
        const retryCsrf = getCsrfToken();
        if (retryCsrf) {
          headers['X-CSRF-Token'] = retryCsrf;
        }
        const retryResponse = await fetch(url, {
          ...options,
          headers,
          credentials: 'include',
        });
        if (!retryResponse.ok) {
          const errData = await retryResponse.json().catch(() => ({}));
          throw new Error(errData.detail || `Request failed with status ${retryResponse.status}`);
        }
        return retryResponse.json();
      }
    } catch {
      // Refresh failed; propagate 401
    }
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Request failed with status ${response.status}`);
  }

  // Handle empty 204 responses
  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}
