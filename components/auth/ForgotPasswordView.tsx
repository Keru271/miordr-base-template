'use client';
import Link from 'next/link';
import { useState } from 'react';
import {
  forgotPasswordCustomer,
  verifyOtpCustomer,
  resetPasswordCustomer,
} from '@/lib/api/customer';

export default function ForgotPasswordView() {
  const [step, setStep] = useState<'email' | 'otp' | 'reset' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await forgotPasswordCustomer(email.trim());
      setMessage(res.message);
      setStep('otp');
    } catch (err: any) {
      setError(err?.message || 'Failed to send verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await verifyOtpCustomer(email.trim(), otp.trim());
      setMessage(res.message);
      setStep('reset');
    } catch (err: any) {
      setError(err?.message || 'Invalid verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await resetPasswordCustomer(email.trim(), otp.trim(), newPassword);
      setMessage(res.message);
      setStep('done');
    } catch (err: any) {
      setError(err?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-bold mb-2 text-center" style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}>
        Reset Password
      </h1>
      <p className="text-sm text-center mb-6" style={{ color: 'var(--sf-text-muted)' }}>
        {step === 'email' && 'Enter your registered email to receive a verification code.'}
        {step === 'otp' && 'Enter the 6-digit verification code sent to your email.'}
        {step === 'reset' && 'Enter your new password.'}
        {step === 'done' && 'Your password has been updated.'}
      </p>

      {error && (
        <div className="mb-4 px-4 py-2.5 rounded-lg text-xs font-semibold text-center border border-rose-500/40 bg-rose-500/10 text-rose-500">
          {error}
        </div>
      )}

      {message && (
        <div className="mb-4 px-4 py-2.5 rounded-lg text-xs font-semibold text-center border border-emerald-500/40 bg-emerald-500/10 text-emerald-600">
          {message}
        </div>
      )}

      {step === 'email' && (
        <form className="flex flex-col gap-4" onSubmit={handleRequestOtp}>
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="px-4 py-3 rounded-lg text-sm outline-none"
            style={{ border: '1px solid var(--sf-border)', color: 'var(--sf-text)', backgroundColor: 'var(--sf-bg)' }}
          />
          <button type="submit" disabled={loading} className="sf-btn-primary w-full">
            {loading ? 'Sending Code...' : 'Send Verification Code'}
          </button>
        </form>
      )}

      {step === 'otp' && (
        <form className="flex flex-col gap-4" onSubmit={handleVerifyOtp}>
          <input
            type="text"
            required
            placeholder="6-digit OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            className="px-4 py-3 rounded-lg text-sm outline-none"
            style={{ border: '1px solid var(--sf-border)', color: 'var(--sf-text)', backgroundColor: 'var(--sf-bg)' }}
          />
          <button type="submit" disabled={loading} className="sf-btn-primary w-full">
            {loading ? 'Verifying...' : 'Verify Code'}
          </button>
        </form>
      )}

      {step === 'reset' && (
        <form className="flex flex-col gap-4" onSubmit={handleReset}>
          <input
            type="password"
            required
            minLength={6}
            placeholder="New Password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="px-4 py-3 rounded-lg text-sm outline-none"
            style={{ border: '1px solid var(--sf-border)', color: 'var(--sf-text)', backgroundColor: 'var(--sf-bg)' }}
          />
          <button type="submit" disabled={loading} className="sf-btn-primary w-full">
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      )}

      <p className="text-sm text-center mt-4" style={{ color: 'var(--sf-text-muted)' }}>
        <Link href="/auth/login" style={{ color: 'var(--sf-primary)' }}>
          Back to Sign In
        </Link>
      </p>
    </div>
  );
}
