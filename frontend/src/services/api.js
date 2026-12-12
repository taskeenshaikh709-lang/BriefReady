import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('briefready_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data?.error) {
    return err.response.data.error;
  }
  if (err?.code === 'ERR_NETWORK' || err?.message?.includes('Network Error')) {
    return 'Cannot connect to the BriefReady backend server. Make sure the Flask API is running on port 5000.';
  }
  return err?.message || fallback;
}

export const briefReadyApi = {
  // Auth
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  getMe: () => api.get('/auth/me').then((r) => r.data.user),
  updateMe: (payload) => api.put('/auth/me', payload).then((r) => r.data.user),
  forgotPassword: (payload) => api.post('/auth/forgot-password', payload).then((r) => r.data),
  resetPassword: (payload) => api.post('/auth/reset-password', payload).then((r) => r.data),

  // Core
  health: () => api.get('/health').then((r) => r.data),
  getProjectTypes: () => api.get('/project-types').then((r) => r.data.project_types),
  getMlMetrics: () => api.get('/ml/metrics').then((r) => r.data.ml_evaluation),
  analyze: (payload) => api.post('/analyze', payload).then((r) => r.data.project),
  regenerateQuestions: (payload) => api.post('/analyze/questions', payload).then((r) => r.data.clarification_questions),
  getProjects: (params = {}) => api.get('/projects', { params }).then((r) => r.data.projects),
  getProject: (id) => api.get(`/projects/${id}`).then((r) => r.data.project),
  updateProject: (id, payload) => api.put(`/projects/${id}`, payload).then((r) => r.data.project),
  deleteProject: (id) => api.delete(`/projects/${id}`).then((r) => r.data),
  clearAllProjects: () => api.delete('/projects').then((r) => r.data),
  getDashboardStats: () => api.get('/dashboard/stats').then((r) => r.data),
  generateBrief: (id) => api.post(`/projects/${id}/generate-brief`).then((r) => r.data),

  // Conversational AI Workspace
  chat: (payload) => api.post('/chat', payload).then((r) => r.data),
  getConversations: () => api.get('/conversations').then((r) => r.data.conversations),
  getConversation: (id) => api.get(`/conversations/${id}`).then((r) => r.data.conversation),
  renameConversation: (id, title) => api.put(`/conversations/${id}`, { title }).then((r) => r.data.conversation),
  deleteConversation: (id) => api.delete(`/conversations/${id}`).then((r) => r.data),
  regenerateConversation: (id) => api.post(`/conversations/${id}/regenerate`).then((r) => r.data.conversation),

  exportBriefPdf: async (id, filename = 'BriefReady_Project_Brief.pdf') => {
    const response = await api.get(`/projects/${id}/export`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export default api;
