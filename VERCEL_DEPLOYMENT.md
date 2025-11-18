# Vercel Deployment Guide

This guide will help you deploy the Sunflix Video Platform to Vercel with MongoDB integration.

## Prerequisites

1. A Vercel account (sign up at https://vercel.com)
2. A MongoDB Atlas account with a cluster set up
3. Your MongoDB connection string

## Step 1: Prepare Your MongoDB Database

1. Go to MongoDB Atlas (https://www.mongodb.com/cloud/atlas)
2. Create a cluster if you haven't already
3. Get your connection string:
   - Go to "Connect" → "Connect your application"
   - Copy the connection string
   - Replace `<password>` with your actual password
   - Add `?appName=sunflix` at the end if not present

4. Configure Network Access:
   - Go to "Network Access"
   - Add IP address `0.0.0.0/0` to allow connections from anywhere (Vercel servers)

5. Initialize the database (run locally first):
   ```bash
   npm run init-db
   ```
   This creates the admin user and sets up the database schema.

## Step 2: Set Up Environment Variables

### Local Development (.env.local)

Create a `.env.local` file in the root directory:

```env
VITE_MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/?appName=sunflix
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/?appName=sunflix
JWT_SECRET=your-secret-key-change-in-production
VITE_DB_NAME=sunflix
VITE_API_URL=http://localhost:3001
```

**Generate a JWT Secret:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Vercel Environment Variables

1. Go to your Vercel project dashboard
2. Navigate to "Settings" → "Environment Variables"
3. Add the following variables:

| Variable | Value | Environment |
|----------|-------|-------------|
| `VITE_MONGODB_URI` | Your MongoDB connection string | Production, Preview, Development |
| `MONGODB_URI` | Your MongoDB connection string (same as above) | Production, Preview, Development |
| `JWT_SECRET` | A strong random string (generate one) | Production, Preview, Development |
| `VITE_DB_NAME` | `sunflix` | Production, Preview, Development |
| `VITE_API_URL` | Leave empty (or use your Vercel domain) | Production, Preview, Development |

**Note:** For `VITE_API_URL`, you can leave it empty in production since the API routes are on the same domain. The code will automatically use relative paths.

## Step 3: Deploy to Vercel

### Option A: Deploy via Vercel CLI

1. Install Vercel CLI:
   ```bash
   npm i -g vercel
   ```

2. Login to Vercel:
   ```bash
   vercel login
   ```

3. Deploy:
   ```bash
   vercel
   ```

4. For production deployment:
   ```bash
   vercel --prod
   ```

### Option B: Deploy via GitHub

1. Push your code to GitHub
2. Go to Vercel dashboard
3. Click "Add New Project"
4. Import your GitHub repository
5. Configure:
   - **Framework Preset:** Other
   - **Build Command:** `npm run build`
   - **Output Directory:** `build`
   - **Install Command:** `npm install`
6. Add environment variables (from Step 2)
7. Click "Deploy"

## Step 4: Verify Deployment

After deployment, verify:

1. ✅ Frontend loads at your Vercel domain
2. ✅ Can navigate between pages
3. ✅ API endpoints respond (check `/api/videos`)
4. ✅ Admin login works (default: `admin@sunflix.com` / `admin123`)
5. ✅ Can view videos
6. ✅ No CORS errors in browser console

## Project Structure for Vercel

```
/
├── api/
│   └── index.js          # Vercel serverless function (all API routes)
├── src/
│   ├── api/
│   │   ├── models/       # MongoDB models
│   │   └── server.js     # Local development server
│   └── lib/
│       └── api-client.ts # Frontend API client
├── vercel.json           # Vercel configuration
└── package.json
```

## How It Works

1. **Frontend:** Built with Vite, served as static files from `/build`
2. **API Routes:** Handled by `/api/index.js` as Vercel serverless functions
3. **MongoDB:** Connected via connection pooling optimized for serverless
4. **Routing:** 
   - `/api/*` → Vercel serverless function
   - `/*` → Frontend SPA (index.html)

## Troubleshooting

### API Routes Not Working

- Check that `api/index.js` exists and exports the Express app
- Verify environment variables are set in Vercel
- Check Vercel function logs in the dashboard

### MongoDB Connection Errors

- Verify MongoDB Atlas allows connections from `0.0.0.0/0`
- Check connection string is correct (no extra spaces)
- Ensure database name is correct
- Check Vercel function logs for detailed error messages

### CORS Errors

- The API already includes CORS middleware
- If issues persist, check that `VITE_API_URL` is set correctly or left empty

### Build Failures

- Ensure all dependencies are in `package.json`
- Check Node.js version (Vercel uses 18.x by default)
- Review build logs in Vercel dashboard

## Default Admin Credentials

After running `npm run init-db`:
- **Email:** `admin@sunflix.com`
- **Password:** `admin123`

**⚠️ IMPORTANT:** Change the admin password immediately after first login!

## Security Checklist

Before going live:

- [ ] Changed admin password
- [ ] Generated strong JWT_SECRET
- [ ] Verified MongoDB IP whitelist
- [ ] Using HTTPS (automatic with Vercel)
- [ ] No sensitive data in git repository
- [ ] Environment variables set in Vercel (not in code)

## Performance Optimization

The deployment is optimized for Vercel:

1. **MongoDB Connection Pooling:** Uses cached connections for serverless functions
2. **Static Assets:** Cached with long TTL
3. **Serverless Functions:** Auto-scales based on traffic
4. **Memory:** Set to 1024MB for API functions (can be adjusted in vercel.json)

## Support

If you encounter issues:

1. Check Vercel deployment logs
2. Check browser console for errors
3. Verify MongoDB connection
4. Review environment variables

## Next Steps

After successful deployment:

1. Set up a custom domain (optional)
2. Configure analytics
3. Set up monitoring
4. Review and optimize performance

