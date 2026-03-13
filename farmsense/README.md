# FarmSense AI

A smart crop advisory platform for Indian farmers.

## Prerequisites
- Node.js (v18+)
- Firebase CLI (`npm install -g firebase-tools`)

## Local Setup

### 1. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### 2. Cloud Functions Setup
```bash
cd functions
npm install
```

### 3. Environment Variables
Copy `.env.example` to `frontend/.env` and replace the placeholder values with your Firebase config keys.
To run the AI functions locally with the emulator, you will also need the API keys set in the Firebase emulator or environment.

### 4. Running Firebase Emulators (Optional but recommended for testing functions)
```bash
firebase emulators:start
```
