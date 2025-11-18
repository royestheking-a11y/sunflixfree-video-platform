# 🔧 Vercel Environment Variables Setup - FIXED

## ⚠️ **CRITICAL ISSUE FOUND AND FIXED**

The problem was that **VITE_ prefixed environment variables are NOT available in Vercel serverless functions** at runtime. They are only available during the frontend build process.

## ✅ **SOLUTION**

You need to set **BOTH** types of environment variables in Vercel:

### 1. **For Serverless Functions (API)** - NO VITE_ prefix
These are used by `api/index.js` at runtime:
```
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/sunflix?appName=sunflix
JWT_SECRET=your-secret-key-here
DB_NAME=sunflix
```

### 2. **For Frontend Build** - WITH VITE_ prefix
These are used during the build process for the frontend:
```
VITE_MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/sunflix?appName=sunflix
VITE_DB_NAME=sunflix
VITE_API_URL=<leave-empty-or-your-vercel-domain>
```

---

## 📋 **STEP-BY-STEP SETUP IN VERCEL**

### Step 1: Go to Vercel Dashboard
1. Go to https://vercel.com/dashboard
2. Select your project
3. Go to **Settings** → **Environment Variables**

### Step 2: Add Environment Variables

Add these variables for **Production**, **Preview**, and **Development**:

#### **Required Variables:**

1. **MONGODB_URI** (for API/serverless functions)
   - Key: `MONGODB_URI`
   - Value: `mongodb+srv://user:pass@cluster.mongodb.net/sunflix?appName=sunflix`
   - Environments: ✅ Production, ✅ Preview, ✅ Development

2. **VITE_MONGODB_URI** (for frontend build)
   - Key: `VITE_MONGODB_URI`
   - Value: `mongodb+srv://user:pass@cluster.mongodb.net/sunflix?appName=sunflix`
   - Environments: ✅ Production, ✅ Preview, ✅ Development

3. **JWT_SECRET**
   - Key: `JWT_SECRET`
   - Value: `<generate-strong-random-string>`
   - Environments: ✅ Production, ✅ Preview, ✅ Development
   - Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

4. **DB_NAME** (optional, defaults to 'sunflix')
   - Key: `DB_NAME`
   - Value: `sunflix`
   - Environments: ✅ Production, ✅ Preview, ✅ Development

5. **VITE_DB_NAME** (optional, defaults to 'sunflix')
   - Key: `VITE_DB_NAME`
   - Value: `sunflix`
   - Environments: ✅ Production, ✅ Preview, ✅ Development

6. **VITE_API_URL** (optional - leave empty for same-domain API)
   - Key: `VITE_API_URL`
   - Value: `<leave-empty>`
   - Environments: ✅ Production, ✅ Preview, ✅ Development

---

## 🔄 **AFTER ADDING VARIABLES**

1. **Redeploy your project:**
   - Go to **Deployments** tab
   - Click the **3 dots** (⋯) on the latest deployment
   - Click **Redeploy**
   - Or push a new commit to trigger redeploy

2. **Check the logs:**
   - Go to **Deployments** → Click on the deployment
   - Click **Functions** tab
   - Click on any API route (e.g., `/api/videos`)
   - Check the logs for:
     - "Environment check:" - should show `hasMongoURI: true`
     - "Connected to MongoDB" - should appear on first request

---

## 🐛 **TROUBLESHOOTING**

### If data still not showing:

1. **Check Vercel Function Logs:**
   - Go to Vercel Dashboard → Your Project → Deployments
   - Click on latest deployment → Functions tab
   - Click on `/api/videos` or any API route
   - Check logs for errors

2. **Test API directly:**
   - Visit: `https://your-project.vercel.app/api/videos`
   - Should return JSON data or error message
   - If you see "Database connection failed", check MONGODB_URI variable

3. **Verify MongoDB Connection:**
   - Check MongoDB Atlas → Network Access
   - Ensure `0.0.0.0/0` is allowed (for Vercel servers)
   - Check connection string is correct

4. **Check Browser Console:**
   - Open browser DevTools (F12)
   - Go to Console tab
   - Look for API errors
   - Go to Network tab
   - Check if `/api/videos` returns 200 or error

---

## ✅ **VERIFICATION CHECKLIST**

After redeploying, verify:

- [ ] Environment variables added in Vercel dashboard
- [ ] Both `MONGODB_URI` and `VITE_MONGODB_URI` are set
- [ ] Project redeployed after adding variables
- [ ] Vercel function logs show "Connected to MongoDB"
- [ ] API endpoint `/api/videos` returns data (test in browser)
- [ ] Frontend loads and shows data
- [ ] No errors in browser console

---

## 📝 **QUICK REFERENCE**

**For Serverless Functions (Runtime):**
- ✅ `MONGODB_URI` (NO VITE_ prefix)
- ✅ `JWT_SECRET`
- ✅ `DB_NAME`

**For Frontend Build:**
- ✅ `VITE_MONGODB_URI` (WITH VITE_ prefix)
- ✅ `VITE_DB_NAME`
- ✅ `VITE_API_URL` (optional)

**Both need the same MongoDB connection string!**

---

## 🎯 **SUMMARY**

The fix ensures:
1. ✅ API uses `MONGODB_URI` (available at runtime)
2. ✅ Frontend can use `VITE_MONGODB_URI` (available at build time)
3. ✅ Better error messages for debugging
4. ✅ Environment status logging

**After adding the environment variables and redeploying, your data should appear!**

