const express = require('express');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const authMiddleware = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware to parse JSON
app.use(express.json());

// Hardcoded user credentials (in production, use a database with hashed passwords)
const USERS = {
  user1: 'password123',
  admin: 'admin123'
};

// In-memory user balances (in production, use a database)
const userBalances = {
  user1: 1000,
  admin: 5000
};

// JWT Secret (should be in .env file)
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

// ==================== PUBLIC ROUTES ====================

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ 
    message: 'Banking API Server is running',
    endpoints: {
      login: 'POST /login',
      balance: 'GET /balance (protected)',
      deposit: 'POST /deposit (protected)',
      withdraw: 'POST /withdraw (protected)'
    }
  });
});

// Login endpoint - generates JWT token
app.post('/login', (req, res) => {
  try {
    const { username, password } = req.body;

    // Validate input
    if (!username || !password) {
      return res.status(400).json({ 
        message: 'Username and password are required' 
      });
    }

    // Check credentials
    if (USERS[username] && USERS[username] === password) {
      // Generate JWT token
      const token = jwt.sign(
        { username }, // Payload
        JWT_SECRET,   // Secret key
        { expiresIn: '1h' } // Token expires in 1 hour
      );

      return res.status(200).json({ 
        token,
        message: 'Login successful'
      });
    } else {
      return res.status(401).json({ 
        message: 'Invalid credentials' 
      });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      message: 'Internal server error' 
    });
  }
});

// ==================== PROTECTED ROUTES ====================

// Get account balance
app.get('/balance', authMiddleware, (req, res) => {
  try {
    const username = req.user.username;
    const balance = userBalances[username] || 0;

    res.status(200).json({ 
      balance,
      username 
    });
  } catch (error) {
    console.error('Balance error:', error);
    res.status(500).json({ 
      message: 'Error fetching balance' 
    });
  }
});

// Deposit money
app.post('/deposit', authMiddleware, (req, res) => {
  try {
    const username = req.user.username;
    const { amount } = req.body;

    // Validate amount
    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({ 
        message: 'Invalid amount. Must be a positive number' 
      });
    }

    // Initialize balance if user doesn't exist
    if (!userBalances[username]) {
      userBalances[username] = 0;
    }

    // Add deposit to balance
    userBalances[username] += amount;

    res.status(200).json({ 
      message: `Deposited $${amount}`,
      newBalance: userBalances[username]
    });
  } catch (error) {
    console.error('Deposit error:', error);
    res.status(500).json({ 
      message: 'Error processing deposit' 
    });
  }
});

// Withdraw money
app.post('/withdraw', authMiddleware, (req, res) => {
  try {
    const username = req.user.username;
    const { amount } = req.body;

    // Validate amount
    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({ 
        message: 'Invalid amount. Must be a positive number' 
      });
    }

    // Check if user has balance
    if (!userBalances[username]) {
      userBalances[username] = 0;
    }

    // Check sufficient balance
    if (userBalances[username] < amount) {
      return res.status(400).json({ 
        message: 'Insufficient balance',
        currentBalance: userBalances[username],
        requestedAmount: amount
      });
    }

    // Process withdrawal
    userBalances[username] -= amount;

    res.status(200).json({ 
      message: `Withdrew $${amount}`,
      newBalance: userBalances[username]
    });
  } catch (error) {
    console.error('Withdrawal error:', error);
    res.status(500).json({ 
      message: 'Error processing withdrawal' 
    });
  }
});

// ==================== ERROR HANDLING ====================

// Handle 404 - Route not found
app.use((req, res) => {
  res.status(404).json({ 
    message: 'Route not found' 
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ 
    message: 'Internal server error' 
  });
});

// ==================== START SERVER ====================

app.listen(PORT, () => {
  console.log(`🚀 Banking API Server running on http://localhost:${PORT}`);
  console.log(`📝 Use POST /login with username and password to get a token`);
  console.log(`🔒 Protected routes: /balance, /deposit, /withdraw`);
});