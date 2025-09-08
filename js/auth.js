/**
 * Enhanced Authentication System for VbuildU
 * Handles sign in, sign up, password reset, and user session management
 * Integrates with backend API for secure authentication
 */

class AuthManager {
    constructor() {
        this.currentUser = null;
        this.currentPage = 'signin';
        this.init();
    }

    init() {
        // Wait for API client to be ready
        this.waitForAPIClient().then(() => {
            this.setupAuthentication();
        });
    }

    async waitForAPIClient() {
        let retries = 0;
        while (!window.apiClient && retries < 50) {
            await this.sleep(100);
            retries++;
        }
        if (!window.apiClient) {
            console.error('API Client not available');
        }
    }

    setupAuthentication() {
        // Check if user is already authenticated
        this.checkExistingAuth();
        
        // Bind all authentication form events
        this.bindAuthEvents();
        
        // Set initial page state
        this.updateAuthPageState();
    }

    /**
     * Check for existing authentication
     */
    async checkExistingAuth() {
        const token = window.apiClient?.getToken();
        if (token) {
            try {
                const user = await window.apiClient.verifyToken();
                this.currentUser = user;
                localStorage.setItem('vbuildu_user', JSON.stringify(user));
                
                // Redirect to dashboard if currently on auth page
                if (window.location.hash === '' || window.location.hash === '#signin' || window.location.hash === '#signup') {
                    this.redirectToDashboard();
                }
            } catch (error) {
                // Token invalid, clear auth data
                window.apiClient.clearAuth();
                this.currentUser = null;
            }
        }
    }

    /**
     * Bind all authentication events
     */
    bindAuthEvents() {
        // Sign In form
        const signinForm = document.getElementById('signin-form');
        if (signinForm) {
            signinForm.addEventListener('submit', (e) => this.handleSignIn(e));
        }

        // Sign Up form
        const signupForm = document.getElementById('signup-form');
        if (signupForm) {
            signupForm.addEventListener('submit', (e) => this.handleSignUp(e));
        }

        // Forgot Password form
        const forgotPasswordForm = document.getElementById('forgot-password-form');
        if (forgotPasswordForm) {
            forgotPasswordForm.addEventListener('submit', (e) => this.handleForgotPassword(e));
        }

        // Page navigation links
        document.getElementById('show-signup')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.showPage('signup');
        });

        document.getElementById('show-signin')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.showPage('signin');
        });

        document.getElementById('show-forgot-password')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.showPage('forgot-password');
        });

        document.getElementById('back-to-signin')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.showPage('signin');
        });

        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => this.handleLogout(e));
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
            errors.push('Password must contain at least one special character');
        }
        
        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    /**
     * Handle Sign In form submission
     */
    async handleSignIn(event) {
        event.preventDefault();
        
        const form = event.target;
        const username = form.username.value.trim();
        const password = form.password.value;
        const messageDiv = document.getElementById('signin-message');
        const submitBtn = document.getElementById('signin-btn');
        
        // Clear previous messages
        this.hideMessage('signin-message');
        
        // Basic validation
        if (!username || !password) {
            this.showMessage('signin-message', 'Please fill in all fields', 'error');
            return;
        }
        
        // Show loading state
        submitBtn.textContent = 'Signing In...';
        submitBtn.disabled = true;
        
        try {
            const response = await window.apiClient.signIn({ username, password });
            this.currentUser = response.user;
            
            this.showMessage('signin-message', 'Sign in successful! Redirecting...', 'success');
            
            setTimeout(() => {
                this.redirectToDashboard();
            }, 1000);
            
        } catch (error) {
            this.showMessage('signin-message', error.message, 'error');
        } finally {
            submitBtn.textContent = 'Sign In';
            submitBtn.disabled = false;
        }
    }

    /**
     * Handle Sign Up form submission
     */
    async handleSignUp(event) {
        event.preventDefault();
        
        const form = event.target;
        const username = form.username.value.trim();
        const email = form.email.value.trim();
        const password = form.password.value;
        const confirmPassword = form.confirmPassword.value;
        const messageDiv = document.getElementById('signup-message');
        const submitBtn = document.getElementById('signup-btn');
        
        // Clear previous messages
        this.hideMessage('signup-message');
        
        // Validate inputs
        if (!username || !email || !password || !confirmPassword) {
            this.showMessage('signup-message', 'Please fill in all fields', 'error');
            return;
        }
        
        if (username.length < 3) {
            this.showMessage('signup-message', 'Username must be at least 3 characters', 'error');
            return;
        }
        
        const passwordValidation = this.validatePassword(password);
        if (!passwordValidation.isValid) {
            this.showMessage('signup-message', passwordValidation.errors.join('. '), 'error');
            return;
        }
        
        if (password !== confirmPassword) {
            this.showMessage('signup-message', 'Passwords do not match', 'error');
            return;
        }
        
        // Show loading state
        submitBtn.textContent = 'Creating Account...';
        submitBtn.disabled = true;
        
        try {
            const response = await window.apiClient.signUp({ username, email, password });
            this.currentUser = response.user;
            
            this.showMessage('signup-message', 'Account created successfully! Redirecting...', 'success');
            
            setTimeout(() => {
                this.redirectToDashboard();
            }, 1000);
            
        } catch (error) {
            this.showMessage('signup-message', error.message, 'error');
        } finally {
            submitBtn.textContent = 'Sign Up';
            submitBtn.disabled = false;
        }
    }

    /**
     * Handle Forgot Password form submission
     */
    async handleForgotPassword(event) {
        event.preventDefault();
        
        const form = event.target;
        const username = form.username.value.trim();
        const newPassword = form.newPassword.value;
        const confirmNewPassword = form.confirmNewPassword.value;
        const messageDiv = document.getElementById('reset-message');
        const submitBtn = document.getElementById('reset-btn');
        
        // Clear previous messages
        this.hideMessage('reset-message');
        
        // Validate inputs
        if (!username || !newPassword || !confirmNewPassword) {
            this.showMessage('reset-message', 'Please fill in all fields', 'error');
            return;
        }
        
        const passwordValidation = this.validatePassword(newPassword);
        if (!passwordValidation.isValid) {
            this.showMessage('reset-message', passwordValidation.errors.join('. '), 'error');
            return;
        }
        
        if (newPassword !== confirmNewPassword) {
            this.showMessage('reset-message', 'Passwords do not match', 'error');
            return;
        }
        
        // Show loading state
        submitBtn.textContent = 'Resetting Password...';
        submitBtn.disabled = true;
        
        try {
            await window.apiClient.resetPassword({ username, newPassword });
            
            this.showMessage('reset-message', 'Password reset successful! You can now sign in with your new password.', 'success');
            
            // Clear form and redirect to sign in after delay
            form.reset();
            setTimeout(() => {
                this.showPage('signin');
            }, 2000);
            
        } catch (error) {
            this.showMessage('reset-message', error.message, 'error');
        } finally {
            submitBtn.textContent = 'Reset Password';
            submitBtn.disabled = false;
        }
    }

    /**
     * Handle logout
     */
    handleLogout(event) {
        event.preventDefault();
        
        // Clear authentication data
        window.apiClient?.clearAuth();
        this.currentUser = null;
        
        // Show success message briefly
        if (window.vbuildUApp) {
            window.vbuildUApp.showSuccessNotification('Logged out successfully');
        }
        
        // Redirect to sign in page
        this.redirectToSignIn();
    }

    /**
     * Show authentication page
     */
    showPage(page) {
        this.currentPage = page;
        this.updateAuthPageState();
    }

    /**
     * Update authentication page state
     */
    updateAuthPageState() {
        // Hide all auth pages
        document.querySelectorAll('#signin-page, #signup-page, #forgot-password-page').forEach(page => {
            page.classList.remove('active');
        });
        
        // Show current auth page
        const currentPageElement = document.getElementById(`${this.currentPage}-page`);
        if (currentPageElement) {
            currentPageElement.classList.add('active');
        }
        
        // Clear all messages when switching pages
        this.clearAllMessages();
    }

    /**
     * Show message in specific element
     */
    showMessage(elementId, message, type = 'error') {
        const messageElement = document.getElementById(elementId);
        if (messageElement) {
            messageElement.textContent = message;
            messageElement.className = `message ${type}`;
            messageElement.classList.remove('hidden');
        }
    }

    /**
     * Hide message in specific element
     */
    hideMessage(elementId) {
        const messageElement = document.getElementById(elementId);
        if (messageElement) {
            messageElement.classList.add('hidden');
        }
    }

    /**
     * Clear all authentication messages
     */
    clearAllMessages() {
        ['signin-message', 'signup-message', 'reset-message'].forEach(id => {
            this.hideMessage(id);
        });
    }

    /**
     * Redirect to dashboard
     */
    redirectToDashboard() {
        if (window.router) {
            window.router.navigate('dashboard');
        } else {
            setTimeout(() => this.redirectToDashboard(), 100);
        }
    }

    /**
     * Redirect to sign in page
     */
    redirectToSignIn() {
        this.showPage('signin');
        if (window.router) {
            window.router.navigate('signin');
        } else {
            window.location.hash = 'signin';
        }
    }

    /**
     * Check if user is currently authenticated
     */
    isAuthenticated() {
        return !!this.currentUser && !!window.apiClient?.getToken();
    }

    /**
     * Get current user information
     */
    getCurrentUser() {
        if (this.currentUser) {
            return this.currentUser;
        }
        
        // Try to get from localStorage as fallback
        const userData = localStorage.getItem('vbuildu_user');
        return userData ? JSON.parse(userData) : null;
    }

    /**
     * Check if authentication is required for the current route
     */
    requiresAuth(route) {
        const publicRoutes = ['signin', 'signup', 'forgot-password', ''];
        return !publicRoutes.includes(route);
    }

    /**
     * Middleware to protect routes that require authentication
     */
    checkAuthRequired(route) {
        if (this.requiresAuth(route) && !this.isAuthenticated()) {
            this.redirectToSignIn();
            return false;
        }
        return true;
    }

    /**
     * Utility sleep function
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Get authentication status info
     */
    getAuthInfo() {
        return {
            authenticated: this.isAuthenticated(),
            currentUser: this.getCurrentUser(),
            currentPage: this.currentPage,
            hasToken: !!window.apiClient?.getToken()
        };
    }
}

// Initialize authentication manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    try {
        window.authManager = new AuthManager();
        console.log('🔐 Enhanced Authentication Manager initialized successfully');
    } catch (error) {
        console.error('❌ Failed to initialize Auth Manager:', error);
        window.authManager = null;
    }
});

// Also initialize immediately if DOM is already loaded
if (document.readyState !== 'loading') {
    try {
        window.authManager = new AuthManager();
        console.log('🔐 Auth Manager initialized immediately (DOM ready)');
    } catch (error) {
        console.error('❌ Failed to initialize Auth Manager immediately:', error);
        window.authManager = null;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AuthManager;
}
