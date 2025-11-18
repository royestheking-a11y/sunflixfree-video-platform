# Vercel Deployment Checklist

## ✅ Pre-Deployment Checklist

### 1. Code Preparation
- [x] All API routes implemented in `api/index.js`
- [x] MongoDB connection optimized for serverless
- [x] Frontend API client configured for production
- [x] Vercel configuration file (`vercel.json`) set up
- [x] Environment variables documented

### 2. MongoDB Setup
- [ ] MongoDB Atlas cluster created
- [ ] Connection string obtained
- [ ] Network access configured (allow `0.0.0.0/0` for Vercel)
- [ ] Database initialized locally (`npm run init-db`)
- [ ] Admin user created (default: `admin@sunflix.com` / `admin123`)

### 3. Environment Variables
Set these in Vercel Dashboard → Settings → Environment Variables:

- [ ] `VITE_MONGODB_URI` - MongoDB connection string
- [ ] `MONGODB_URI` - Same as above (for API functions)
- [ ] `JWT_SECRET` - Strong random string (generate with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
- [ ] `VITE_DB_NAME` - `sunflix`
- [ ] `VITE_API_URL` - Leave empty (or use your Vercel domain)

### 4. Security
- [ ] Changed default admin password
- [ ] Generated new JWT_SECRET
- [ ] Verified no sensitive data in code
- [ ] `.env.local` file not committed to git
- [ ] MongoDB credentials secured

### 5. Testing
- [ ] Local development works (`npm run dev:full`)
- [ ] API endpoints respond correctly
- [ ] Authentication works (login/signup)
- [ ] Admin panel accessible
- [ ] Video upload/viewing works
- [ ] Comments system works
- [ ] User profiles work

## 🚀 Deployment Steps

1. **Push to GitHub** (if using GitHub integration)
   ```bash
   git add .
   git commit -m "Prepare for Vercel deployment"
   git push
   ```

2. **Deploy via Vercel CLI**
   ```bash
   npm i -g vercel
   vercel login
   vercel
   vercel --prod
   ```

3. **Or Deploy via Vercel Dashboard**
   - Go to https://vercel.com
   - Click "Add New Project"
   - Import your repository
   - Configure build settings
   - Add environment variables
   - Deploy

## ✅ Post-Deployment Verification

After deployment, test:

- [ ] Frontend loads at Vercel domain
- [ ] Can navigate between pages
- [ ] API endpoints work (`/api/videos`, `/api/auth/login`)
- [ ] Admin login works
- [ ] Can view videos
- [ ] Can add comments
- [ ] User registration works
- [ ] No CORS errors in console
- [ ] No 404 errors for API routes
- [ ] MongoDB connection successful (check Vercel logs)

## 🔧 Troubleshooting

### API Routes Return 404
- Check `vercel.json` rewrites configuration
- Verify `api/index.js` exists and exports Express app
- Check Vercel function logs

### MongoDB Connection Errors
- Verify connection string is correct
- Check MongoDB Atlas network access (allow `0.0.0.0/0`)
- Verify environment variables are set in Vercel
- Check Vercel function logs for detailed errors

### CORS Errors
- API already includes CORS middleware
- Verify `VITE_API_URL` is set correctly or left empty
- Check browser console for specific CORS errors

### Build Failures
- Check Node.js version (Vercel uses 18.x)
- Verify all dependencies in `package.json`
- Review build logs in Vercel dashboard

## 📝 Important Notes

1. **API Routes**: All API routes are handled by `/api/index.js` as Vercel serverless functions
2. **MongoDB Connection**: Uses connection pooling optimized for serverless
3. **Frontend**: Built static files served from `/build` directory
4. **Environment Variables**: Must be set in Vercel dashboard (not in code)
5. **Default Admin**: Change password immediately after first login!

## 🔗 Quick Links

- Vercel Dashboard: https://vercel.com/dashboard
- MongoDB Atlas: https://www.mongodb.com/cloud/atlas
- Project Documentation: See `VERCEL_DEPLOYMENT.md`

## 📞 Support

If you encounter issues:
1. Check Vercel deployment logs
2. Check browser console for errors
3. Verify MongoDB connection
4. Review environment variables
5. Check `VERCEL_DEPLOYMENT.md` for detailed guide

