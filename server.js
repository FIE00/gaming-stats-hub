const express = require('express');
const mysql = require('mysql2/promise');
const { MongoClient } = require('mongodb');
const cors = require('cors');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// ---------------------- DATABASE CONNECTIONS ----------------------
const mysqlPool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10
});

const mongoUri = process.env.MONGO_URI;
const mongoClient = new MongoClient(mongoUri);
let mongodb;
const JWT_SECRET = process.env.JWT_SECRET || 'gaming-hub-super-secret-key-2024';

// ---------------------- INITIALIZE DATABASES ----------------------
async function initDatabases() {
    try {
        const connection = await mysqlPool.getConnection();

        // Create users table with password field
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS users (
                id INT PRIMARY KEY AUTO_INCREMENT,
                username VARCHAR(50) UNIQUE NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                reset_token VARCHAR(255),
                reset_token_expiry BIGINT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await connection.execute(`
            CREATE TABLE IF NOT EXISTS gaming_sessions (
                id INT PRIMARY KEY AUTO_INCREMENT,
                user_id INT NOT NULL,
                session_title VARCHAR(100),
                start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        connection.release();
        console.log('✅ MySQL tables ready');

        await mongoClient.connect();
        mongodb = mongoClient.db('gaming_stats');
        await mongodb.collection('playerStats').createIndex({ userId: 1 }, { unique: true });
        console.log('✅ MongoDB connected');

        console.log('🚀 All databases initialized successfully');
    } catch (error) {
        console.error('Database initialization error:', error);
        process.exit(1);
    }
}

initDatabases();

// ---------------------- AUTHENTICATION ROUTES ----------------------

// Register new user
app.post('/api/auth/register', async (req, res) => {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    if (password.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const hashedPassword = crypto.createHash('sha256').update(password).digest('hex');

    try {
        await mysqlPool.query(
            'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
            [username, email, hashedPassword]
        );
        res.json({ success: true, message: 'User registered successfully' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            res.status(400).json({ error: 'Username or email already exists' });
        } else {
            res.status(500).json({ error: error.message });
        }
    }
});

// Login user
app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username/email and password required' });
    }

    const hashedPassword = crypto.createHash('sha256').update(password).digest('hex');

    try {
        const [rows] = await mysqlPool.query(
            'SELECT id, username, email FROM users WHERE (username = ? OR email = ?) AND password = ?',
            [username, username, hashedPassword]
        );

        if (rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = rows[0];
        const token = jwt.sign(
            { userId: user.id, username: user.username },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            success: true,
            token,
            userId: user.id,
            username: user.username
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Verify token
app.post('/api/auth/verify', async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'No token provided' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        res.json({ success: true, userId: decoded.userId });
    } catch (error) {
        res.status(401).json({ error: 'Invalid token' });
    }
});

// Forgot password
app.post('/api/auth/forgot-password', async (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({ error: 'Email required' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = Date.now() + 3600000;

    try {
        const [result] = await mysqlPool.query(
            'UPDATE users SET reset_token = ?, reset_token_expiry = ? WHERE email = ?',
            [resetToken, resetTokenExpiry, email]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Email not found' });
        }

        console.log(`Password reset token for ${email}: ${resetToken}`);

        res.json({
            success: true,
            message: 'Password reset link sent successfully',
            resetToken
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ---------------------- MYSQL ROUTES ----------------------

// Get all users
app.get('/api/users', async (req, res) => {
    try {
        const [rows] = await mysqlPool.query('SELECT id, username, email FROM users ORDER BY id DESC');
        res.json({ users: rows });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get user count
app.get('/api/users/count', async (req, res) => {
    try {
        const [[{ count }]] = await mysqlPool.query('SELECT COUNT(*) as count FROM users');
        res.json({ count });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create new user
app.post('/api/users', async (req, res) => {
    const { username, email } = req.body;
    if (!username || !email) {
        return res.status(400).json({ error: 'Username and email required' });
    }

    try {
        await mysqlPool.query('INSERT INTO users (username, email, password) VALUES (?, ?, ?)', [username, email, '']);
        res.json({ success: true, message: 'User created successfully' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            res.status(400).json({ error: 'Username already exists' });
        } else {
            res.status(500).json({ error: error.message });
        }
    }
});

// Start gaming session
app.post('/api/sessions', async (req, res) => {
    const { userId, title } = req.body;
    if (!userId || !title) {
        return res.status(400).json({ error: 'User ID and session title required' });
    }

    const connection = await mysqlPool.getConnection();
    await connection.beginTransaction();

    try {
        const [result] = await connection.execute(
            'INSERT INTO gaming_sessions (user_id, session_title) VALUES (?, ?)',
            [userId, title]
        );
        await connection.commit();
        res.json({ sessionId: result.insertId, message: 'Session started successfully' });
    } catch (error) {
        await connection.rollback();
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
});

// Get active sessions count
app.get('/api/sessions/active-count', async (req, res) => {
    try {
        const [rows] = await mysqlPool.query(
            'SELECT COUNT(*) as count FROM gaming_sessions WHERE start_time > NOW() - INTERVAL 1 DAY'
        );
        res.json({ count: rows[0].count });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ---------------------- MONGODB ROUTES ----------------------

// Get player stats
app.get('/api/stats/:userId', async (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        const collection = mongodb.collection('playerStats');
        const stats = await collection.findOne({ userId });

        if (!stats) {
            return res.json({ stats: null });
        }

        res.json({
            stats: {
                kills: stats.kills || 0,
                deaths: stats.deaths || 0,
                achievements: stats.achievements || [],
                updatedAt: stats.updatedAt
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update player stats
app.post('/api/stats/update', async (req, res) => {
    const { userId, kills, deaths, achievements } = req.body;

    if (!userId) {
        return res.status(400).json({ error: 'User ID required' });
    }

    try {
        const collection = mongodb.collection('playerStats');

        const updateDoc = {
            $inc: {
                kills: kills || 0,
                deaths: deaths || 0
            },
            $push: {
                achievements: { $each: achievements || [] }
            },
            $set: {
                updatedAt: new Date(),
                userId: userId
            }
        };

        await collection.updateOne(
            { userId },
            updateDoc,
            { upsert: true }
        );

        const updated = await collection.findOne({ userId });
        const kdRatio = updated.deaths > 0 ? (updated.kills / updated.deaths).toFixed(3) : updated.kills;

        res.json({
            success: true,
            newKD: kdRatio,
            achievementsAdded: achievements?.length || 0
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get summary stats
app.get('/api/stats/summary', async (req, res) => {
    try {
        const collection = mongodb.collection('playerStats');
        const allStats = await collection.find({}).toArray();

        let totalAchievements = 0;
        let totalKdSum = 0;
        let countWithDeaths = 0;

        for (const stat of allStats) {
            totalAchievements += (stat.achievements?.length || 0);
            if (stat.deaths && stat.deaths > 0) {
                totalKdSum += (stat.kills / stat.deaths);
                countWithDeaths++;
            } else if (stat.kills > 0) {
                totalKdSum += stat.kills;
                countWithDeaths++;
            }
        }

        const avgKdRatio = countWithDeaths > 0 ? totalKdSum / countWithDeaths : 0;
        res.json({ totalAchievements, avgKdRatio });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`🎮 Gaming Stats Hub running on http://localhost:${PORT}`);
});