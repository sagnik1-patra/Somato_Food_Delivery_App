'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { Mail, Lock, Loader2, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  const { login, error: authError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 px-4 transition-colors duration-200">
      <div className="w-full max-w-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-xl p-8 animate-slide-up">
        
        {/* Branding Logo */}
        <div className="text-center mb-8">
          <Link href="/">
            <span className="text-red-600 dark:text-red-500 font-black text-4xl tracking-tighter">
              Somato<span className="text-slate-800 dark:text-white">.</span>
            </span>
          </Link>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-2">
            Sign in to discover gourmet meals near you
          </p>
        </div>

        {/* Action Error Alerts */}
        {(error || authError) && (
          <div className="bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 text-sm p-4 rounded-xl border border-red-200 dark:border-red-900/50 mb-6 font-medium">
            {error || authError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email input */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider pl-1">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Mail size={18} />
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@somato.com"
                className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all"
                required
              />
            </div>
          </div>

          {/* Password Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider pl-1">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Lock size={18} />
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all"
                required
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-hover disabled:bg-slate-400 text-white font-bold py-3.5 px-4 rounded-2xl shadow-lg shadow-red-500/25 active:scale-98 transition-all duration-200"
          >
            {loading ? (
              <Loader2 className="animate-spin" size={20} />
            ) : (
              <>
                Sign In
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        {/* Demo Credentials Box */}
        <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700/80">
          <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2.5 text-center">
            Demo Credentials (Password: password123)
          </p>
          <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500 dark:text-slate-400 font-medium">
            <div className="bg-slate-100 dark:bg-slate-900/40 p-2 rounded-xl">
              <span className="font-bold text-red-500">Customer:</span>
              <p>customer@somato.com</p>
            </div>
            <div className="bg-slate-100 dark:bg-slate-900/40 p-2 rounded-xl">
              <span className="font-bold text-red-500">Merchant:</span>
              <p>restaurant@somato.com</p>
            </div>
            <div className="bg-slate-100 dark:bg-slate-900/40 p-2 rounded-xl">
              <span className="font-bold text-red-500">Delivery:</span>
              <p>delivery@somato.com</p>
            </div>
            <div className="bg-slate-100 dark:bg-slate-900/40 p-2 rounded-xl">
              <span className="font-bold text-red-500">Admin:</span>
              <p>admin@somato.com</p>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-6">
          Don't have an account?{' '}
          <Link href="/register" className="text-brand font-bold hover:underline">
            Register here
          </Link>
        </p>

      </div>
    </div>
  );
}
