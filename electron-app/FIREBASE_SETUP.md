# Firebase Setup for Electron App

## Installation

First, install firebase-admin:

```bash
npm install firebase-admin
```

## Firebase Admin Service Account Setup

1. **Go to Firebase Console**: https://console.firebase.google.com/
2. **Select your project**
3. **Click the gear icon ⚙️** next to "Project Overview" → **Project Settings**
4. **Navigate to "Service Accounts" tab**
5. **Click "Generate new private key"**
6. **Download the JSON file** (keep it secure!)

## Configure firebaseConfig.js

Replace the contents of `firebaseConfig.js` with your service account JSON:

```javascript
// Option 1: Direct service account object
const serviceAccount = {
  "type": "service_account",
  "project_id": "your-project-id",
  "private_key_id": "your-private-key-id",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com",
  "client_id": "your-client-id",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/..."
};

module.exports = serviceAccount;
```

**OR**

```javascript
// Option 2: Load from downloaded JSON file
const serviceAccount = require('./path-to-your-service-account-key.json');
module.exports = serviceAccount;
```

## Security Notes

⚠️ **NEVER commit service account keys to git!**

Add to your `.gitignore`:
```
firebaseConfig.js
*-service-account-key.json
serviceAccountKey.json
```

## How It Works

The electron app will now:
1. Search all users' tickets in Firebase
2. Generate backup codes for each ticket
3. Match the entered code with the correct ticket
4. Return ticket details for printing

The backup code is generated from the ticket ID using the same hash function as the React app, ensuring consistency.
