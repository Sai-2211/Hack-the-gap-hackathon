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

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'vbuildu_secret_key_2024';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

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

// API Routes

// Sign Up
app.post('/api/auth/signup', async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Validate input
        if (!username || !email || !password) {
            return res.status(400).json({ error: 'Username, email, and password are required' });
        }

        // Validate password requirements
        if (password.length < 8 || !/[A-Z]/.test(password) || !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
            return res.status(400).json({ 
                error: 'Password must be at least 8 characters with 1 capital letter and 1 special character' 
            });
        }

        // Check if user already exists
        db.get('SELECT id FROM users WHERE username = ? OR email = ?', [username, email], async (err, row) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            if (row) {
                return res.status(400).json({ error: 'Username or email already exists' });
            }

            // Hash password and create user
            const hashedPassword = await bcrypt.hash(password, 10);
            
            db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)', 
                [username, email, hashedPassword], 
                function(err) {
                    if (err) {
                        return res.status(500).json({ error: 'Failed to create user' });
                    }
                    
                    const token = jwt.sign({ id: this.lastID, username }, JWT_SECRET, { expiresIn: '7d' });
                    res.json({ 
                        message: 'User created successfully',
                        token,
                        user: { id: this.lastID, username, email }
                    });
                }
            );
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Sign In
app.post('/api/auth/signin', (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password are required' });
        }

        db.get('SELECT * FROM users WHERE username = ?', [username], async (err, user) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            if (!user) {
                return res.status(400).json({ error: 'Invalid credentials' });
            }

            const validPassword = await bcrypt.compare(password, user.password);
            if (!validPassword) {
                return res.status(400).json({ error: 'Invalid credentials' });
            }

            const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
            res.json({ 
                message: 'Login successful',
                token,
                user: { id: user.id, username: user.username, email: user.email }
            });
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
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

// Get User Progress
app.get('/api/progress', authenticateToken, (req, res) => {
    db.all(`
        SELECT subject, resource_type, resource_id, completed, completed_at 
        FROM user_progress 
        WHERE user_id = ? AND completed = TRUE
    `, [req.user.id], (err, rows) => {
        if (err) {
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
                progress[row.subject][row.resource_type][row.resource_id] = true;
            }
        });

        res.json({ progress });
    });
});

// Update Progress
app.post('/api/progress', authenticateToken, (req, res) => {
    try {
        const { subject, resourceType, resourceId, completed } = req.body;

        if (!subject || !resourceType || !resourceId || completed === undefined) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const completedAt = completed ? new Date().toISOString() : null;

        db.run(`
            INSERT OR REPLACE INTO user_progress 
            (user_id, subject, resource_type, resource_id, completed, completed_at) 
            VALUES (?, ?, ?, ?, ?, ?)
        `, [req.user.id, subject, resourceType, resourceId, completed, completedAt], 
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Failed to update progress' });
            }
            res.json({ message: 'Progress updated successfully' });
        });
    } catch (error) {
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

// Serve static files
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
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
