import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../services/api';

export default function LoginPage({ showToast }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your username or email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await login({ identifier: identifier.trim(), password, remember_me: rememberMe });
      showToast?.('Welcome back to BriefReady.', 'success');
      navigate(from, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="[WELCOME BACK]"
      title="Sign in to BriefReady"
      subtitle="Access your requirement analyses, AI workspace, and project briefs."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="login-identifier"
            className="block text-sm font-medium text-[#171717]"
          >
            Username or Email Address
          </label>
          <input
            id="login-identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Enter your username or email"
            className="mt-2 w-full rounded-xl border border-[#E0E0DE] bg-[#FAFAFA] px-4 py-3 text-sm text-[#171717] placeholder-[#888888] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-sm font-medium text-[#171717]"
          >
            Password
          </label>
          <div className="relative mt-2">
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-[#E0E0DE] bg-[#FAFAFA] px-4 py-3 pr-11 text-sm text-[#171717] placeholder-[#888888] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3.5 top-3.5 text-[#777777] hover:text-[#171717]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-sm">
          <label className="inline-flex cursor-pointer items-center gap-2 text-[#525252]">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-[#CCCCCC] text-[#111111] focus:ring-[#111111]"
            />
            Remember me
          </label>
          <Link
            to="/forgot-password"
            className="font-medium text-[#171717] underline-offset-4 hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#2A2A2A] disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Sign In
        </button>

        <p className="pt-1 text-center text-sm text-[#525252]">
          New to BriefReady?{' '}
          <Link to="/register" className="font-semibold text-[#171717] underline-offset-4 hover:underline">
            Create Account
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
