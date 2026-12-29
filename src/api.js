const TOKEN_KEY = 'datefinder_token';

// When running inside a native Android/iOS Capacitor shell, point API & WS calls to the live backend.
// On web (localhost or Azure), relative paths work automatically unless VITE_API_URL is set.
const DEFAULT_NATIVE_API = 'https://talkdate.azurewebsites.net';

function isNativeApp() {
  return (
    typeof window !== 'undefined' &&
    (window.Capacitor?.isNativePlatform?.() ||
      window.location.protocol === 'capacitor:' ||
      window.location.protocol === 'ionic:')
  );
}

export function getApiBase() {
  const configured = import.meta.env?.VITE_API_URL?.replace(/\/$/, '') || '';
  if (isNativeApp()) {
    return configured || DEFAULT_NATIVE_API;
  }
  return '';
}

export function resolveAssetUrl(url = '') {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return `${getApiBase()}${url}`;
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.headers || {})
  };
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const url = `${getApiBase()}${path}`;
  let res;
  try {
    res = await fetch(url, {
      ...options,
      headers
    });
  } catch (err) {
    throw new Error(`Failed to connect to server (${getApiBase() || window.location.origin}). Check internet connection.`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function uploadPhotos(files) {
  const formData = new FormData();
  for (const file of files) {
    formData.append('photos', file);
  }
  const res = await apiRequest('/api/uploads', {
    method: 'POST',
    body: formData
  });
  return (res.urls || []).map(resolveAssetUrl);
}

export function getWsUrl() {
  const base = getApiBase();
  if (base) {
    const parsed = new URL(base);
    const proto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${parsed.host}/ws`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
  return `${proto}://${window.location.host}/ws`;
}

export function countWords(text = '') {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}
