import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { briefReadyApi, extractErrorMessage } from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    if (!email.trim()) {
      setError('Please enter your account email address.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await briefReadyApi.forgotPassword({ email: email.trim() });
      setResult(res);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="[ACCOUNT RECOVERY]"
      title="Forgot Password"
      subtitle="Enter your account email to request a password reset token."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        {result && (
          <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <p className="font-medium">{result.message}</p>
            {result.dev_reset_token && (
              <div className="rounded-lg bg-white p-2.5 font-mono text-xs break-all text-[#171717]">
                Local dev reset token: {result.dev_reset_token}
              </div>
            )}
            <Link
              to={
                result.dev_reset_token
                  ? `/reset-password?token=${encodeURIComponent(result.dev_reset_token)}`
                  : '/reset-password'
              }
              className="inline-block font-semibold text-[#171717] underline underline-offset-4"
            >
              Proceed to Reset Password →
            </Link>
          </div>
        )}

        <div>
          <label htmlFor="forgot-email" className="block text-sm font-medium text-[#171717]">
            Account Email
          </label>
          <input
            id="forgot-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="mt-2 w-full rounded-xl border border-[#E0E0DE] bg-[#FAFAFA] px-4 py-3 text-sm text-[#171717] placeholder-[#888888] focus:border-[#111111] focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#2A2A2A] disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Request Reset Token
        </button>

        <div className="flex justify-between text-sm text-[#525252]">
          <Link to="/login" className="font-medium text-[#171717] underline-offset-4 hover:underline">
            Back to Sign In
          </Link>
          <Link to="/reset-password" className="font-medium hover:underline">
            Already have a token?
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}
