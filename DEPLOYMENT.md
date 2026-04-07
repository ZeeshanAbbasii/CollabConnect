# CollabConnect Deployment Guide

## Free Hosting Setup

### Step 1: MongoDB Atlas Setup
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create free account
3. Create new cluster (free tier)
4. Create database user
5. Get connection string
6. Add your IP to whitelist (0.0.0.0/0 for cloud access)

### Step 2: Backend Deployment (Render.com)
1. Go to [Render](https://render.com)
2. Create free account
3. Click "New" -> "Web Service"
4. Connect your GitHub repository
5. Configure:
   - **Name**: collabconnect-api
   - **Root Directory**: server
   - **Runtime**: Node
   - **Build Command**: npm install
   - **Start Command**: npm start
   - **Branch**: main
6. Add Environment Variables:
   - `PORT=5001`
   - `MONGO_URI=your_mongodb_atlas_connection_string`
   - `JWT_SECRET=your_secure_32_char_secret`
   - `CLIENT_URL=https://your-app-name.vercel.app`
7. Click "Create Web Service"
8. Wait for deployment (2-3 minutes)
9. Copy your backend URL: `https://your-app-name.onrender.com`

### Step 3: Frontend Deployment (Vercel)
1. Go to [Vercel](https://vercel.com)
2. Create free account with GitHub
3. Click "New Project"
4. Import your GitHub repository
5. Configure:
   - **Framework Preset**: Create React App
   - **Root Directory**: client
   - **Build Command**: npm run build
   - **Output Directory**: build
6. Add Environment Variables:
   - `REACT_APP_API_URL=https://your-app-name.onrender.com`
   - `REACT_APP_SOCKET_URL=https://your-app-name.onrender.com`
7. Click "Deploy"
8. Wait for deployment (1-2 minutes)
9. Copy your frontend URL: `https://your-app-name.vercel.app`

### Step 4: Update Backend CORS
In your deployed backend, update the CLIENT_URL environment variable to match your Vercel URL.

### Step 5: Test Your Live App
1. Visit your Vercel URL
2. Register a new account
3. Test messaging functionality
4. Verify real-time features work

## Important Notes

### Free Tier Limitations
- **Render**: Sleeps after 15 minutes of inactivity (wakes up on next request)
- **Vercel**: No limitations for personal projects
- **MongoDB Atlas**: 512MB storage, perfect for portfolio projects

### Troubleshooting
- If Socket.IO doesn't work, check CORS settings
- If uploads fail, ensure file permissions are correct
- If app sleeps, first request may take 30 seconds to wake up

### Next Steps
- Add custom domain (free on Vercel)
- Set up monitoring (Uptime Robot free)
- Add analytics (Google Analytics)
- Consider upgrading to paid tiers for production use

## Your Live URLs
- Frontend: https://your-app-name.vercel.app
- Backend: https://your-app-name.onrender.com
- Repository: https://github.com/ZeeshanAbbasii/CollabConnect
