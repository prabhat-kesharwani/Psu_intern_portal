// api.ts

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

// Generic API Response Type
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// User Interface
export interface User {
  id: string;
  empId?: string;
  role: 'ADMIN' | 'EMPLOYEE' | 'INTERN' | 'MENTOR' | 'HOD';
  name: string;
  email?: string;
  department?: string;
  username: string;
  isFirstLogin: boolean;
}

// Auth Token Utilities
const getAuthToken = (): string | null => localStorage.getItem('authToken');
const setAuthToken = (token: string): void => localStorage.setItem('authToken', token);
const removeAuthToken = (): void => localStorage.removeItem('authToken');

// Core API call with automatic auth headers and content-type handling
async function apiCall<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  try {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = getAuthToken();

    // Process headers safely
    const incomingHeaders = options.headers;
    let parsedHeaders: Record<string, string> = {};

    if (incomingHeaders instanceof Headers) {
      incomingHeaders.forEach((value, key) => {
        parsedHeaders[key] = value;
      });
    } else if (typeof incomingHeaders === 'object' && incomingHeaders !== null) {
      parsedHeaders = { ...(incomingHeaders as Record<string, string>) };
    }

    const defaultHeaders: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

    const headers: Record<string, string> = {
      ...defaultHeaders,
      ...parsedHeaders,
    };

    // Handle Content-Type:
    if (options.body instanceof FormData) {
      // Let the browser set multipart/form-data boundary automatically
      delete headers['Content-Type'];
    } else if (!headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const fetchOptions: RequestInit = {
      ...options,
      headers,
    };

    const response = await fetch(url, fetchOptions);

    const responseBody = await response.json().catch(() => ({}));

    console.log(`API call to ${url}`, {
      status: response.status,
      body: responseBody,
    });

    if (!response.ok) {
      if (response.status === 401) {
        removeAuthToken();
        window.location.href = '/iocl-intern-portal/login'; // Adjust to your app's login path
      }
      const errorMessage = responseBody.error || `HTTP error! status: ${response.status}`;
      throw new Error(errorMessage);
    }

    return responseBody;
  } catch (error: any) {
    console.error('API Error:', error.message);
    throw new Error(error.message || 'API request failed');
  }
}

// Authentication APIs
export const authAPI = {
  login: async (credentials: { username: string; password: string }): Promise<ApiResponse<{ token: string; user: User }>> =>
    apiCall('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  logout: async (): Promise<ApiResponse<void>> =>
    apiCall('/auth/logout', {
      method: 'POST',
    }),

  verifyToken: async (): Promise<ApiResponse<User>> =>
    apiCall('/auth/verify-token', {
      method: 'POST',
    }),

  resetPassword: async (data: { currentPassword: string; newPassword: string }): Promise<ApiResponse<void>> =>
    apiCall('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// Password Reset APIs
export const passwordResetAPI = {
  // Request password reset (send reset email)
  forgotPassword: async (email: string): Promise<ApiResponse<{ message: string }>> =>
    apiCall('/password-reset/forgot', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  // Reset password using token
  resetPasswordWithToken: async (data: { token: string; newPassword: string }): Promise<ApiResponse<{ message: string }>> =>
    apiCall('/password-reset/reset', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Verify reset token validity
  verifyResetToken: async (token: string): Promise<ApiResponse<{ token: string; expiresAt: string }>> =>
    apiCall(`/password-reset/verify/${token}`, {
      method: 'GET',
    }),
};

// Intern Management APIs
export const internAPI = {
  // Modified: accepts FormData directly (multipart/form-data)
  createApplication: async (formData: FormData): Promise<ApiResponse<{ internId: string }>> =>
    apiCall('/applications', {
      method: 'POST',
      body: formData,
      // Do NOT set Content-Type header here — it's handled automatically
    }),

  uploadDocument: async (
    applicationId: string,
    documentType: string,
    file: File
  ): Promise<ApiResponse<{ url: string }>> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', documentType);
    formData.append('applicationId', applicationId);

    return apiCall('/upload', {
      method: 'POST',
      body: formData,
    });
  },

  // Get all applications
  getApplications: async (params?: { status?: string; department?: string }): Promise<ApiResponse<any[]>> => {
    const queryParams = new URLSearchParams();
    if (params?.status) queryParams.append('status', params.status);
    if (params?.department) queryParams.append('department', params.department);
    
    const endpoint = queryParams.toString() ? `/applications?${queryParams}` : '/applications';
    return apiCall(endpoint, { method: 'GET' });
  },

  // Get pending applications for review
  getPendingApplications: async (): Promise<ApiResponse<any[]>> =>
    apiCall('/applications/status/pending', { method: 'GET' }),

  // Update application status
  updateApplicationStatus: async (applicationId: string, data: { status: string; reviewNotes?: string }): Promise<ApiResponse<any>> =>
    apiCall(`/applications/${applicationId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // Get all interns
  getInterns: async (params?: { department?: string; status?: string; page?: number; limit?: number }): Promise<ApiResponse<any[]>> => {
    const queryParams = new URLSearchParams();
    if (params?.department) queryParams.append('department', params.department);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    
    const endpoint = queryParams.toString() ? `/interns?${queryParams}` : '/interns';
    return apiCall(endpoint, { method: 'GET' });
  },

  // Get single intern by ID
  getIntern: async (internId: string): Promise<ApiResponse<any>> =>
    apiCall(`/interns/${internId}`, { method: 'GET' }),
};

// Mentor Management APIs
export const mentorAPI = {
  // Get all mentors
  getMentors: async (params?: { department?: string; availability?: string }): Promise<ApiResponse<any[]>> => {
    const queryParams = new URLSearchParams();
    if (params?.department) queryParams.append('department', params.department);
    if (params?.availability) queryParams.append('availability', params.availability);
    
    const endpoint = queryParams.toString() ? `/mentors?${queryParams}` : '/mentors';
    return apiCall(endpoint, { method: 'GET' });
  },

  // Get available mentors by department
  getAvailableMentors: async (department: string): Promise<ApiResponse<any[]>> =>
    apiCall(`/mentors/available/${department}`, { method: 'GET' }),

  // Create new mentor
  createMentor: async (mentorData: any): Promise<ApiResponse<any>> =>
    apiCall('/mentors', {
      method: 'POST',
      body: JSON.stringify(mentorData),
    }),

  // Update mentor
  updateMentor: async (mentorId: string, mentorData: any): Promise<ApiResponse<any>> =>
    apiCall(`/mentors/${mentorId}`, {
      method: 'PUT',
      body: JSON.stringify(mentorData),
    }),

  // Delete mentor
  deleteMentor: async (mentorId: string): Promise<ApiResponse<void>> =>
    apiCall(`/mentors/${mentorId}`, { method: 'DELETE' }),

  // Get mentor's interns
  getMentorInterns: async (mentorId: string): Promise<ApiResponse<any[]>> =>
    apiCall(`/mentors/${mentorId}/interns`, { method: 'GET' }),
};

// Tasks APIs
export const tasksAPI = {
  getTasks: async (params?: { internId?: string; mentorId?: string; status?: string; page?: number; limit?: number }): Promise<ApiResponse<any>> => {
    const query = new URLSearchParams();
    if (params?.internId) query.append('internId', params.internId);
    if (params?.mentorId) query.append('mentorId', params.mentorId);
    if (params?.status) query.append('status', params.status);
    if (params?.page) query.append('page', String(params.page));
    if (params?.limit) query.append('limit', String(params.limit));
    const endpoint = query.toString() ? `/tasks?${query}` : '/tasks';
    return apiCall(endpoint, { method: 'GET' });
  },
  createTask: async (data: { internId: string; title: string; description: string; dueDate: string; priority?: 'LOW'|'MEDIUM'|'HIGH' }): Promise<ApiResponse<any>> =>
    apiCall('/tasks', { method: 'POST', body: JSON.stringify(data) }),
};

// Feedback APIs
export const feedbackAPI = {
  getFeedback: async (params?: { internId?: string; mentorId?: string; page?: number; limit?: number }): Promise<ApiResponse<any>> => {
    const query = new URLSearchParams();
    if (params?.internId) query.append('internId', params.internId);
    if (params?.mentorId) query.append('mentorId', params.mentorId);
    if (params?.page) query.append('page', String(params.page));
    if (params?.limit) query.append('limit', String(params.limit));
    const endpoint = query.toString() ? `/feedback?${query}` : '/feedback';
    return apiCall(endpoint, { method: 'GET' });
  },
  createFeedback: async (data: { internId: string; rating: number; communication: number; technical: number; teamwork: number; initiative: number; comments: string }): Promise<ApiResponse<any>> =>
    apiCall('/feedback', { method: 'POST', body: JSON.stringify(data) }),
};

// Projects APIs
export const projectsAPI = {
  submitProject: async (data: { internId: string; title: string; description?: string; file?: File | null }): Promise<ApiResponse<any>> => {
    if (data.file) {
      // Handle file upload with FormData
      const formData = new FormData();
      formData.append('projectTitle', data.title);
      formData.append('description', data.description || '');
      formData.append('file', data.file);
      
      return apiCall('/mentor-requests/projects/submit', { 
        method: 'POST', 
        body: formData 
      });
    } else {
      // Handle text-only submission
      return apiCall('/mentor-requests/projects/submit', { 
        method: 'POST', 
        body: JSON.stringify({ 
          projectTitle: data.title, 
          description: data.description 
        }) 
      });
    }
  },
  getProjects: async (params?: { internId?: string; mentorId?: string; status?: string; page?: number; limit?: number }): Promise<ApiResponse<any>> => {
    const query = new URLSearchParams();
    if (params?.internId) query.append('internId', params.internId);
    if (params?.mentorId) query.append('mentorId', params.mentorId);
    if (params?.status) query.append('status', params.status);
    if (params?.page) query.append('page', String(params.page));
    if (params?.limit) query.append('limit', String(params.limit));
    const endpoint = query.toString() ? `/projects?${query}` : '/projects';
    return apiCall(endpoint, { method: 'GET' });
  },
  updateProject: async (projectId: string, data: { status?: 'APPROVED'|'REJECTED'|'UNDER_REVIEW'|'SUBMITTED'; feedback?: string; grade?: string }): Promise<ApiResponse<any>> =>
    apiCall(`/projects/${projectId}`, { method: 'PUT', body: JSON.stringify(data) }),
};
