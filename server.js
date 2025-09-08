/**
 * VbuildU Backend Server
 * Provides REST API for user authentication and progress tracking
 * Uses SQLite for data persistence
 */

const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'vbuildu_secret_key_2024';

// Set view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Session middleware
app.use(session({
    store: new SQLiteStore({ db: 'sessions.db' }),
    secret: JWT_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // Disable secure cookies to allow HTTP in development/testing
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    }
}));

// Database initialization - Production-ready path
const dbPath = process.env.NODE_ENV === 'production' 
    ? '/opt/render/project/src/vbuildu.db'  // Render.com persistent path
    : './vbuildu.db';  // Local development path

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
        console.error('Database path:', dbPath);
    } else {
        console.log('Connected to SQLite database at:', dbPath);
        initializeDatabase();
    }
});

// Initialize database tables
function initializeDatabase() {
    // Users table
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // User progress table
    db.run(`
        CREATE TABLE IF NOT EXISTS user_progress (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            subject TEXT NOT NULL,
            resource_type TEXT NOT NULL,
            resource_id TEXT NOT NULL,
            completed BOOLEAN DEFAULT FALSE,
            completed_at DATETIME,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id),
            UNIQUE(user_id, subject, resource_type, resource_id)
        )
    `);

    console.log('Database tables initialized.');
}

// Authentication middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
};

// Authentication middleware for protected routes
const requireAuth = (req, res, next) => {
    console.log('🛡️ Auth check - Session user:', req.session.user);
    console.log('🛡️ Auth check - Session ID:', req.session.id);
    if (req.session.user) {
        console.log('✅ User authenticated, proceeding');
        next();
    } else {
        console.log('❌ User not authenticated, redirecting to signin');
        res.redirect('/signin');
    }
};

// Subject resources data
const subjectResources = {
    python: {
        courses: [
            { id: 'python-course-1', title: 'Python Fundamentals', url: 'https://www.codecademy.com/learn/learn-python-3' },
            { id: 'python-course-2', title: 'Python for Beginners', url: 'https://www.python.org/about/gettingstarted/' },
            { id: 'python-course-3', title: 'Learn Python the Hard Way', url: 'https://learnpythonthehardway.org/' },
            { id: 'python-course-4', title: 'Python.org Tutorial', url: 'https://docs.python.org/3/tutorial/' }
        ],
        pdfs: [
            { id: 'python-pdf-1', title: 'Python Cheat Sheet', url: 'https://example.com/python-cheat-sheet.pdf', description: 'Quick reference for Python syntax' },
            { id: 'python-pdf-2', title: 'Python Best Practices', url: 'https://example.com/python-best-practices.pdf', description: 'Coding standards and conventions' },
            { id: 'python-pdf-3', title: 'Data Structures in Python', url: 'https://example.com/python-data-structures.pdf', description: 'Comprehensive guide to Python data structures' },
            { id: 'python-pdf-4', title: 'Python OOP Guide', url: 'https://example.com/python-oop-guide.pdf', description: 'Object-oriented programming concepts' }
        ],
        videos: [
            { id: 'python-video-1', title: 'Python Tutorial for Beginners', url: 'https://www.youtube.com/watch?v=_uQrJ0TkZlc', thumbnail: 'https://img.youtube.com/vi/_uQrJ0TkZlc/mqdefault.jpg' },
            { id: 'python-video-2', title: 'Python Full Course', url: 'https://www.youtube.com/watch?v=XKHEtdqhLK8', thumbnail: 'https://img.youtube.com/vi/XKHEtdqhLK8/mqdefault.jpg' },
            { id: 'python-video-3', title: 'Python Projects for Beginners', url: 'https://www.youtube.com/watch?v=8ext9G7xspg', thumbnail: 'https://img.youtube.com/vi/8ext9G7xspg/mqdefault.jpg' }
        ]
    },
    java: {
        courses: [
            { id: 'java-course-1', title: 'Java Programming Basics', url: 'https://www.codecademy.com/learn/learn-java' },
            { id: 'java-course-2', title: 'Oracle Java Tutorial', url: 'https://docs.oracle.com/javase/tutorial/' },
            { id: 'java-course-3', title: 'Java for Complete Beginners', url: 'https://courses.caveofprogramming.com/' },
            { id: 'java-course-4', title: 'Learn Java Online', url: 'https://learnjavaonline.org/' }
        ],
        pdfs: [
            { id: 'java-pdf-1', title: 'Java Syntax Guide', url: 'https://example.com/java-syntax-guide.pdf', description: 'Complete Java syntax reference' },
            { id: 'java-pdf-2', title: 'Java OOP Concepts', url: 'https://example.com/java-oop-concepts.pdf', description: 'Object-oriented programming in Java' },
            { id: 'java-pdf-3', title: 'Java Collections Framework', url: 'https://example.com/java-collections.pdf', description: 'Working with Java collections' },
            { id: 'java-pdf-4', title: 'Java Design Patterns', url: 'https://example.com/java-design-patterns.pdf', description: 'Common design patterns in Java' }
        ],
        videos: [
            { id: 'java-video-1', title: 'Java Tutorial for Beginners', url: 'https://www.youtube.com/watch?v=eIrMbAQSU34', thumbnail: 'https://img.youtube.com/vi/eIrMbAQSU34/mqdefault.jpg' },
            { id: 'java-video-2', title: 'Java Full Course', url: 'https://www.youtube.com/watch?v=xk4_1vDrzzo', thumbnail: 'https://img.youtube.com/vi/xk4_1vDrzzo/mqdefault.jpg' },
            { id: 'java-video-3', title: 'Java Programming', url: 'https://www.youtube.com/watch?v=A74TOX803D0', thumbnail: 'https://img.youtube.com/vi/A74TOX803D0/mqdefault.jpg' }
        ]
    },
    c: {
        courses: [
            { id: 'c-course-1', title: 'C Programming Tutorial', url: 'https://www.learn-c.org/' },
            { id: 'c-course-2', title: 'C Programming at Tutorialspoint', url: 'https://www.tutorialspoint.com/cprogramming/' },
            { id: 'c-course-3', title: 'Learn C Programming', url: 'https://www.programiz.com/c-programming' },
            { id: 'c-course-4', title: 'C Programming Course', url: 'https://www.codecademy.com/learn/c' }
        ],
        pdfs: [
            { id: 'c-pdf-1', title: 'C Programming Basics', url: 'https://example.com/c-programming-basics.pdf', description: 'Introduction to C programming' },
            { id: 'c-pdf-2', title: 'C Pointers Guide', url: 'https://example.com/c-pointers-guide.pdf', description: 'Understanding pointers in C' },
            { id: 'c-pdf-3', title: 'C Memory Management', url: 'https://example.com/c-memory-management.pdf', description: 'Dynamic memory allocation in C' },
            { id: 'c-pdf-4', title: 'C Standard Library', url: 'https://example.com/c-standard-library.pdf', description: 'Reference for C standard functions' }
        ],
        videos: [
            { id: 'c-video-1', title: 'C Programming Tutorial', url: 'https://www.youtube.com/watch?v=KJgsSFOSQv0', thumbnail: 'https://img.youtube.com/vi/KJgsSFOSQv0/mqdefault.jpg' },
            { id: 'c-video-2', title: 'C Programming Full Course', url: 'https://www.youtube.com/watch?v=87SH2Cn0s9A', thumbnail: 'https://img.youtube.com/vi/87SH2Cn0s9A/mqdefault.jpg' },
            { id: 'c-video-3', title: 'C Programming for Beginners', url: 'https://www.youtube.com/watch?v=ssJY5MDLjlo', thumbnail: 'https://img.youtube.com/vi/ssJY5MDLjlo/mqdefault.jpg' }
        ]
    }
};

// Route handlers

// Home page (redirect to signin if not logged in)
app.get('/', (req, res) => {
    if (req.session.user) {
        res.redirect('/dashboard');
    } else {
        res.redirect('/signin');
    }
});

// Sign in page
app.get('/signin', (req, res) => {
    if (req.session.user) {
        return res.redirect('/dashboard');
    }
    res.render('signin', { error: null });
});

// Sign in form handler
app.post('/signin', (req, res) => {
    const { username, password } = req.body;
    console.log('🔐 Login attempt for username:', username);
    
    if (!username || !password) {
        console.log('❌ Missing username or password');
        return res.render('signin', { error: 'Username and password are required' });
    }
    
    db.get('SELECT * FROM users WHERE username = ?', [username], async (err, user) => {
        if (err) {
            console.log('❌ Database error during login:', err);
            return res.render('signin', { error: 'Database error' });
        }
        if (!user) {
            console.log('❌ User not found:', username);
            return res.render('signin', { error: 'Invalid credentials' });
        }
        
        console.log('✅ User found, checking password for:', username);
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            console.log('❌ Invalid password for:', username);
            return res.render('signin', { error: 'Invalid credentials' });
        }
        
        console.log('✅ Password valid, creating session for:', username);
        req.session.user = {
            id: user.id,
            username: user.username,
            email: user.email
        };
        
        console.log('🎯 Session created, redirecting to dashboard:', req.session.user);
        res.redirect('/dashboard');
    });
});

// Sign up page
app.get('/signup', (req, res) => {
    if (req.session.user) {
        return res.redirect('/dashboard');
    }
    res.render('signup', { error: null });
});

// Sign up form handler
app.post('/signup', async (req, res) => {
    const { username, email, password, confirmPassword } = req.body;
    
    // Validate input
    if (!username || !email || !password || !confirmPassword) {
        return res.render('signup', { error: 'All fields are required' });
    }
    
    if (password !== confirmPassword) {
        return res.render('signup', { error: 'Passwords do not match' });
    }
    
    if (username.length < 3) {
        return res.render('signup', { error: 'Username must be at least 3 characters' });
    }
    
    // Validate password requirements
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        return res.render('signup', { error: 'Password must be at least 8 characters with 1 capital letter and 1 special character' });
    }
    
    try {
        // Check if user already exists
        db.get('SELECT id FROM users WHERE username = ? OR email = ?', [username, email], async (err, row) => {
            if (err) {
                return res.render('signup', { error: 'Database error' });
            }
            if (row) {
                return res.render('signup', { error: 'Username or email already exists' });
            }
            
            // Hash password and create user
            const hashedPassword = await bcrypt.hash(password, 10);
            
            db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)', 
                [username, email, hashedPassword], 
                function(err) {
                    if (err) {
                        return res.render('signup', { error: 'Failed to create user' });
                    }
                    
                    req.session.user = {
                        id: this.lastID,
                        username: username,
                        email: email
                    };
                    
                    res.redirect('/dashboard');
                }
            );
        });
    } catch (error) {
        res.render('signup', { error: 'Server error' });
    }
});

// Reset password page
app.get('/reset-password', (req, res) => {
    if (req.session.user) {
        return res.redirect('/dashboard');
    }
    res.render('reset-password', { error: null, success: null });
});

// Reset password form handler
app.post('/reset-password', async (req, res) => {
    const { username, newPassword, confirmNewPassword } = req.body;
    
    if (!username || !newPassword || !confirmNewPassword) {
        return res.render('reset-password', { error: 'All fields are required', success: null });
    }
    
    if (newPassword !== confirmNewPassword) {
        return res.render('reset-password', { error: 'Passwords do not match', success: null });
    }
    
    // Validate password requirements
    if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[!@#$%^&*(),.?":{}|<>]/.test(newPassword)) {
        return res.render('reset-password', { error: 'Password must be at least 8 characters with 1 capital letter and 1 special character', success: null });
    }
    
    try {
        db.get('SELECT id FROM users WHERE username = ?', [username], async (err, user) => {
            if (err) {
                return res.render('reset-password', { error: 'Database error', success: null });
            }
            if (!user) {
                return res.render('reset-password', { error: 'User not found', success: null });
            }
            
            const hashedPassword = await bcrypt.hash(newPassword, 10);
            
            db.run('UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', 
                [hashedPassword, user.id], 
                function(err) {
                    if (err) {
                        return res.render('reset-password', { error: 'Failed to update password', success: null });
                    }
                    res.render('reset-password', { error: null, success: 'Password updated successfully! You can now sign in with your new password.' });
                }
            );
        });
    } catch (error) {
        res.render('reset-password', { error: 'Server error', success: null });
    }
});

// Reset Password
app.post('/api/auth/reset-password', (req, res) => {
    try {
        const { username, newPassword } = req.body;

        if (!username || !newPassword) {
            return res.status(400).json({ error: 'Username and new password are required' });
        }

        // Validate password requirements
        if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[!@#$%^&*(),.?":{}|<>]/.test(newPassword)) {
            return res.status(400).json({ 
                error: 'Password must be at least 8 characters with 1 capital letter and 1 special character' 
            });
        }

        db.get('SELECT id FROM users WHERE username = ?', [username], async (err, user) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            if (!user) {
                return res.status(400).json({ error: 'User not found' });
            }

            const hashedPassword = await bcrypt.hash(newPassword, 10);
            
            db.run('UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', 
                [hashedPassword, user.id], 
                function(err) {
                    if (err) {
                        return res.status(500).json({ error: 'Failed to update password' });
                    }
                    res.json({ message: 'Password updated successfully' });
                }
            );
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Get User Progress (Session-based)
app.get('/api/progress', requireAuth, (req, res) => {
    db.all(`
        SELECT subject, resource_type, resource_id, completed, completed_at 
        FROM user_progress 
        WHERE user_id = ?
    `, [req.session.user.id], (err, rows) => {
        if (err) {
            console.log('❌ Error fetching progress:', err);
            return res.status(500).json({ error: 'Database error' });
        }
        
        // Format progress data
        const progress = {
            python: { courses: {}, pdfs: {}, videos: {} },
            java: { courses: {}, pdfs: {}, videos: {} },
            c: { courses: {}, pdfs: {}, videos: {} }
        };

        rows.forEach(row => {
            if (progress[row.subject] && progress[row.subject][row.resource_type]) {
                progress[row.subject][row.resource_type][row.resource_id] = row.completed;
            }
        });

        console.log('✅ Progress fetched for user:', req.session.user.username);
        res.json({ progress });
    });
});

// Update Progress (Session-based)
app.post('/api/progress', requireAuth, (req, res) => {
    try {
        const { subject, resourceType, resourceId, completed } = req.body;
        console.log('📊 Progress update:', { subject, resourceType, resourceId, completed, user: req.session.user.username });

        if (!subject || !resourceType || !resourceId || completed === undefined) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const completedAt = completed ? new Date().toISOString() : null;

        db.run(`
            INSERT OR REPLACE INTO user_progress 
            (user_id, subject, resource_type, resource_id, completed, completed_at) 
            VALUES (?, ?, ?, ?, ?, ?)
        `, [req.session.user.id, subject, resourceType, resourceId, completed, completedAt], 
        function(err) {
            if (err) {
                console.log('❌ Failed to update progress:', err);
                return res.status(500).json({ error: 'Failed to update progress' });
            }
            console.log('✅ Progress updated successfully');
            res.json({ message: 'Progress updated successfully' });
        });
    } catch (error) {
        console.log('❌ Server error updating progress:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Verify Token
app.get('/api/auth/verify', authenticateToken, (req, res) => {
    db.get('SELECT id, username, email FROM users WHERE id = ?', [req.user.id], (err, user) => {
        if (err || !user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json({ user });
    });
});

// Get Progress Statistics for Dashboard
app.get('/api/progress-stats', requireAuth, (req, res) => {
    const userId = req.session.user.id;
    
    // Get all progress for the user
    db.all(`
        SELECT subject, resource_type, resource_id, completed, completed_at 
        FROM user_progress 
        WHERE user_id = ?
    `, [userId], (err, rows) => {
        if (err) {
            console.log('❌ Error fetching progress stats:', err);
            return res.status(500).json({ error: 'Database error' });
        }
        
        // Calculate statistics
        const stats = {
            totalResources: 0,
            completedResources: 0,
            subjectStats: {
                python: { total: 0, completed: 0, percentage: 0 },
                java: { total: 0, completed: 0, percentage: 0 },
                c: { total: 0, completed: 0, percentage: 0 }
            },
            currentCourse: null,
            lastActivity: null
        };
        
        // Count total resources available
        Object.keys(subjectResources).forEach(subject => {
            const resources = subjectResources[subject];
            const subjectTotal = resources.courses.length + resources.pdfs.length + resources.videos.length;
            stats.subjectStats[subject].total = subjectTotal;
            stats.totalResources += subjectTotal;
        });
        
        // Count completed resources and find latest activity
        let latestActivity = null;
        rows.forEach(row => {
            if (stats.subjectStats[row.subject]) {
                if (row.completed) {
                    stats.subjectStats[row.subject].completed++;
                    stats.completedResources++;
                }
                
                // Track latest activity
                if (row.completed_at && (!latestActivity || new Date(row.completed_at) > new Date(latestActivity.completed_at))) {
                    latestActivity = row;
                }
            }
        });
        
        // Calculate percentages
        Object.keys(stats.subjectStats).forEach(subject => {
            const subjectData = stats.subjectStats[subject];
            subjectData.percentage = subjectData.total > 0 ? Math.round((subjectData.completed / subjectData.total) * 100) : 0;
        });
        
        stats.overallPercentage = stats.totalResources > 0 ? Math.round((stats.completedResources / stats.totalResources) * 100) : 0;
        
        // Determine current course (subject with progress but not 100% complete)
        let currentSubject = null;
        for (const [subject, data] of Object.entries(stats.subjectStats)) {
            if (data.completed > 0 && data.percentage < 100) {
                currentSubject = subject;
                break;
            }
        }
        
        // If no current subject with partial progress, suggest the first subject with no progress
        if (!currentSubject) {
            for (const [subject, data] of Object.entries(stats.subjectStats)) {
                if (data.completed === 0) {
                    currentSubject = subject;
                    break;
                }
            }
        }
        
        if (currentSubject) {
            stats.currentCourse = {
                subject: currentSubject,
                title: currentSubject.charAt(0).toUpperCase() + currentSubject.slice(1),
                progress: stats.subjectStats[currentSubject].percentage
            };
        }
        
        stats.lastActivity = latestActivity;
        
        console.log('✅ Progress stats calculated for:', req.session.user.username);
        res.json(stats);
    });
});

// Dashboard (protected route)
app.get('/dashboard', requireAuth, (req, res) => {
    console.log('🎯 Dashboard accessed by user:', req.session.user.username);
    
    // Get progress stats for dashboard
    const userId = req.session.user.id;
    db.all(`
        SELECT subject, resource_type, resource_id, completed, completed_at 
        FROM user_progress 
        WHERE user_id = ?
    `, [userId], (err, rows) => {
        let progressStats = {
            totalResources: 0,
            completedResources: 0,
            overallPercentage: 0,
            subjectStats: {
                python: { total: 0, completed: 0, percentage: 0 },
                java: { total: 0, completed: 0, percentage: 0 },
                c: { total: 0, completed: 0, percentage: 0 }
            },
            currentCourse: null
        };
        
        if (!err && rows) {
            // Count total resources available
            Object.keys(subjectResources).forEach(subject => {
                const resources = subjectResources[subject];
                const subjectTotal = resources.courses.length + resources.pdfs.length + resources.videos.length;
                progressStats.subjectStats[subject].total = subjectTotal;
                progressStats.totalResources += subjectTotal;
            });
            
            // Count completed resources
            rows.forEach(row => {
                if (progressStats.subjectStats[row.subject] && row.completed) {
                    progressStats.subjectStats[row.subject].completed++;
                    progressStats.completedResources++;
                }
            });
            
            // Calculate percentages
            Object.keys(progressStats.subjectStats).forEach(subject => {
                const subjectData = progressStats.subjectStats[subject];
                subjectData.percentage = subjectData.total > 0 ? Math.round((subjectData.completed / subjectData.total) * 100) : 0;
            });
            
            progressStats.overallPercentage = progressStats.totalResources > 0 ? Math.round((progressStats.completedResources / progressStats.totalResources) * 100) : 0;
            
            // Find current course (subject with progress but not complete)
            for (const [subject, data] of Object.entries(progressStats.subjectStats)) {
                if (data.completed > 0 && data.percentage < 100) {
                    progressStats.currentCourse = {
                        subject: subject,
                        title: subject.charAt(0).toUpperCase() + subject.slice(1),
                        progress: data.percentage
                    };
                    break;
                }
            }
            
            // If no current course, suggest first subject
            if (!progressStats.currentCourse) {
                progressStats.currentCourse = {
                    subject: 'python',
                    title: 'Python',
                    progress: 0
                };
            }
        }
        
        res.render('dashboard', { 
            user: req.session.user,
            subjects: ['python', 'java', 'c'],
            progressStats: progressStats
        });
    });
});

// Subject pages (protected routes)
app.get('/subject/:subject', requireAuth, (req, res) => {
    const subject = req.params.subject;
    if (!subjectResources[subject]) {
        return res.redirect('/dashboard');
    }
    
    res.render('subject', {
        user: req.session.user,
        subject: subject,
        subjectTitle: subject.charAt(0).toUpperCase() + subject.slice(1),
        resources: subjectResources[subject]
    });
});

// Logout
app.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Session destruction error:', err);
        }
        res.redirect('/signin');
    });
});

// Health check
app.get('/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development'
    });
});

// Debug session route
app.get('/debug-session', (req, res) => {
    res.json({
        sessionId: req.session.id,
        sessionUser: req.session.user,
        sessionStore: req.session,
        cookies: req.headers.cookie
    });
});

// Create test user for debugging
app.get('/create-test-user', async (req, res) => {
    try {
        const testUsername = 'demo';
        const testEmail = 'demo@vbuildu.com';
        const testPassword = 'Password123!';
        
        // Check if user already exists
        db.get('SELECT id FROM users WHERE username = ?', [testUsername], async (err, existingUser) => {
            if (err) {
                return res.json({ error: 'Database error', details: err.message });
            }
            
            if (existingUser) {
                return res.json({ message: 'Test user already exists', username: testUsername, password: testPassword });
            }
            
            // Create the test user
            const hashedPassword = await bcrypt.hash(testPassword, 10);
            
            db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)', 
                [testUsername, testEmail, hashedPassword], 
                function(err) {
                    if (err) {
                        return res.json({ error: 'Failed to create test user', details: err.message });
                    }
                    
                    res.json({ 
                        message: 'Test user created successfully',
                        username: testUsername,
                        password: testPassword,
                        id: this.lastID
                    });
                }
            );
        });
    } catch (error) {
        res.json({ error: 'Server error', details: error.message });
    }
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 VbuildU server running on port ${PORT}`);
    console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🗄️  Database: ${dbPath}`);
    console.log(`🔑 JWT Secret: ${JWT_SECRET ? 'Set' : 'Not set'}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\nShutting down server...');
    db.close((err) => {
        if (err) {
            console.error('Error closing database:', err.message);
        } else {
            console.log('Database connection closed.');
        }
        process.exit(0);
    });
});
