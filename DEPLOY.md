# Deployment Guide for VbuildU

## Deploy to Render.com

### Option 1: One-Click Deploy
[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Sai-2211/Hack-the-gap-hackathon)

### Option 2: Manual Deployment

1. **Sign up/Login to Render.com**
   - Visit [render.com](https://render.com)
   - Create a free account or log in

2. **Create New Static Site**
   - Click "New +" → "Static Site"
   - Connect your GitHub account
   - Select repository: `Hack-the-gap-hackathon`
   - Branch: `main`

3. **Configuration Settings**
   ```
   Name: vbuildu
   Branch: main
   Build Command: npm run build
   Publish Directory: .
   Auto-Deploy: Yes
   ```

4. **Deploy**
   - Click "Create Static Site"
   - Wait for deployment to complete (usually 1-2 minutes)

## Deployment Features

✅ **Automatic Deploys**: Updates automatically on every push to main branch
✅ **SPA Routing**: Configured with `_redirects` file for hash-based routing
✅ **Security Headers**: X-Frame-Options, Content-Type protection
✅ **Free Hosting**: Static sites are free on Render.com
✅ **Custom Domain**: Support for custom domains (paid plans)
✅ **SSL Certificate**: Automatic HTTPS encryption

## Post-Deployment

After deployment, your VbuildU application will be available at:
`https://[your-app-name].onrender.com`

### Test Your Deployment
1. Visit the deployed URL
2. Test login with:
   - Username: `demo`
   - Password: `Password123!`
3. Navigate through dashboard and subject pages
4. Test progress tracking functionality

### Troubleshooting

**Build Failed?**
- Check the build logs in Render dashboard
- Ensure all files are committed and pushed to GitHub

**404 Errors on Page Refresh?**
- The `_redirects` file should handle this automatically
- Verify the file exists in your repository root

**Features Not Working?**
- Check browser console for JavaScript errors
- Verify localStorage is enabled in browser

## Environment Variables (if needed)

Currently, VbuildU runs entirely client-side and doesn't require environment variables. If you add backend features later:

1. Go to your service in Render dashboard
2. Navigate to "Environment" tab
3. Add key-value pairs as needed

## Custom Domain Setup

To use your own domain:
1. Upgrade to a paid Render plan
2. Add custom domain in service settings
3. Update DNS records as instructed by Render
