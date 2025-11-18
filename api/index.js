// Vercel Serverless Function - Main API Handler
// This file handles all API routes for Vercel deployment

import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

// Import models
import { User } from '../src/api/models/User.js';
import { Video } from '../src/api/models/Video.js';
import { Comment } from '../src/api/models/Comment.js';
import { Message } from '../src/api/models/Message.js';
import { Notification } from '../src/api/models/Notification.js';
import { Ad } from '../src/api/models/Ad.js';
import { WatchHistory } from '../src/api/models/WatchHistory.js';
import { Settings } from '../src/api/models/Settings.js';

const app = express();
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const DB_NAME = process.env.VITE_DB_NAME || process.env.DB_NAME || 'sunflix';

// IMPORTANT: In Vercel serverless functions, VITE_ prefixed variables are NOT available at runtime
// Use MONGODB_URI (without VITE_ prefix) for serverless functions
// VITE_MONGODB_URI is only for frontend build-time
let MONGODB_URI = process.env.MONGODB_URI || process.env.VITE_MONGODB_URI;

// If URI doesn't include database name, add it
if (MONGODB_URI && !MONGODB_URI.includes('/' + DB_NAME) && !MONGODB_URI.includes('/' + DB_NAME + '?')) {
  // Replace the last part of the connection string with database name
  const uriParts = MONGODB_URI.split('?');
  const baseUri = uriParts[0];
  const queryString = uriParts[1] || '';
  MONGODB_URI = baseUri.replace(/\/$/, '') + '/' + DB_NAME + (queryString ? '?' + queryString : '');
}

// Log environment status (for debugging - remove in production if needed)
console.log('Environment check:', {
  hasMongoURI: !!MONGODB_URI,
  hasJWTSecret: !!JWT_SECRET,
  dbName: DB_NAME,
  nodeEnv: process.env.NODE_ENV
});

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB connection for serverless (optimized for Vercel)
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

const connectToDatabase = async () => {
  if (!MONGODB_URI) {
    const errorMsg = 'MongoDB URI is not configured. Please set MONGODB_URI environment variable in Vercel dashboard. Note: VITE_ prefixed variables are NOT available in serverless functions.';
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongoose) => {
      console.log('Connected to MongoDB');
      return mongoose;
    }).catch((error) => {
      cached.promise = null;
      console.error('MongoDB connection error:', error);
      throw error;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    console.error('Failed to connect to MongoDB:', e);
    throw e;
  }

  return cached.conn;
};

// Middleware to ensure DB connection before handling requests
const ensureConnection = async (req, res, next) => {
  try {
    await connectToDatabase();
    next();
  } catch (error) {
    console.error('Database connection error:', error);
    console.error('Error details:', {
      message: error.message,
      hasMongoURI: !!MONGODB_URI,
      mongoURILength: MONGODB_URI ? MONGODB_URI.length : 0
    });
    res.status(500).json({ 
      error: 'Database connection failed',
      message: error.message,
      hint: 'Check Vercel environment variables. Use MONGODB_URI (not VITE_MONGODB_URI) for serverless functions.'
    });
  }
};

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// =====================================================
// AUTH ROUTES
// =====================================================

app.post('/api/auth/signup', ensureConnection, async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = new User({
      name,
      email,
      password: hashedPassword,
      role: 'user',
      approved: false,
    });

    await user.save();

    // Generate token
    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        _id: user._id,
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        approved: user.approved,
        favorites: user.favorites,
        subscriptions: user.subscriptions,
      },
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Signup failed' });
  }
});

app.post('/api/auth/login', ensureConnection, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Missing email or password' });
    }

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate token
    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        _id: user._id,
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        approved: user.approved,
        favorites: user.favorites,
        subscriptions: user.subscriptions,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

app.post('/api/auth/admin-login', ensureConnection, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Missing email or password' });
    }

    // Find user
    const user = await User.findOne({ email, role: 'admin' });
    if (!user) {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }

    // Generate token
    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        _id: user._id,
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        approved: user.approved,
      },
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ error: 'Admin login failed' });
  }
});

app.get('/api/auth/me', ensureConnection, verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// =====================================================
// VIDEO ROUTES
// =====================================================

app.get('/api/videos', ensureConnection, async (req, res) => {
  try {
    const { category } = req.query;
    const query = { status: 'published' };
    if (category) query.category = category;
    const videos = await Video.find(query).limit(50);
    res.json(videos);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch videos' });
  }
});

app.get('/api/videos/trending/list', ensureConnection, async (req, res) => {
  try {
    const videos = await Video.find({ trending: true, status: 'published' }).limit(10);
    res.json(videos);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch trending videos' });
  }
});

app.get('/api/videos/featured/list', ensureConnection, async (req, res) => {
  try {
    const videos = await Video.find({ featured: true, status: 'published' }).limit(10);
    res.json(videos);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch featured videos' });
  }
});

app.get('/api/videos/search', ensureConnection, async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json([]);
    const videos = await Video.find({
      $or: [
        { title: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { tags: { $regex: q, $options: 'i' } },
      ],
      status: 'published',
    }).limit(20);
    res.json(videos);
  } catch (error) {
    res.status(500).json({ error: 'Search failed' });
  }
});

app.get('/api/videos/:id', ensureConnection, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    res.json(video);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch video' });
  }
});

// Increment video views (fire-and-forget from frontend)
app.post('/api/videos/:id/views', ensureConnection, async (req, res) => {
  try {
    const video = await Video.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }, { new: true });
    if (!video) return res.status(404).json({ error: 'Video not found' });
    res.json(video);
  } catch (error) {
    res.status(500).json({ error: 'Failed to increment views' });
  }
});

app.post('/api/videos', ensureConnection, verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const video = new Video({
      ...req.body,
      creatorId: req.userId,
      creatorName: user.name,
    });

    await video.save();
    res.json(video);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create video' });
  }
});

app.put('/api/videos/:id', ensureConnection, verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const video = await Video.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(video);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update video' });
  }
});

app.delete('/api/videos/:id', ensureConnection, verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await Video.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete video' });
  }
});

app.post('/api/videos/:id/like', ensureConnection, verifyToken, async (req, res) => {
  try {
    const video = await Video.findByIdAndUpdate(
      req.params.id,
      { $inc: { likes: 1 } },
      { new: true }
    );
    res.json(video);
  } catch (error) {
    res.status(500).json({ error: 'Failed to like video' });
  }
});

app.post('/api/videos/:id/unlike', ensureConnection, verifyToken, async (req, res) => {
  try {
    const video = await Video.findByIdAndUpdate(
      req.params.id,
      { $inc: { likes: -1 } },
      { new: true }
    );
    res.json(video);
  } catch (error) {
    res.status(500).json({ error: 'Failed to unlike video' });
  }
});

// =====================================================
// COMMENT ROUTES
// =====================================================

app.get('/api/videos/:videoId/comments', ensureConnection, async (req, res) => {
  try {
    const comments = await Comment.find({ videoId: req.params.videoId }).sort({ createdAt: -1 });
    res.json(comments);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
});

app.post('/api/videos/:videoId/comments', ensureConnection, verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    const comment = new Comment({
      videoId: req.params.videoId,
      userId: req.userId,
      userName: user.name,
      userAvatar: user.avatar,
      text: req.body.text,
    });
    await comment.save();
    res.json(comment);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create comment' });
  }
});

app.delete('/api/comments/:id', ensureConnection, verifyToken, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    const currentUser = await User.findById(req.userId);
    if (comment.userId.toString() !== req.userId && currentUser.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    await Comment.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

app.post('/api/comments/:id/like', ensureConnection, verifyToken, async (req, res) => {
  try {
    const comment = await Comment.findByIdAndUpdate(
      req.params.id,
      { $inc: { likes: 1 } },
      { new: true }
    );
    res.json(comment);
  } catch (error) {
    res.status(500).json({ error: 'Failed to like comment' });
  }
});

// =====================================================
// USER ROUTES
// =====================================================

app.get('/api/users', ensureConnection, async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

app.get('/api/users/:id', ensureConnection, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

app.put('/api/users/:id', ensureConnection, verifyToken, async (req, res) => {
  try {
    const currentUser = await User.findById(req.userId);
    // Users can only update their own profile unless they're admin
    if (req.userId !== req.params.id && currentUser.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true }).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update user' });
  }
});

app.post('/api/users/:id/approve', ensureConnection, verifyToken, async (req, res) => {
  try {
    const currentUser = await User.findById(req.userId);
    if (!currentUser || currentUser.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const user = await User.findByIdAndUpdate(req.params.id, { approved: true }, { new: true });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to approve user' });
  }
});

app.post('/api/users/:id/favorites', ensureConnection, verifyToken, async (req, res) => {
  try {
    const { videoId } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { favorites: videoId } },
      { new: true }
    );
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add to favorites' });
  }
});

app.delete('/api/users/:id/favorites/:videoId', ensureConnection, verifyToken, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $pull: { favorites: req.params.videoId } },
      { new: true }
    );
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to remove from favorites' });
  }
});

app.get('/api/users/:id/favorites', ensureConnection, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    const videos = await Video.find({ _id: { $in: user.favorites } });
    res.json(videos);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch favorites' });
  }
});

app.get('/api/users/:id/watch-history', ensureConnection, async (req, res) => {
  try {
    const history = await WatchHistory.find({ userId: req.params.id })
      .populate('videoId')
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch watch history' });
  }
});

app.get('/api/users/:id/notifications', ensureConnection, async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.params.id })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// =====================================================
// MESSAGE ROUTES
// =====================================================

app.get('/api/messages', ensureConnection, async (req, res) => {
  try {
    const messages = await Message.find().sort({ createdAt: -1 });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

app.post('/api/messages', ensureConnection, async (req, res) => {
  try {
    const message = new Message(req.body);
    await message.save();
    res.json(message);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create message' });
  }
});

app.delete('/api/messages/:id', ensureConnection, verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    await Message.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete message' });
  }
});

app.put('/api/messages/:id/read', ensureConnection, async (req, res) => {
  try {
    const message = await Message.findByIdAndUpdate(req.params.id, { read: true }, { new: true });
    res.json(message);
  } catch (error) {
    res.status(500).json({ error: 'Failed to mark message as read' });
  }
});

// =====================================================
// NOTIFICATION ROUTES
// =====================================================

app.post('/api/notifications', ensureConnection, async (req, res) => {
  try {
    const notification = new Notification(req.body);
    await notification.save();
    res.json(notification);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create notification' });
  }
});

app.put('/api/notifications/:id/read', ensureConnection, async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { read: true },
      { new: true }
    );
    res.json(notification);
  } catch (error) {
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
});

// =====================================================
// AD ROUTES
// =====================================================

app.get('/api/ads', ensureConnection, async (req, res) => {
  try {
    // If admin query param is true, return all ads (for admin panel)
    // Otherwise, return only active ads (for public display)
    const isAdmin = req.query.admin === 'true';
    const query = isAdmin ? {} : { active: true };
    const ads = await Ad.find(query).sort({ createdAt: -1 });
    res.json(ads);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch ads' });
  }
});

app.post('/api/ads', ensureConnection, verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const ad = new Ad(req.body);
    await ad.save();
    res.json(ad);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create ad' });
  }
});

app.put('/api/ads/:id', ensureConnection, verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const ad = await Ad.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(ad);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update ad' });
  }
});

app.delete('/api/ads/:id', ensureConnection, verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await Ad.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete ad' });
  }
});

// =====================================================
// WATCH HISTORY ROUTES
// =====================================================

app.post('/api/watch-history', ensureConnection, verifyToken, async (req, res) => {
  try {
    const { videoId } = req.body;
    const history = new WatchHistory({
      userId: req.userId,
      videoId,
    });
    await history.save();
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add to watch history' });
  }
});

// =====================================================
// SETTINGS ROUTES
// =====================================================

app.get('/api/settings', ensureConnection, async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings();
      await settings.save();
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

app.put('/api/settings', ensureConnection, verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings();
    }
    Object.assign(settings, req.body);
    await settings.save();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// Export the Express app for Vercel
export default app;
