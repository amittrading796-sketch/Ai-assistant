import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Cpu, Mail, Lock, User, ArrowRight, Github, Chrome } from 'lucide-react';
import { cn } from '../lib/utils';
import { 
  auth, 
  googleProvider, 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  updateProfile 
} from '../firebase';

interface AuthPageProps {
  onSuccess: () => void;
  onBack: () => void;
}

/**
 * AuthPage Component
 * Handles user authentication including Login, Signup, and Google OAuth.
 * Uses Firebase Authentication for secure user management.
 */
export const AuthPage: React.FC<AuthPageProps> = ({ onSuccess, onBack }) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Form state for controlled inputs
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');

  /**
   * Validates the form fields before submission.
   * Checks for empty fields and minimum password length.
   */
  const validateForm = () => {
    if (!email || !password) {
      setError("Email and password are required.");
      return false;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return false;
    }
    if (mode === 'signup' && !fullName) {
      setError("Full name is required for signup.");
      return false;
    }
    return true;
  };

  /**
   * Handles Email/Password authentication (Login or Signup).
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    setError(null);
    
    try {
      if (mode === 'login') {
        // Firebase Login
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        // Firebase Signup
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        // Update user profile with full name
        await updateProfile(userCredential.user, {
          displayName: fullName
        });
      }
      onSuccess();
    } catch (err: any) {
      console.error("Auth Error:", err);
      // Map Firebase error codes to user-friendly messages
      let message = "An error occurred during authentication.";
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        message = "Invalid email or password.";
      } else if (err.code === 'auth/email-already-in-use') {
        message = "This email is already registered.";
      } else if (err.code === 'auth/invalid-email') {
        message = "Please enter a valid email address.";
      } else if (err.code === 'auth/weak-password') {
        message = "Password is too weak.";
      } else if (err.code === 'auth/operation-not-allowed') {
        message = (
          <div className="flex flex-col gap-2">
            <p>Email/Password sign-in is not enabled in your Firebase Console.</p>
            <a 
              href="https://console.firebase.google.com/project/gen-lang-client-0779017403/authentication/providers" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-orange-500 underline hover:text-orange-400"
            >
              Click here to enable it now
            </a>
          </div>
        ) as any;
      }
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handles Google OAuth login.
   */
  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      onSuccess();
    } catch (err: any) {
      console.error("Google Login Error:", err);
      setError(err.message || "Failed to sign in with Google.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Atmosphere */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-orange-500/10 blur-[150px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-blue-500/5 blur-[150px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md relative z-10"
      >
        <button 
          onClick={onBack}
          className="mb-8 text-white/40 hover:text-white flex items-center gap-2 text-sm transition-colors group"
        >
          <ArrowRight className="w-4 h-4 rotate-180 group-hover:-translate-x-1 transition-transform" /> Back to Landing
        </button>

        <div className="bg-zinc-900/50 border border-white/10 p-10 rounded-[32px] backdrop-blur-2xl shadow-2xl">
          <div className="flex flex-col items-center mb-10">
            <div className="w-16 h-16 rounded-2xl bg-orange-500 flex items-center justify-center shadow-2xl shadow-orange-500/40 mb-6">
              <Cpu className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold tracking-tighter">
              {mode === 'login' ? 'WELCOME BACK' : 'CREATE ACCOUNT'}
            </h2>
            <p className="text-white/40 text-sm mt-2 text-center">
              {mode === 'login' ? 'Enter your credentials to access Neural Core' : 'Join the next generation of AI intelligence'}
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-xs text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <AnimatePresence mode="wait">
              {mode === 'signup' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-2"
                >
                  <label className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] ml-1">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                    <input 
                      required
                      type="text" 
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full bg-black/40 border border-white/10 rounded-2xl pl-12 pr-4 py-4 focus:outline-none focus:border-orange-500 transition-all" 
                      placeholder="John Doe" 
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-2">
              <label className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] ml-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                <input 
                  required
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-2xl pl-12 pr-4 py-4 focus:outline-none focus:border-orange-500 transition-all" 
                  placeholder="name@example.com" 
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center ml-1">
                <label className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em]">Password</label>
                {mode === 'login' && (
                  <button type="button" className="text-[10px] font-bold text-orange-500 uppercase tracking-[0.1em] hover:text-orange-400">Forgot?</button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                <input 
                  required
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-2xl pl-12 pr-4 py-4 focus:outline-none focus:border-orange-500 transition-all" 
                  placeholder="••••••••" 
                />
              </div>
            </div>

            <button 
              disabled={isLoading}
              className="w-full bg-orange-500 text-white py-4 rounded-2xl font-bold hover:bg-orange-600 transition-all shadow-xl shadow-orange-500/20 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 flex flex-col items-center gap-6">
            <div className="flex items-center gap-4 w-full">
              <div className="h-px bg-white/5 flex-1" />
              <span className="text-[10px] font-bold text-white/20 uppercase tracking-widest">Or continue with</span>
              <div className="h-px bg-white/5 flex-1" />
            </div>

            <div className="flex gap-4 w-full">
              <button className="flex-1 bg-white/5 border border-white/10 py-3 rounded-xl flex items-center justify-center hover:bg-white/10 transition-colors">
                <Github className="w-5 h-5" />
              </button>
              <button 
                onClick={handleGoogleLogin}
                disabled={isLoading}
                className="flex-1 bg-white/5 border border-white/10 py-3 rounded-xl flex items-center justify-center hover:bg-white/10 transition-colors disabled:opacity-50"
              >
                <Chrome className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-white/40">
              {mode === 'login' ? "Don't have an account?" : "Already have an account?"}
              <button 
                onClick={() => {
                  setMode(mode === 'login' ? 'signup' : 'login');
                  setError(null);
                }}
                className="ml-2 text-orange-500 font-bold hover:text-orange-400"
              >
                {mode === 'login' ? 'Sign Up' : 'Sign In'}
              </button>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
