import React, { useState } from 'react';
import { useTranslation } from '../context/LangContext';
import { auth } from '../firebase/config';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';

export default function Login() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      console.error("Auth error:", err);
      // Clean up firebase error messages for users
      let message = err.message || 'Authentication failed. Please try again.';
      if (err.code === 'auth/email-already-in-use') message = 'This email is already registered. Please sign in.';
      if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') message = 'Invalid email or password.';
      setError(message);
    }
    setLoading(false);
  };

  const handleGoogleAuth = async () => {
    setError('');
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error("Google auth error:", err);
      if (err.code !== 'auth/popup-closed-by-user') {
        setError('Google sign-in failed. Please try again.');
      }
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 animate-fade-in">
      <div className="bg-white p-6 md:p-8 rounded-2xl shadow-soft border border-leaf/10 max-w-sm w-full">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-br from-leaf to-sprout text-white rounded-2xl shadow-lg mx-auto flex items-center justify-center text-3xl mb-4">
            🌾
          </div>
          <h2 className="font-display text-2xl font-bold text-soil">{isSignUp ? 'Create Account' : t('auth.loginTitle')}</h2>
          <p className="text-sm text-bark mt-1">FarmSense AI Platform</p>
        </div>

        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-4 border border-red-100">{error}</div>}

        <form onSubmit={handleEmailAuth} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-bark mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              className="block w-full px-4 py-3 rounded-lg border border-leaf/20 bg-fog focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none transition-all text-[0.95rem]"
              placeholder="farmer@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-bark mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              minLength="6"
              className="block w-full px-4 py-3 rounded-lg border border-leaf/20 bg-fog focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none transition-all text-[0.95rem]"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={loading || !email || password.length < 6}
            className="w-full bg-leaf hover:bg-sprout text-white font-medium py-3.5 px-4 rounded-xl shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all mt-2"
          >
            {loading ? t('common.loading') : (isSignUp ? 'Sign Up' : 'Sign In')}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <div className="flex-1 h-px bg-leaf/10"></div>
          <span className="text-xs uppercase font-medium text-bark/60 tracking-wider">OR</span>
          <div className="flex-1 h-px bg-leaf/10"></div>
        </div>

        <button
          type="button"
          onClick={handleGoogleAuth}
          disabled={loading}
          className="w-full bg-white border border-leaf/20 hover:bg-fog text-soil font-medium py-3.5 px-4 rounded-xl shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-3"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Continue with Google
        </button>

        <p className="mt-6 text-center text-sm text-bark">
          {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
          <button 
            type="button" 
            onClick={() => { setIsSignUp(!isSignUp); setError(''); }} 
            className="text-leaf font-bold hover:underline"
          >
            {isSignUp ? 'Sign In' : 'Sign Up'}
          </button>
        </p>
      </div>
    </div>
  );
}
