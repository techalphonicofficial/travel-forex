'use client';

import { useEffect, useRef, useState } from 'react';

/*
 * Email OTP step used by login and signup.
 * challenge: { challengeId, email (masked), resendIn }
 * onVerify(otp) and onResend() are async and throw on failure.
 */
export default function OtpVerification({ challenge, title, subtitle, submitLabel = 'Verify', onVerify, onResend, onBack }) {
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wait, setWait] = useState(Number(challenge?.resendIn) || 30);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = setTimeout(() => setWait((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const submit = async (event) => {
    event.preventDefault();
    if (otp.length !== 6) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onVerify(otp);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Unable to verify the code. Please try again.');
      setOtp('');
      inputRef.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (wait > 0 || busy) return;
    setBusy(true);
    setError('');
    try {
      const next = await onResend();
      setWait(Number(next?.resendIn) || 30);
      setOtp('');
    } catch (err) {
      const retry = Number(err?.response?.data?.retryAfter);
      if (retry > 0) setWait(retry);
      setError(err?.response?.data?.message || 'Unable to send a new code. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <div style={{ marginBottom: 8 }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, color: '#111827', margin: '0 0 6px' }}>{title}</h2>
        <p style={{ color: '#6b7280', fontSize: 14, margin: 0, lineHeight: 1.5 }}>
          {subtitle || <>We have sent a 6-digit code to <b style={{ color: '#111827' }}>{challenge?.email}</b>. It is valid for 10 minutes.</>}
        </p>
      </div>

      <label htmlFor="otp-code" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', margin: '22px 0 8px' }}>
        Verification code
      </label>
      <input
        id="otp-code"
        ref={inputRef}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={otp}
        onChange={(event) => { setOtp(event.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
        placeholder="••••••"
        style={{
          width: '100%', padding: '14px 16px', borderRadius: 12,
          border: `1px solid ${error ? '#ef4444' : '#d1d5db'}`, background: '#f9fafb',
          fontSize: 24, letterSpacing: 10, textAlign: 'center', fontWeight: 700, color: '#111827', outline: 'none',
        }}
      />
      {error && <span role="alert" style={{ color: '#ef4444', fontSize: 13, marginTop: 6, display: 'block' }}>{error}</span>}

      <button
        type="submit"
        disabled={busy}
        style={{
          width: '100%', marginTop: 20, padding: 16, background: 'var(--color-primary)', color: 'white',
          border: 'none', borderRadius: 999, fontSize: 16, fontWeight: 600, cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.75 : 1,
        }}
      >
        {busy ? 'Please wait...' : submitLabel}
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, fontSize: 14 }}>
        <button type="button" onClick={onBack} style={{ background: 'transparent', border: 'none', padding: 0, color: '#6b7280', fontWeight: 600 }}>
          ← Back
        </button>
        <button
          type="button"
          onClick={resend}
          disabled={wait > 0 || busy}
          style={{ background: 'transparent', border: 'none', padding: 0, fontWeight: 600, color: wait > 0 ? '#9ca3af' : 'var(--color-primary)' }}
        >
          {wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}
        </button>
      </div>
      <p style={{ fontSize: 12, color: '#9ca3af', marginTop: 14 }}>Did not get it? Check your spam folder.</p>
    </form>
  );
}
