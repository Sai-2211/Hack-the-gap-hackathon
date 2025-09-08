# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

VbuildU is a single-page web application for students to access free online programming courses with progress tracking. Built with vanilla HTML, CSS, and JavaScript as a client-side-only application with localStorage for data persistence.

## Common Development Commands

### Development Server
```bash
# Start development server
npm start
# OR
python3 -m http.server 8000

# Alternative development server
npm run dev
```

### Testing the Application
```bash
# Open browser to
http://localhost:8000

# Test login with:
# Username: any 3+ character string (e.g., "demo")
# Password: Password123! (meets validation requirements)
```

## Architecture Overview

### Module System
The application uses a modular JavaScript architecture with four core modules:

- **`app.js`** - Main application coordinator that manages global state, event handling, and inter-module communication
- **`auth.js`** - Authentication manager handling login validation, session management, and route protection
- **`router.js`** - Single-page application router managing navigation between login, dashboard, and subject pages
- **`progress.js`** - Progress tracking system managing completion states and data persistence

### Key Architectural Patterns

**Module Loading & Dependencies**: All modules register themselves on the `window` object and `app.js` waits for dependencies using a polling mechanism in `waitForModules()`.

**State Management**: Application state is managed through:
- `AuthManager` for user session state
- `ProgressManager` for learning progress data
- `VbuildUApp` for global application state
- localStorage for persistence across sessions

**Event-Driven Architecture**: Modules communicate through:
- Custom events (`vbuilduReady`)
- Global event delegation
- Direct method calls via window references

**Single-Page Navigation**: Hash-based routing system that:
- Maps routes to page types (`login`, `dashboard`, `subject`)
- Handles authentication guards
- Manages page visibility and transitions

### Data Flow Architecture

**Progress Tracking System**: 
```
User Action → ProgressManager → localStorage → UI Updates
```
Progress data structure:
```javascript
{
  python: { courses: {}, pdfs: {}, videos: {} },
  java: { courses: {}, pdfs: {}, videos: {} },
  c: { courses: {}, pdfs: {}, videos: {} }
}
```

**Authentication Flow**:
```
Login Form → AuthManager.validatePassword() → localStorage → Router.navigate()
```

**Resource Loading Pattern**: Subject pages dynamically load resources from hardcoded data in `ProgressManager.subjectResources`, creating DOM elements with event handlers for progress tracking.

## Key Implementation Details

### Password Validation Requirements
- Minimum 8 characters
- At least 1 capital letter
- At least 1 special character (!@#$%^&*(),.?":{}|<>)

### Subject Resource Structure
Each subject (python, java, c) has:
- **Courses**: External learning platform links
- **PDFs**: Downloadable resource references (placeholder URLs)
- **Videos**: YouTube video links with thumbnail extraction
- **Additional Resources**: Placeholder for future expansion

### Progress Calculation Logic
- Progress percentages calculated as (completed items / total items) * 100
- Overall progress is average across all subjects
- Real-time updates via event delegation and DOM manipulation

### CSS Architecture
Uses CSS custom properties (variables) for consistent theming:
- Blue and white color scheme (`--primary-blue`, `--white`, etc.)
- Responsive grid layouts
- Component-based styling approach

### Local Storage Schema
```javascript
// User session
localStorage.setItem('vbuildu_user', username);
localStorage.setItem('vbuildu_login_time', timestamp);

// Progress data
localStorage.setItem('vbuildu_progress', JSON.stringify(progressData));

// App preferences  
localStorage.setItem('vbuildu_app_state', JSON.stringify(appState));
localStorage.setItem('vbuildu_theme', themeName);
```

## Development Guidelines

### Adding New Subjects
1. Add route mapping in `Router.routes`
2. Add subject resources in `ProgressManager.subjectResources`
3. Initialize progress data structure in `ProgressManager.progressData`
4. Update progress calculation methods to include new subject

### Adding New Resource Types
1. Extend progress data schema in `ProgressManager`
2. Add loading method (similar to `loadResourceSection`)
3. Update progress calculation to include new type
4. Add corresponding CSS styles

### Modifying Authentication
- Authentication is currently simulated in `AuthManager.simulateLogin()`
- To integrate real authentication, replace this method with actual API calls
- Maintain same interface for session management methods

### Working with Progress System
- All progress data is in `ProgressManager.progressData`
- Use `saveProgress()` for persistence
- Call `updateAllProgressDisplays()` after data changes
- Progress is automatically saved every 30 seconds via `VbuildUApp`

### Event Handling Patterns
- Use event delegation on document for dynamic content
- Check for element existence before DOM manipulation
- Use `data-*` attributes for passing information to event handlers

### Adding New Pages
1. Add HTML structure in `index.html`
2. Create route mapping in `Router.routes`
3. Add page handling in `Router.showPage()`
4. Add CSS styles following existing component patterns
5. Update navigation and authentication requirements

## Debugging and Development Tips

### Global Debug Objects
- `window.vbuildUApp` - Main app instance
- `window.authManager` - Authentication manager
- `window.router` - Router instance  
- `window.progressManager` - Progress manager

### Debug Methods
```javascript
// Check application state
vbuildUApp.debug();

// Get application info
vbuildUApp.getAppInfo();

// Check authentication status
authManager.isAuthenticated();

// View progress data
progressManager.progressData;
```

### Common Development Issues
- **Modules not loading**: Check browser console for script loading errors
- **Progress not saving**: Check localStorage quota and browser permissions
- **Routing issues**: Check hash format and route mapping
- **Authentication loops**: Clear localStorage to reset session state

### Testing Different States
```javascript
// Clear all data
localStorage.clear();

// Simulate completed progress
progressManager.progressData.python.courses['python-course-1'] = true;
progressManager.saveProgress();
progressManager.updateAllProgressDisplays();

// Force login state
localStorage.setItem('vbuildu_user', 'testuser');
```

## File Organization

### Core Application Files
- `index.html` - Single-page application shell with all page templates
- `js/app.js` - Application coordinator and global event management
- `js/auth.js` - Authentication and session management
- `js/router.js` - Client-side routing and page navigation  
- `js/progress.js` - Progress tracking and resource management
- `css/styles.css` - Complete styling system with CSS variables

### Resource Management
- Subject resources are hardcoded in `progress.js`
- YouTube thumbnails auto-generated using `https://img.youtube.com/vi/{VIDEO_ID}/mqdefault.jpg`
- PDF and additional resources use placeholder URLs for demo purposes

This application prioritizes simplicity and maintainability while providing a solid foundation for educational resource management and progress tracking.
