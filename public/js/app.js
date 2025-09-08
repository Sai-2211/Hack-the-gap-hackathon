/**
 * Main Application File for VbuildU
 * Coordinates all modules and handles application-wide functionality
 */

class VbuildUApp {
    constructor() {
        this.initialized = false;
        this.modules = {};
        this.init();
    }

    init() {
        // Wait for DOM to be fully loaded
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.initializeApp());
        } else {
            this.initializeApp();
        }
    }

    /**
     * Initialize the application after DOM is ready
     */
    async initializeApp() {
        try {
            console.log('🚀 Initializing VbuildU Application...');
            
            // Wait for all modules to be loaded
            await this.waitForModules();
            
            // Initialize application components
            this.setupGlobalEventListeners();
            this.setupErrorHandling();
            this.setupApplicationState();
            
            // Initialize theme and UI preferences
            this.initializeTheme();
            
            // Setup periodic tasks
            this.setupPeriodicTasks();
            
            this.initialized = true;
            console.log('✅ VbuildU Application initialized successfully');
            
            // Trigger app ready event
            this.triggerAppReady();
            
        } catch (error) {
            console.error('❌ Failed to initialize VbuildU Application:', error);
            this.handleInitializationError(error);
        }
    }

    /**
     * Wait for all required modules to be loaded
     */
    async waitForModules() {
        const maxRetries = 100; // 10 seconds max wait (increased for production)
        let retries = 0;
        
        console.log('🔍 Waiting for modules to load...');
        
        while (retries < maxRetries) {
            // Check which modules are available
            const apiClient = window.apiClient;
            const authManager = window.authManager;
            const router = window.router;
            const progressManager = window.progressManager;
            
            // Log current state every 20 retries (every 2 seconds)
            if (retries % 20 === 0) {
                console.log(`🔍 Module status (attempt ${retries + 1}/${maxRetries}):`, {
                    apiClient: !!apiClient,
                    authManager: !!authManager,
                    router: !!router,
                    progressManager: !!progressManager
                });
            }
            
            // Check if all required modules are loaded
            if (apiClient && authManager && router && progressManager) {
                this.modules = {
                    api: apiClient,
                    auth: authManager,
                    router: router,
                    progress: progressManager
                };
                console.log('✅ All modules loaded successfully!');
                
                // Initialize progress manager with dependencies
                if (progressManager.initializeWithDependencies) {
                    progressManager.initializeWithDependencies();
                }
                
                return;
            }
            
            await this.sleep(100);
            retries++;
        }
        
        // More detailed error message
        const moduleStatus = {
            apiClient: !!window.apiClient,
            authManager: !!window.authManager,
            router: !!window.router,
            progressManager: !!window.progressManager
        };
        
        console.error('❌ Module loading timeout. Status:', moduleStatus);
        throw new Error(`Required modules failed to load within timeout period. Missing: ${Object.entries(moduleStatus).filter(([key, loaded]) => !loaded).map(([key]) => key).join(', ')}`);
    }

    /**
     * Setup global event listeners
     */
    setupGlobalEventListeners() {
        // Handle global keyboard shortcuts
        document.addEventListener('keydown', (event) => this.handleGlobalKeydown(event));
        
        // Handle visibility change (tab switching)
        document.addEventListener('visibilitychange', () => this.handleVisibilityChange());
        
        // Handle before unload (page closing)
        window.addEventListener('beforeunload', (event) => this.handleBeforeUnload(event));
        
        // Handle online/offline status
        window.addEventListener('online', () => this.handleOnline());
        window.addEventListener('offline', () => this.handleOffline());
        
        // Handle window resize for responsive adjustments
        window.addEventListener('resize', () => this.handleResize());
        
        console.log('📝 Global event listeners configured');
    }

    /**
     * Setup global error handling
     */
    setupErrorHandling() {
        // Handle uncaught JavaScript errors
        window.addEventListener('error', (event) => {
            console.error('Global error:', event.error);
            this.showErrorNotification('An unexpected error occurred. Please refresh the page.');
        });
        
        // Handle unhandled promise rejections
        window.addEventListener('unhandledrejection', (event) => {
            console.error('Unhandled promise rejection:', event.reason);
            this.showErrorNotification('A network error occurred. Please check your connection.');
        });
        
        console.log('🛡️ Error handling configured');
    }

    /**
     * Setup application state management
     */
    setupApplicationState() {
        // Initialize application state
        this.state = {
            currentUser: this.modules.auth.getCurrentUser(),
            theme: 'blue-white',
            notifications: [],
            lastActivity: Date.now()
        };
        
        // Setup state persistence
        this.loadApplicationState();
        
        console.log('📊 Application state initialized');
    }

    /**
     * Initialize theme and UI preferences
     */
    initializeTheme() {
        // Load saved theme preference
        const savedTheme = localStorage.getItem('vbuildu_theme') || 'blue-white';
        this.setTheme(savedTheme);
        
        // Setup theme toggle if needed (future feature)
        // this.setupThemeToggle();
        
        console.log('🎨 Theme initialized:', savedTheme);
    }

    /**
     * Setup periodic background tasks
     */
    setupPeriodicTasks() {
        // Auto-save user progress every 30 seconds
        setInterval(() => {
            if (this.modules.progress && this.modules.auth.isAuthenticated()) {
                this.modules.progress.saveProgress();
            }
        }, 30000);
        
        // Update last activity timestamp
        setInterval(() => {
            this.state.lastActivity = Date.now();
        }, 60000);
        
        console.log('⏱️ Periodic tasks configured');
    }

    /**
     * Handle global keyboard shortcuts
     */
    handleGlobalKeydown(event) {
        // Escape key - close modals, go back, etc.
        if (event.key === 'Escape') {
            this.handleEscapeKey();
        }
        
        // Ctrl/Cmd + K - Quick search/navigation (future feature)
        if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
            event.preventDefault();
            // this.openQuickNavigation();
        }
        
        // Alt + D - Go to dashboard
        if (event.altKey && event.key === 'd') {
            event.preventDefault();
            if (this.modules.auth.isAuthenticated()) {
                this.modules.router.navigate('dashboard');
            }
        }
    }

    /**
     * Handle escape key press
     */
    handleEscapeKey() {
        // Close any open modals or overlays
        const modals = document.querySelectorAll('.modal, .overlay');
        modals.forEach(modal => {
            if (modal.classList.contains('active')) {
                modal.classList.remove('active');
            }
        });
        
        // If on subject page, go back to dashboard
        if (this.modules.router.isSubjectPage()) {
            this.modules.router.navigate('dashboard');
        }
    }

    /**
     * Handle visibility change (tab switching)
     */
    handleVisibilityChange() {
        if (document.hidden) {
            // Page is now hidden - pause any animations, videos, etc.
            this.pauseActiveContent();
        } else {
            // Page is now visible - resume content
            this.resumeActiveContent();
            
            // Update progress displays in case data changed in another tab
            if (this.modules.progress) {
                this.modules.progress.updateAllProgressDisplays();
            }
        }
    }

    /**
     * Handle before page unload
     */
    handleBeforeUnload(event) {
        // Save any pending changes
        this.saveApplicationState();
        
        // Don't show confirmation dialog for normal navigation
        // Only show if there are unsaved changes (future feature)
        // if (this.hasUnsavedChanges()) {
        //     event.preventDefault();
        //     event.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
        // }
    }

    /**
     * Handle online status
     */
    handleOnline() {
        this.showSuccessNotification('Connection restored');
        // Sync any offline changes (future feature)
        // this.syncOfflineChanges();
    }

    /**
     * Handle offline status
     */
    handleOffline() {
        this.showWarningNotification('You are currently offline. Some features may not work.');
    }

    /**
     * Handle window resize
     */
    handleResize() {
        // Debounce resize handling
        clearTimeout(this.resizeTimeout);
        this.resizeTimeout = setTimeout(() => {
            this.updateResponsiveLayout();
        }, 250);
    }

    /**
     * Update responsive layout adjustments
     */
    updateResponsiveLayout() {
        // Add any custom responsive logic here
        // For example, adjust grid layouts, update mobile navigation, etc.
    }

    /**
     * Pause active content (videos, animations)
     */
    pauseActiveContent() {
        // Pause any playing videos
        const videos = document.querySelectorAll('video');
        videos.forEach(video => {
            if (!video.paused) {
                video.pause();
                video.setAttribute('data-was-playing', 'true');
            }
        });
    }

    /**
     * Resume active content
     */
    resumeActiveContent() {
        // Resume previously playing videos
        const videos = document.querySelectorAll('video[data-was-playing="true"]');
        videos.forEach(video => {
            video.play();
            video.removeAttribute('data-was-playing');
        });
    }

    /**
     * Set application theme
     */
    setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('vbuildu_theme', theme);
        this.state.theme = theme;
    }

    /**
     * Show success notification
     */
    showSuccessNotification(message, duration = 3000) {
        this.showNotification(message, 'success', duration);
    }

    /**
     * Show error notification
     */
    showErrorNotification(message, duration = 5000) {
        this.showNotification(message, 'error', duration);
    }

    /**
     * Show warning notification
     */
    showWarningNotification(message, duration = 4000) {
        this.showNotification(message, 'warning', duration);
    }

    /**
     * Show notification (basic implementation)
     */
    showNotification(message, type = 'info', duration = 3000) {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        // Style the notification
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '12px 20px',
            backgroundColor: type === 'error' ? '#ef4444' : 
                           type === 'warning' ? '#f59e0b' : 
                           type === 'success' ? '#10b981' : '#3b82f6',
            color: 'white',
            borderRadius: '8px',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            zIndex: '9999',
            fontSize: '14px',
            maxWidth: '300px',
            animation: 'slideIn 0.3s ease'
        });
        
        // Add to page
        document.body.appendChild(notification);
        
        // Add to state
        this.state.notifications.push({
            message,
            type,
            timestamp: Date.now()
        });
        
        // Remove after duration
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, duration);
    }

    /**
     * Load application state from localStorage
     */
    loadApplicationState() {
        try {
            const savedState = localStorage.getItem('vbuildu_app_state');
            if (savedState) {
                const parsed = JSON.parse(savedState);
                this.state = { ...this.state, ...parsed };
            }
        } catch (error) {
            console.warn('Failed to load application state:', error);
        }
    }

    /**
     * Save application state to localStorage
     */
    saveApplicationState() {
        try {
            const stateToSave = {
                theme: this.state.theme,
                lastActivity: this.state.lastActivity
            };
            localStorage.setItem('vbuildu_app_state', JSON.stringify(stateToSave));
        } catch (error) {
            console.warn('Failed to save application state:', error);
        }
    }

    /**
     * Handle application initialization error
     */
    handleInitializationError(error) {
        console.error('❌ VbuildU Application Initialization Error:', error);
        
        // Try to provide a working fallback
        this.showErrorScreen(error);
        
        // Attempt to initialize basic functionality as fallback
        setTimeout(() => {
            this.attemptBasicFunctionality();
        }, 2000);
    }
    
    /**
     * Show error screen to user
     */
    showErrorScreen(error) {
        // Hide all pages first
        const pages = document.querySelectorAll('.page');
        pages.forEach(page => page.classList.remove('active'));
        
        // Create error display
        const errorDiv = document.createElement('div');
        errorDiv.id = 'app-error-screen';
        errorDiv.innerHTML = `
            <div style="
                display: flex;
                align-items: center;
                justify-content: center;
                min-height: 100vh;
                padding: 20px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            ">
                <div style="
                    background: white;
                    padding: 40px;
                    border-radius: 16px;
                    box-shadow: 0 20px 40px rgba(0,0,0,0.1);
                    text-align: center;
                    max-width: 500px;
                    width: 100%;
                ">
                    <h2 style="color: #ef4444; margin-bottom: 16px; font-size: 24px;">
                        ❌ Application Loading Error
                    </h2>
                    <p style="color: #666; margin-bottom: 24px; line-height: 1.6;">
                        VbuildU encountered an issue while loading. This might be due to a network problem or browser compatibility.
                    </p>
                    <div style="background: #f8f9fa; padding: 16px; border-radius: 8px; margin-bottom: 24px; text-align: left;">
                        <strong style="color: #ef4444;">Error Details:</strong><br>
                        <code style="color: #666; font-size: 14px;">${error.message}</code>
                    </div>
                    <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
                        <button onclick="location.reload()" style="
                            padding: 12px 24px;
                            background: #3b82f6;
                            color: white;
                            border: none;
                            border-radius: 8px;
                            cursor: pointer;
                            font-size: 16px;
                            font-weight: 500;
                        ">
                            🔄 Reload Page
                        </button>
                        <button onclick="localStorage.clear(); location.reload()" style="
                            padding: 12px 24px;
                            background: #6b7280;
                            color: white;
                            border: none;
                            border-radius: 8px;
                            cursor: pointer;
                            font-size: 16px;
                            font-weight: 500;
                        ">
                            🧽 Clear Cache & Reload
                        </button>
                    </div>
                    <p style="color: #999; font-size: 14px; margin-top: 24px;">
                        If this problem persists, please check your internet connection or try a different browser.
                    </p>
                </div>
            </div>
        `;
        
        // Replace the body content with error screen
        document.body.appendChild(errorDiv);
    }
    
    /**
     * Attempt to provide basic functionality as fallback
     */
    attemptBasicFunctionality() {
        console.log('🚑 Attempting fallback functionality...');
        
        // Try to show the sign-in page at least
        const signinPage = document.getElementById('signin-page');
        if (signinPage) {
            const pages = document.querySelectorAll('.page');
            pages.forEach(page => page.classList.remove('active'));
            signinPage.classList.add('active');
            console.log('⚠️ Fallback: Sign-in page displayed');
        }
    }

    /**
     * Trigger app ready event
     */
    triggerAppReady() {
        const event = new CustomEvent('vbuilduReady', {
            detail: { app: this }
        });
        window.dispatchEvent(event);
    }

    /**
     * Utility function for delays
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Get application info
     */
    getAppInfo() {
        return {
            name: 'VbuildU',
            version: '1.0.0',
            initialized: this.initialized,
            currentRoute: this.modules.router?.getCurrentRoute(),
            authenticated: this.modules.auth?.isAuthenticated(),
            theme: this.state.theme
        };
    }

    /**
     * Debug function to inspect application state
     */
    debug() {
        console.log('VbuildU App Debug Info:', {
            state: this.state,
            modules: Object.keys(this.modules),
            info: this.getAppInfo()
        });
    }
}

// Add CSS for notifications
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(notificationStyles);

// Initialize the application
const vbuildUApp = new VbuildUApp();

// Make app instance available globally for debugging
window.vbuildUApp = vbuildUApp;

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = VbuildUApp;
}

// Add welcome message when app is ready
window.addEventListener('vbuilduReady', () => {
    console.log('🎓 Welcome to VbuildU - Learn Programming for Free!');
});
