/**
 * Authentication System for VbuildU
 * Handles login, password validation, and user session management
 */

class AuthManager {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    init() {
        // Check if user is already logged in
        this.currentUser = localStorage.getItem('vbuildu_user');
        
        // Bind login form event
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }

        // Bind logout event
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => this.handleLogout(e));
        }

        // If user is logged in, redirect to dashboard
        if (this.currentUser && window.location.hash !== '#dashboard') {
            this.redirectToDashboard();
        }
    }

    /**
     * Validates password according to requirements:
     * - At least 8 characters
     * - At least 1 capital letter
     * - At least 1 special character
     */
    validatePassword(password) {
        const minLength = 8;
        const hasCapital = /[A-Z]/.test(password);
        const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
        
        const errors = [];
        
        if (password.length < minLength) {
            errors.push(`Password must be at least ${minLength} characters long`);
        }
        
        if (!hasCapital) {
            errors.push('Password must contain at least one capital letter');
        }
        
        if (!hasSpecial) {
            errors.push('Password must contain at least one special character (!@#$%^&*(),.?":{}|<>)');
        }
        
        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    /**
     * Validates username (basic validation)
     */
    validateUsername(username) {
        const errors = [];
        
        if (!username || username.trim().length < 3) {
            errors.push('Username must be at least 3 characters long');
        }
        
        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    /**
     * Handles login form submission
     */
    async handleLogin(event) {
        event.preventDefault();
        
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        const errorDiv = document.getElementById('error-message');
        const loginBtn = document.getElementById('login-btn');
        
        // Clear previous errors
        this.hideError();
        
        // Validate inputs
        const usernameValidation = this.validateUsername(username);
        const passwordValidation = this.validatePassword(password);
        
        if (!usernameValidation.isValid) {
            this.showError(usernameValidation.errors.join('. '));
            return;
        }
        
        if (!passwordValidation.isValid) {
            this.showError(passwordValidation.errors.join('. '));
            return;
        }
        
        // Show loading state
        loginBtn.textContent = 'Logging in...';
        loginBtn.disabled = true;
        
        try {
            // Simulate authentication (in a real app, this would be an API call)
            await this.simulateLogin(username, password);
            
            // Store user session
            localStorage.setItem('vbuildu_user', username);
            localStorage.setItem('vbuildu_login_time', new Date().toISOString());
            
            this.currentUser = username;
            
            // Show success and redirect
            this.showSuccess('Login successful! Redirecting...');
            
            setTimeout(() => {
                this.redirectToDashboard();
            }, 1000);
            
        } catch (error) {
            this.showError(error.message);
        } finally {
            // Reset button state
            loginBtn.textContent = 'Login';
            loginBtn.disabled = false;
        }
    }

    /**
     * Simulates login process (replace with actual authentication in production)
     */
    async simulateLogin(username, password) {
        return new Promise((resolve, reject) => {
            setTimeout(() => {
                // Simple authentication simulation
                // In production, this would validate against a backend service
                if (username.length >= 3 && this.validatePassword(password).isValid) {
                    resolve({ success: true, user: username });
                } else {
                    reject(new Error('Authentication failed. Please check your credentials.'));
                }
            }, 1000); // Simulate network delay
        });
    }

    /**
     * Handles logout
     */
    handleLogout(event) {
        event.preventDefault();
        
        // Clear user session
        localStorage.removeItem('vbuildu_user');
        localStorage.removeItem('vbuildu_login_time');
        
        this.currentUser = null;
        
        // Redirect to login page
        this.redirectToLogin();
    }

    /**
     * Shows error message
     */
    showError(message) {
        const errorDiv = document.getElementById('error-message');
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.classList.remove('hidden');
        }
    }

    /**
     * Shows success message
     */
    showSuccess(message) {
        const errorDiv = document.getElementById('error-message');
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.classList.remove('hidden');
            errorDiv.classList.remove('error-message');
            errorDiv.classList.add('success-message');
        }
    }

    /**
     * Hides error/success message
     */
    hideError() {
        const errorDiv = document.getElementById('error-message');
        if (errorDiv) {
            errorDiv.classList.add('hidden');
            errorDiv.classList.remove('success-message');
            errorDiv.classList.add('error-message');
        }
    }

    /**
     * Redirects to dashboard
     */
    redirectToDashboard() {
        if (window.router) {
            window.router.navigate('dashboard');
        } else {
            // Fallback if router not loaded yet
            setTimeout(() => this.redirectToDashboard(), 100);
        }
    }

    /**
     * Redirects to login page
     */
    redirectToLogin() {
        if (window.router) {
            window.router.navigate('login');
        } else {
            window.location.hash = '';
        }
    }

    /**
     * Checks if user is currently authenticated
     */
    isAuthenticated() {
        return !!this.currentUser;
    }

    /**
     * Gets current user information
     */
    getCurrentUser() {
        return {
            username: this.currentUser,
            loginTime: localStorage.getItem('vbuildu_login_time')
        };
    }

    /**
     * Checks if authentication is required for the current route
     */
    requiresAuth(route) {
        const publicRoutes = ['login', 'signup', 'forgot-password'];
        return !publicRoutes.includes(route);
    }

    /**
     * Middleware to protect routes that require authentication
     */
    checkAuthRequired(route) {
        if (this.requiresAuth(route) && !this.isAuthenticated()) {
            this.redirectToLogin();
            return false;
        }
        return true;
    }
}

// Initialize authentication manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.authManager = new AuthManager();
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AuthManager;
}
