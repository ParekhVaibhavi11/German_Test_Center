import axios from 'axios';
import { cachedRead, invalidateReads, queryClient } from './queryCache.js';
import {
  clearRequestBuffer,
  getWithRequestBuffer,
  isDynamicApiPath,
} from './requestBuffer.js';

const TOKEN_KEY = 'bff_token';
const isMutation = (method = 'get') => !['get', 'head'].includes(method.toLowerCase());

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token) {
  queryClient.clear();
  clearRequestBuffer();
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (isMutation(config.method)) {
    clearRequestBuffer();
  }
  if (isDynamicApiPath(config.url || '')) {
    // The browser's XHR adapter needs a header to revalidate preexisting entries.
    config.headers.set('Cache-Control', 'no-cache, no-store');
  }
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    if (isMutation(response.config.method)) { clearRequestBuffer(); invalidateReads(response.config.url); }
    return response.data;
  },
  (error) => {
    if (error.config && isMutation(error.config.method)) clearRequestBuffer();
    const data = error.response?.data || {};
    const normalized = new Error(data.error || error.message || 'Request failed');
    normalized.status = error.response?.status;
    normalized.data = data;
    return Promise.reject(normalized);
  }
);

const rawGet = apiClient.get.bind(apiClient);
apiClient.get = (url, config = {}) => {
  if (config.skipBuffer) {
    return rawGet(url, config);
  }
  const fullKey = apiClient.getUri({ ...config, url });
  return cachedRead(fullKey, () => getWithRequestBuffer(fullKey, () => rawGet(url, config), {
    storeResponse: !isDynamicApiPath(url),
  }));
};
