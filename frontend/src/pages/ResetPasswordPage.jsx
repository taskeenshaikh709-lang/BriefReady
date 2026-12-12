import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { briefReadyApi, extractErrorMessage } from '../services/api';

export default function ResetPasswordPage({ showToast }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!token.trim()) {
      setError('Reset token is required.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await briefReadyApi.resetPassword({
        token: token.trim(),
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      showToast?.(res.message || 'Password reset successfully.', 'success');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="[SET NEW PASSWORD]"
      title="Reset Password"
      subtitle="Enter your reset token and choose a new password."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="reset-token" className="block text-sm font-medium text-[#171717]">
            Reset Token
          </label>
          <input
            id="reset-token"
            type="text"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste reset token"
            className="mt-1.5 w-full rounded-xl border border-[#E0E0DE] bg-[#FAFAFA] px-4 py-2.5 font-mono text-sm text-[#171717] placeholder-[#888888] focus:border-[#111111] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="reset-new-pw" className="block text-sm font-medium text-[#171717]">
            New Password
          </label>
          <input
            id="reset-new-pw"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            className="mt-1.5 w-full rounded-xl border border-[#E0E0DE] bg-[#FAFAFA] px-4 py-2.5 text-sm text-[#171717] placeholder-[#888888] focus:border-[#111111] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="reset-confirm-pw" className="block text-sm font-medium text-[#171717]">
            Confirm New Password
          </label>
          <input
            id="reset-confirm-pw"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
            className="mt-1.5 w-full rounded-xl border border-[#E0E0DE] bg-[#FAFAFA] px-4 py-2.5 text-sm text-[#171717] placeholder-[#888888] focus:border-[#111111] focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#2A2A2A] disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Update Password
        </button>

        <p className="text-center text-sm text-[#525252]">
          <Link to="/login" className="font-medium text-[#171717] underline-offset-4 hover:underline">
            Back to Sign In
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
