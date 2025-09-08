/**
 * API Client for VbuildU Backend
 * Handles all communication with the server API
 * Manages authentication tokens and user data
 */

class APIClient {
    constructor() {
        this.baseURL = window.location.origin; // Use same origin for API calls
        this.token = localStorage.getItem('vbuildu_token');
        this.init();
    }

    init() {
        // Set up axios-like request interceptors if needed
        console.log('🔌 API Client initialized');
    }

    /**
     * Make authenticated API request
     */
    async makeRequest(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        // Add authorization header if token exists
        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        const config = {
            method: options.method || 'GET',
            headers,
            ...options
        };

        // Add body for POST requests
        if (options.data) {
            config.body = JSON.stringify(options.data);
        }

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || `HTTP ${response.status}`);
            }

            return data;
        } catch (error) {
            console.error(`API Error (${endpoint}):`, error.message);
            throw error;
        }
    }

    /**
     * Set authentication token
     */
    setToken(token) {
        this.token = token;
        if (token) {
            localStorage.setItem('vbuildu_token', token);
        } else {
            localStorage.removeItem('vbuildu_token');
        }
    }

    /**
     * Get stored token
     */
    getToken() {
        return this.token || localStorage.getItem('vbuildu_token');
    }

    /**
     * Clear authentication data
     */
    clearAuth() {
        this.token = null;
        localStorage.removeItem('vbuildu_token');
        localStorage.removeItem('vbuildu_user');
    }

    // Authentication API calls

    /**
     * Sign up new user
     */
    async signUp(userData) {
        const response = await this.makeRequest('/api/auth/signup', {
            method: 'POST',
            data: userData
        });
        
        if (response.token) {
            this.setToken(response.token);
            localStorage.setItem('vbuildu_user', JSON.stringify(response.user));
        }
        
        return response;
    }

    /**
     * Sign in existing user
     */
    async signIn(credentials) {
        const response = await this.makeRequest('/api/auth/signin', {
            method: 'POST',
            data: credentials
        });
        
        if (response.token) {
            this.setToken(response.token);
            localStorage.setItem('vbuildu_user', JSON.stringify(response.user));
        }
        
        return response;
    }

    /**
     * Reset password
     */
    async resetPassword(resetData) {
        return await this.makeRequest('/api/auth/reset-password', {
            method: 'POST',
            data: resetData
        });
    }

    /**
     * Verify current token and get user info
     */
    async verifyToken() {
        if (!this.token) {
            throw new Error('No token available');
        }
        
        const response = await this.makeRequest('/api/auth/verify');
        return response.user;
    }

    // Progress API calls

    /**
     * Get user progress data
     */
    async getProgress() {
        const response = await this.makeRequest('/api/progress');
        return response.progress;
    }

    /**
     * Update progress for a resource
     */
    async updateProgress(progressData) {
        return await this.makeRequest('/api/progress', {
            method: 'POST',
            data: progressData
        });
    }

    /**
     * Bulk update progress (for multiple items)
     */
    async bulkUpdateProgress(progressArray) {
        const promises = progressArray.map(progress => this.updateProgress(progress));
        return await Promise.all(promises);
    }

    // Utility methods

    /**
     * Check if user is authenticated
     */
    isAuthenticated() {
        return !!this.getToken();
    }

    /**
     * Get current user from localStorage
     */
    getCurrentUser() {
        const userData = localStorage.getItem('vbuildu_user');
        return userData ? JSON.parse(userData) : null;
    }

    /**
     * Handle API errors gracefully
     */
    handleError(error, context = '') {
        console.error(`API Error${context ? ` (${context})` : ''}:`, error.message);
        
        // Handle authentication errors
        if (error.message.includes('token') || error.message.includes('401') || error.message.includes('403')) {
            this.clearAuth();
            if (window.authManager) {
                window.authManager.redirectToSignIn();
            }
            return { error: 'Please sign in again' };
        }
        
        // Handle network errors
        if (error.message.includes('fetch')) {
            return { error: 'Network error. Please check your connection.' };
        }
        
        return { error: error.message };
    }

    /**
     * Retry failed requests
     */
    async retryRequest(requestFn, maxRetries = 3, delay = 1000) {
        for (let i = 0; i < maxRetries; i++) {
            try {
                return await requestFn();
            } catch (error) {
                if (i === maxRetries - 1) throw error;
                await this.sleep(delay * Math.pow(2, i)); // Exponential backoff
            }
        }
    }

    /**
     * Utility sleep function
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Log API activity (for debugging)
     */
    logActivity(action, data = {}) {
        if (process.env.NODE_ENV === 'development') {
            console.log(`🔄 API Activity: ${action}`, data);
        }
    }
}

// Initialize API client when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    try {
        window.apiClient = new APIClient();
        console.log('📡 API Client initialized successfully');
    } catch (error) {
        console.error('❌ Failed to initialize API Client:', error);
        window.apiClient = null;
    }
});

// Also initialize immediately if DOM is already loaded
if (document.readyState !== 'loading') {
    try {
        window.apiClient = new APIClient();
        console.log('📡 API Client initialized immediately (DOM ready)');
    } catch (error) {
        console.error('❌ Failed to initialize API Client immediately:', error);
        window.apiClient = null;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = APIClient;
}
