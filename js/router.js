/**
 * Single Page Application Router for VbuildU
 * Handles navigation between login, dashboard, and subject pages
 */

class Router {
    constructor() {
        this.routes = {
            '': 'signin',
            'signin': 'signin',
            'signup': 'signup',
            'forgot-password': 'forgot-password',
            'dashboard': 'dashboard',
            'python': 'subject',
            'java': 'subject',
            'c': 'subject'
        };
        
        this.currentRoute = '';
        this.init();
    }

    init() {
        // Listen for hash changes
        window.addEventListener('hashchange', () => this.handleRouteChange());
        
        // Handle initial page load
        this.handleRouteChange();
        
        // Bind navigation events
        this.bindNavigationEvents();
    }

    /**
     * Bind click events for navigation
     */
    bindNavigationEvents() {
        // Subject cards navigation
        document.addEventListener('click', (event) => {
            if (event.target.classList.contains('subject-card') || event.target.closest('.subject-card')) {
                const subjectCard = event.target.classList.contains('subject-card') 
                    ? event.target 
                    : event.target.closest('.subject-card');
                const subject = subjectCard.dataset.subject;
                if (subject) {
                    this.navigate(subject);
                }
            }
        });

        // Back to dashboard button
        document.addEventListener('click', (event) => {
            if (event.target.id === 'back-to-dashboard') {
                event.preventDefault();
                this.navigate('dashboard');
            }
        });

        // Navigation links
        document.addEventListener('click', (event) => {
            if (event.target.classList.contains('nav-link') && event.target.getAttribute('href') === '#dashboard') {
                event.preventDefault();
                this.navigate('dashboard');
            }
        });
    }

    /**
     * Handle route changes
     */
    handleRouteChange() {
        const hash = window.location.hash.slice(1); // Remove #
        const route = this.routes[hash] || 'login';
        
        // Check authentication for protected routes
        if (window.authManager && !window.authManager.checkAuthRequired(hash)) {
            return; // Auth manager will handle redirect
        }

        this.currentRoute = hash;
        this.showPage(route, hash);
        this.updateNavigation(hash);
    }

    /**
     * Navigate to a specific route
     */
    navigate(route) {
        if (route === 'logout') {
            if (window.authManager) {
                window.authManager.handleLogout(new Event('click'));
            }
            return;
        }

        window.location.hash = route;
    }

    /**
     * Show the appropriate page based on route
     */
    showPage(pageType, route) {
        // Hide all pages
        const pages = document.querySelectorAll('.page');
        pages.forEach(page => {
            page.classList.remove('active');
        });

        // Show the appropriate page
        switch (pageType) {
            case 'signin':
            case 'signup':
            case 'forgot-password':
                this.showAuthPage(route);
                break;
            case 'dashboard':
                this.showDashboardPage();
                break;
            case 'subject':
                this.showSubjectPage(route);
                break;
            default:
                this.showAuthPage('signin');
        }
    }

    /**
     * Show authentication page (signin, signup, forgot-password)
     */
    showAuthPage(route) {
        // Hide navigation
        this.hideNavigation();
        
        // Let AuthManager handle the specific auth page display
        if (window.authManager) {
            window.authManager.showPage(route);
        }
        
        // Focus on first input field after a short delay
        setTimeout(() => {
            const activeForm = document.querySelector('.page.active form');
            if (activeForm) {
                const firstInput = activeForm.querySelector('input[type="text"], input[type="email"]');
                if (firstInput) {
                    firstInput.focus();
                }
            }
        }, 100);
    }

    /**
     * Show dashboard page
     */
    showDashboardPage() {
        const dashboardPage = document.getElementById('dashboard-page');
        if (dashboardPage) {
            dashboardPage.classList.add('active');
        }
        
        // Show navigation
        this.showNavigation();
        
        // Update progress displays and current course
        if (window.progressManager) {
            window.progressManager.updateDashboardProgress();
            window.progressManager.updateCurrentCourse();
        }
    }

    /**
     * Show subject page
     */
    showSubjectPage(subject) {
        const subjectPage = document.getElementById('subject-page');
        if (!subjectPage) return;

        subjectPage.classList.add('active');
        
        // Show navigation
        this.showNavigation();
        
        // Update page title
        const subjectTitle = document.getElementById('subject-title');
        if (subjectTitle) {
            subjectTitle.textContent = `${subject.charAt(0).toUpperCase() + subject.slice(1)} Programming`;
        }
        
        // Load subject resources
        if (window.progressManager) {
            window.progressManager.loadSubjectResources(subject);
        }
        
        // Scroll to top
        window.scrollTo(0, 0);
    }

    /**
     * Update navigation state
     */
    updateNavigation(route) {
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${route}`) {
                link.classList.add('active');
            }
        });
    }

    /**
     * Show navigation bar
     */
    showNavigation() {
        const navbar = document.getElementById('navbar');
        if (navbar) {
            navbar.classList.remove('hidden');
        }
    }

    /**
     * Hide navigation bar
     */
    hideNavigation() {
        const navbar = document.getElementById('navbar');
        if (navbar) {
            navbar.classList.add('hidden');
        }
    }

    /**
     * Get current route
     */
    getCurrentRoute() {
        return this.currentRoute;
    }

    /**
     * Check if current route is a subject page
     */
    isSubjectPage() {
        return ['python', 'java', 'c'].includes(this.currentRoute);
    }

    /**
     * Check if current route is dashboard
     */
    isDashboardPage() {
        return this.currentRoute === 'dashboard';
    }

    /**
     * Check if current route is login
     */
    isLoginPage() {
        return this.currentRoute === '' || this.currentRoute === 'login';
    }

    /**
     * Handle browser back/forward buttons
     */
    onPopState() {
        this.handleRouteChange();
    }

    /**
     * Programmatically set the route without triggering navigation
     */
    setRoute(route, replace = false) {
        if (replace) {
            history.replaceState(null, null, `#${route}`);
        } else {
            history.pushState(null, null, `#${route}`);
        }
        this.handleRouteChange();
    }

    /**
     * Get route parameters (for future extensibility)
     */
    getRouteParams() {
        const hash = window.location.hash.slice(1);
        const parts = hash.split('/');
        return {
            route: parts[0] || '',
            params: parts.slice(1)
        };
    }

    /**
     * Add route change listener
     */
    onRouteChange(callback) {
        window.addEventListener('hashchange', callback);
    }

    /**
     * Remove route change listener
     */
    offRouteChange(callback) {
        window.removeEventListener('hashchange', callback);
    }

    /**
     * Preload page resources (for future optimization)
     */
    preloadPage(route) {
        // Implementation for preloading resources
        // This can be extended to preload course data, images, etc.
        console.log(`Preloading resources for ${route}`);
    }

    /**
     * Handle 404 - route not found
     */
    handle404() {
        console.warn('Route not found, redirecting to dashboard');
        this.navigate('dashboard');
    }

    /**
     * Check if user can access route (permission-based routing)
     */
    canAccessRoute(route) {
        // Basic implementation - can be extended for role-based access
        if (window.authManager) {
            return !window.authManager.requiresAuth(route) || window.authManager.isAuthenticated();
        }
        return true;
    }

    /**
     * Redirect to login if not authenticated
     */
    requireAuth() {
        if (window.authManager && !window.authManager.isAuthenticated()) {
            this.navigate('login');
            return false;
        }
        return true;
    }

    /**
     * Add transition effects between pages
     */
    addPageTransition(fromPage, toPage) {
        // Simple fade transition
        if (fromPage) {
            fromPage.style.opacity = '0';
            setTimeout(() => {
                fromPage.classList.remove('active');
                this.showPageWithTransition(toPage);
            }, 150);
        } else {
            this.showPageWithTransition(toPage);
        }
    }

    /**
     * Show page with transition effect
     */
    showPageWithTransition(page) {
        if (page) {
            page.classList.add('active');
            page.style.opacity = '0';
            setTimeout(() => {
                page.style.opacity = '1';
            }, 10);
        }
    }

    /**
     * Update page title based on route
     */
    updatePageTitle(route) {
        const titles = {
            '': 'VbuildU - Login',
            'login': 'VbuildU - Login',
            'dashboard': 'VbuildU - Dashboard',
            'python': 'VbuildU - Python Programming',
            'java': 'VbuildU - Java Programming',
            'c': 'VbuildU - C Programming'
        };

        const title = titles[route] || 'VbuildU - Learn Programming for Free';
        document.title = title;
    }
}

// Initialize router when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    try {
        window.router = new Router();
        console.log('🧭 Router initialized successfully');
        
        // Update page title on route changes
        window.addEventListener('hashchange', () => {
            const route = window.location.hash.slice(1);
            window.router.updatePageTitle(route);
        });
        
        // Set initial page title
        const initialRoute = window.location.hash.slice(1);
        window.router.updatePageTitle(initialRoute);
    } catch (error) {
        console.error('❌ Failed to initialize Router:', error);
        window.router = null;
    }
});

// Also initialize immediately if DOM is already loaded
if (document.readyState !== 'loading') {
    try {
        window.router = new Router();
        console.log('🧭 Router initialized immediately (DOM ready)');
        
        // Set initial page title
        const initialRoute = window.location.hash.slice(1);
        window.router.updatePageTitle(initialRoute);
    } catch (error) {
        console.error('❌ Failed to initialize Router immediately:', error);
        window.router = null;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Router;
}
