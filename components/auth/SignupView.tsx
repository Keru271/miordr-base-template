'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { registerCustomer } from '@/lib/api/customer';

export default function SignupView() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await registerCustomer({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      router.push('/account');
      router.refresh();
    } catch (err: any) {
      setError(err?.message || 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-bold mb-6 text-center" style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}>
        Create Account
      </h1>
      {error && (
        <div className="mb-4 px-4 py-2.5 rounded-lg text-xs font-semibold text-center border border-rose-500/40 bg-rose-500/10 text-rose-500">
          {error}
        </div>
      )}
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <input
          type="text"
          required
          placeholder="Full Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="px-4 py-3 rounded-lg text-sm outline-none"
          style={{ border: '1px solid var(--sf-border)', color: 'var(--sf-text)', backgroundColor: 'var(--sf-bg)' }}
        />
        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="px-4 py-3 rounded-lg text-sm outline-none"
          style={{ border: '1px solid var(--sf-border)', color: 'var(--sf-text)', backgroundColor: 'var(--sf-bg)' }}
        />
        <input
          type="password"
          required
          minLength={6}
          placeholder="Password (min 6 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="px-4 py-3 rounded-lg text-sm outline-none"
          style={{ border: '1px solid var(--sf-border)', color: 'var(--sf-text)', backgroundColor: 'var(--sf-bg)' }}
        />
        <button type="submit" disabled={loading} className="sf-btn-primary w-full disabled:opacity-60">
          {loading ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>
      <p className="text-sm text-center mt-4" style={{ color: 'var(--sf-text-muted)' }}>
        Already have an account?{' '}
        <Link href="/auth/login" style={{ color: 'var(--sf-primary)' }}>
          Sign In
        </Link>
      </p>
    </div>
  );
}
