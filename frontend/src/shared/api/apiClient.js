import axios from 'axios';
import {
  clearRequestBuffer,
  getBufferedGet,
  runWithInFlightDedupe,
  setBufferedGet,
} from './requestBuffer.js';

const TOKEN_KEY = 'bff_token';

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token) {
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
  const method = (config.method || 'get').toUpperCase();
  if (method !== 'GET') {
    clearRequestBuffer();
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
  (response) => response.data,
  (error) => {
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
  const fullKey = apiClient.getUri({ url, params: config.params });
  const cached = getBufferedGet(fullKey);
  if (cached !== null) {
    return Promise.resolve(cached);
  }
  return runWithInFlightDedupe(fullKey, async () => {
    const data = await rawGet(url, config);
    setBufferedGet(fullKey, data);
    return data;
  });
};
