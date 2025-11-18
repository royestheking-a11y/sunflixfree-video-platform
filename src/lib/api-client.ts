// MongoDB Client Utility - Browser/Frontend Client
// Makes API calls to backend instead of direct DB access

import axios from 'axios';

// In production on Vercel, API routes are on the same domain, so use relative path
// In development, use the explicit API URL or default to localhost
const getApiUrl = () => {
  // If VITE_API_URL is explicitly set, use it
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  
  // In production (Vercel), use relative path since API is on same domain
  if (import.meta.env.PROD) {
    return '';
  }
  
  // Development fallback
  return 'http://localhost:3001';
};

const API_URL = getApiUrl();

// Create axios instance with default config
export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('sunflix-token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle responses
apiClient.interceptors.response.use(
  // Return the full axios response so callers can access response.data
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('sunflix-token');
      localStorage.removeItem('sunflix-user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default apiClient;
