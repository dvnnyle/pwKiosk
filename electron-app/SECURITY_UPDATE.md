# Security Update: Backend API Architecture

## ✅ Changes Made

### Backend (Secure)
- Created `/api/tickets/search` endpoint in [backend/routes/tickets.js](../backend/routes/tickets.js)
- Created `/api/tickets/mark-printed` endpoint
- Firebase Admin SDK stays on backend only
- Credentials protected in backend `.env` file

### Electron App (Public)
- **Removed**: `firebase-admin` dependency
- **Removed**: `serviceAccountKey.json` from build
- **Removed**: `firebaseConfig.js` from build
- **Added**: `axios` for HTTP requests
- **Updated**: All Firebase calls replaced with API calls to backend

## 🔒 Security Benefits

**Before:**
- ❌ Service account credentials bundled in app
- ❌ Anyone could extract and get full Firebase access
- ❌ Complete database control exposed

**After:**
- ✅ Credentials only on backend server
- ✅ Electron app calls controlled API endpoints
- ✅ Backend validates all requests
- ✅ No direct Firebase access from client

## 📋 Setup Instructions

### 1. Backend Setup
```bash
cd backend
npm install
# Make sure .env has Firebase credentials
npm start
```

Backend runs on `http://localhost:3000` by default.

### 2. Electron App Setup
```bash
cd electron-app
npm install
# Configure backend URL in .env
npm run build
```

### 3. Environment Variables

**Backend `.env` (KEEP SECURE):**
```env
FIREBASE_TYPE=service_account
FIREBASE_PROJECT_ID=playworldapp-4d326
FIREBASE_PRIVATE_KEY=...
FIREBASE_CLIENT_EMAIL=...
# ... other Firebase credentials
```

**Electron App `.env`:**
```env
BACKEND_API_URL=http://localhost:3000
# Change to production URL when deployed: https://your-api.com
```

### 4. Production Deployment

1. **Deploy Backend** to a secure server (Render, Railway, etc.)
2. **Update** `BACKEND_API_URL` in Electron app `.env` to production URL
3. **Rebuild** Electron app: `npm run build`
4. **Distribute** the new installer

## 🔧 API Endpoints

### POST /api/tickets/search
Search for tickets by backup code.

**Request:**
```json
{
  "backupCode": "123456"
}
```

**Response:**
```json
{
  "success": true,
  "tickets": [
    {
      "id": "...",
      "name": "...",
      "customerName": "...",
      "ticketDocRef": "users/xxx/newOrders/yyy/myTickets/zzz"
    }
  ]
}
```

### POST /api/tickets/mark-printed
Mark a ticket as printed.

**Request:**
```json
{
  "ticketDocRef": "users/xxx/newOrders/yyy/myTickets/zzz"
}
```

**Response:**
```json
{
  "success": true
}
```

## ⚠️ Important Notes

1. **Backend must be running** for Electron app to work
2. **Update production URL** before distributing to end users
3. **Keep backend `.env` secure** - never commit to Git
4. **Service account is only on backend** - never in Electron app

## 🚀 Next Steps

- [ ] Deploy backend to production
- [ ] Update `BACKEND_API_URL` for production
- [ ] Add authentication/API keys if needed
- [ ] Monitor backend logs for errors
- [ ] Set up HTTPS for production backend
