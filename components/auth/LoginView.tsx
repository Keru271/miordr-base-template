'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { loginCustomer } from '@/lib/api/customer';

export default function LoginView() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await loginCustomer(email.trim(), password);
      const params =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
      const redirectTo = params?.get('redirect');
      router.push(redirectTo && redirectTo.startsWith('/') ? redirectTo : '/account');
      router.refresh();
    } catch (err: any) {
      setError(err?.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-bold mb-6 text-center" style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}>
        Sign In
      </h1>
      {error && (
        <div className="mb-4 px-4 py-2.5 rounded-lg text-xs font-semibold text-center border border-rose-500/40 bg-rose-500/10 text-rose-500">
          {error}
        </div>
      )}
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="px-4 py-3 rounded-lg text-sm outline-none w-full"
          style={{ border: '1px solid var(--sf-border)', color: 'var(--sf-text)', backgroundColor: 'var(--sf-bg)' }}
        />
        <input
          type="password"
          required
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="px-4 py-3 rounded-lg text-sm outline-none w-full"
          style={{ border: '1px solid var(--sf-border)', color: 'var(--sf-text)', backgroundColor: 'var(--sf-bg)' }}
        />
        <div className="text-right">
          <Link href="/auth/forgot-password" className="text-xs hover:underline" style={{ color: 'var(--sf-primary)' }}>
            Forgot password?
          </Link>
        </div>
        <button type="submit" disabled={loading} className="sf-btn-primary w-full disabled:opacity-60">
          {loading ? 'Signing In...' : 'Sign In'}
        </button>
      </form>
      <p className="text-sm text-center mt-4" style={{ color: 'var(--sf-text-muted)' }}>
        Don&apos;t have an account?{' '}
        <Link href="/auth/signup" style={{ color: 'var(--sf-primary)' }}>
          Sign Up
        </Link>
      </p>
    </div>
  );
}
