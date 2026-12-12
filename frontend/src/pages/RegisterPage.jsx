import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../services/api';

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: '', color: 'bg-neutral-200' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, label: 'Weak — add uppercase, numbers, or symbols', color: 'bg-rose-500' };
  if (score === 2) return { score: 2, label: 'Fair — add numbers or symbols', color: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Good password strength', color: 'bg-neutral-700' };
  return { score: 4, label: 'Strong password', color: 'bg-emerald-600' };
}

export default function RegisterPage({ showToast }) {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !username.trim() || !email.trim() || !password) {
      setError('All fields are required.');
      return;
    }
    if (!/^[a-zA-Z0-9_-]{3,40}$/.test(username.trim())) {
      setError('Username must be 3–40 characters (letters, numbers, _ or -).');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        full_name: fullName.trim(),
        username: username.trim().toLowerCase(),
        email: email.trim().toLowerCase(),
        password,
        confirm_password: confirmPassword,
      });
      showToast?.('Account created! Welcome to BriefReady.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to register account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="[CREATE ACCOUNT]"
      title="Join BriefReady"
      subtitle="Create your individual workspace to analyse client requests and generate briefs."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="reg-fullname" className="block text-sm font-medium text-[#171717]">
              Full Name
            </label>
            <input
              id="reg-fullname"
              name="full_name"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Alex Rivera"
              className="mt-1.5 w-full rounded-xl border border-[#E0E0DE] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#171717] placeholder-[#888888] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-username" className="block text-sm font-medium text-[#171717]">
              Username
            </label>
            <input
              id="reg-username"
              name="username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="alex_rivera"
              className="mt-1.5 w-full rounded-xl border border-[#E0E0DE] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#171717] placeholder-[#888888] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-email" className="block text-sm font-medium text-[#171717]">
            Email Address
          </label>
          <input
            id="reg-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="mt-1.5 w-full rounded-xl border border-[#E0E0DE] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#171717] placeholder-[#888888] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="reg-password" className="block text-sm font-medium text-[#171717]">
            Password <span className="text-xs font-normal text-[#777777]">(min 8 characters)</span>
          </label>
          <div className="relative mt-1.5">
            <input
              id="reg-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="w-full rounded-xl border border-[#E0E0DE] bg-[#FAFAFA] px-3.5 py-2.5 pr-11 text-sm text-[#171717] placeholder-[#888888] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3.5 top-3 text-[#777777] hover:text-[#171717]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {password && (
            <div className="mt-2">
              <div className="flex gap-1.5">
                {[1, 2, 3, 4].map((step) => (
                  <div
                    key={step}
                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                      strength.score >= step ? strength.color : 'bg-[#E8E8E8]'
                    }`}
                  />
                ))}
              </div>
              <p className="mt-1 text-xs text-[#525252]">{strength.label}</p>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="reg-confirm-password" className="block text-sm font-medium text-[#171717]">
            Confirm Password
          </label>
          <input
            id="reg-confirm-password"
            name="confirm_password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your password"
            className="mt-1.5 w-full rounded-xl border border-[#E0E0DE] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#171717] placeholder-[#888888] transition-colors focus:border-[#111111] focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#2A2A2A] disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Create Account
        </button>

        <p className="pt-1 text-center text-sm text-[#525252]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#171717] underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
