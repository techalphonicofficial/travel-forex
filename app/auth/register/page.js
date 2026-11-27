'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { PHONE_ERROR, isValidPhone } from '@/utils/phone';
import toast from 'react-hot-toast';
import { registerCustomer, verifyRegisterOtp, resendAuthOtp } from '@/utils/api';
import OtpVerification from '../OtpVerification';

const getLogoUrl = (logo) => {
  if (!logo) return '/logooo.png';
  if (/^(https?:|data:|blob:)/i.test(logo)) return logo;
  if (!String(logo).startsWith('/uploads')) return logo;

  const baseUrl = process.env.NEXT_PUBLIC_BASE_IMAGE_URL || 'https://admin.travel-forex.com';
  return `${baseUrl.replace(/\/$/, '')}/${String(logo).replace(/^\//, '')}`;
};

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [logo, setLogo] = useState(null);
  // email OTP step: the account is created only after the code is verified
  const [otpChallenge, setOtpChallenge] = useState(null);
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const password = watch('password');

  useEffect(() => {
    fetch('/api/company-info')
      .then(res => res.json())
      .then(payload => {
        const info = payload?.data || payload;
        const dynamicLogo = info?.logo || info?.company_logo_url;
        if (dynamicLogo) {
          setLogo(getLogoUrl(dynamicLogo));
        } else {
          setLogo('/logooo.png');
        }
      })
      .catch(err => {
        console.error('Error fetching logo:', err);
        setLogo('/logooo.png');
      });
  }, []);

  const accountCreated = () => {
    toast.success('Account created! Welcome to ITS TRAVELS AND TOURS!');
    // Previous redirect kept for reference:
    // setTimeout(() => router.push('/dashboard'), 1000);
    setTimeout(() => router.push('/profile'), 1000);
  };

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const result = await registerCustomer(data);
      if (result?.otpRequired) {
        setOtpChallenge(result.data);
        toast.success(result.message || 'We have sent a code to your email.');
        return;
      }
      accountCreated();
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed. Please try again.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#ffffff' }}>
      {/* LEFT: IMAGE */}
      <div
        className="d-none d-lg-flex"
        style={{
          flex: 1.2,
          position: 'relative',
          backgroundImage: 'url("https://images.unsplash.com/photo-1544550581-5f7ceaf7f992?q=80&w=2000&auto=format&fit=crop")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          padding: '60px',
        }}
      >
        

        {/* Top Logo overlaid on image */}
        {logo && (
          <Link href="/" style={{ position: 'absolute', top: 40, left: 60, zIndex: 1, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src={logo} alt="Logo" style={{ width: 80, height: 80, objectFit: 'contain', borderRadius: '50%' }} />
          </Link>
        )}

        {/* Bottom Text overlaid on image */}
        <div style={{ position: 'relative', zIndex: 1, color: 'white', maxWidth: 460 }}>
          <h2 style={{ fontSize: 46, fontWeight: 700, marginBottom: 16, lineHeight: 1.15, letterSpacing: -1 }}>Your Journey<br />Starts Here</h2>
          <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.85)', lineHeight: 1.5 }}>Create an account to unlock exclusive deals, personalized itineraries, and seamless booking.</p>
        </div>
      </div>

      {/* RIGHT: FORM */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '40px 20px', position: 'relative' }}>

        <div style={{ width: '100%', maxWidth: 460 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 32, marginTop: 32 }}>
            <div>
              <h1 style={{ fontSize: 32, fontWeight: 800, color: '#111827', margin: '0 0 6px 0', letterSpacing: -0.5 }}>Create an account</h1>
              <p style={{ color: '#6b7280', fontSize: 15, margin: 0 }}>Enter your details to get started.</p>
            </div>
            {logo && (
              <Link href="/" className="auth-mobile-logo d-lg-none" style={{ textDecoration: 'none', flexShrink: 0, alignItems: 'center' }}>
                <img src={logo} alt="Logo" style={{ width: 58, height: 58, objectFit: 'contain', borderRadius: '50%' }} />
              </Link>
            )}
          </div>

          {otpChallenge ? (
            <OtpVerification
              challenge={otpChallenge}
              title="Verify your email"
              submitLabel="Verify & create account"
              onVerify={async (otp) => {
                await verifyRegisterOtp({ challengeId: otpChallenge.challengeId, otp });
                accountCreated();
              }}
              onResend={async () => {
                const result = await resendAuthOtp({ challengeId: otpChallenge.challengeId, purpose: 'SIGNUP' });
                toast.success(result.message || 'A new code has been sent.');
                return result.data;
              }}
              onBack={() => setOtpChallenge(null)}
            />
          ) : (
          <form onSubmit={handleSubmit(onSubmit)}>

            <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>First name</label>
                <input
                  type="text"
                  placeholder="First name"
                  style={{
                    width: '100%', padding: '14px 16px', borderRadius: 12,
                    border: '1px solid #d1d5db', background: '#f9fafb',
                    fontSize: 15, color: '#111827', outline: 'none',
                    borderColor: errors.firstName ? '#ef4444' : undefined,
                    transition: 'all 0.2s', boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                  }}
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--color-primary)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16,185,129,0.1)'; e.currentTarget.style.background = '#ffffff' }}
                  onBlur={e => { e.currentTarget.style.borderColor = errors.firstName ? '#ef4444' : '#d1d5db'; e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)'; e.currentTarget.style.background = '#f9fafb' }}
                  {...register('firstName', { required: 'Required' })}
                />
                {errors.firstName && <span style={{ color: '#ef4444', fontSize: 12, marginTop: 4, display: 'block' }}>{errors.firstName.message}</span>}
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Last name</label>
                <input
                  type="text"
                  placeholder="Last name"
                  style={{
                    width: '100%', padding: '14px 16px', borderRadius: 12,
                    border: '1px solid #d1d5db', background: '#f9fafb',
                    fontSize: 15, color: '#111827', outline: 'none',
                    borderColor: errors.lastName ? '#ef4444' : undefined,
                    transition: 'all 0.2s', boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                  }}
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--color-primary)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16,185,129,0.1)'; e.currentTarget.style.background = '#ffffff' }}
                  onBlur={e => { e.currentTarget.style.borderColor = errors.lastName ? '#ef4444' : '#d1d5db'; e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)'; e.currentTarget.style.background = '#f9fafb' }}
                  {...register('lastName', { required: 'Required' })}
                />
                {errors.lastName && <span style={{ color: '#ef4444', fontSize: 12, marginTop: 4, display: 'block' }}>{errors.lastName.message}</span>}
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Email</label>
              <input
                type="email"
                placeholder="Enter your email"
                style={{
                  width: '100%', padding: '14px 16px', borderRadius: 12,
                  border: '1px solid #d1d5db', background: '#f9fafb',
                  fontSize: 15, color: '#111827', outline: 'none',
                  borderColor: errors.email ? '#ef4444' : undefined,
                  transition: 'all 0.2s', boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                }}
                onFocus={e => { e.currentTarget.style.borderColor = 'var(--color-primary)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16,185,129,0.1)'; e.currentTarget.style.background = '#ffffff' }}
                onBlur={e => { e.currentTarget.style.borderColor = errors.email ? '#ef4444' : '#d1d5db'; e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)'; e.currentTarget.style.background = '#f9fafb' }}
                {...register('email', {
                  required: 'Email is required',
                  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email address' },
                })}
              />
              {errors.email && <span style={{ color: '#ef4444', fontSize: 12, marginTop: 4, display: 'block' }}>{errors.email.message}</span>}
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Phone</label>
              <input
                type="tel"
                placeholder="Enter your phone number"
                style={{
                  width: '100%', padding: '14px 16px', borderRadius: 12,
                  border: '1px solid #d1d5db', background: '#f9fafb',
                  fontSize: 15, color: '#111827', outline: 'none',
                  borderColor: errors.phone ? '#ef4444' : undefined,
                  transition: 'all 0.2s', boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                }}
                onFocus={e => { e.currentTarget.style.borderColor = 'var(--color-primary)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16,185,129,0.1)'; e.currentTarget.style.background = '#ffffff' }}
                onBlur={e => { e.currentTarget.style.borderColor = errors.phone ? '#ef4444' : '#d1d5db'; e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)'; e.currentTarget.style.background = '#f9fafb' }}
                {...register('phone', {
                  required: 'Phone is required',
                  validate: (value) => isValidPhone(value) || PHONE_ERROR,
                })}
              />
              {errors.phone && <span style={{ color: '#ef4444', fontSize: 12, marginTop: 4, display: 'block' }}>{errors.phone.message}</span>}
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Password</label>
              <input
                type="password"
                placeholder="Create a password (min. 8 chars)"
                style={{
                  width: '100%', padding: '14px 16px', borderRadius: 12,
                  border: '1px solid #d1d5db', background: '#f9fafb',
                  fontSize: 15, color: '#111827', outline: 'none',
                  borderColor: errors.password ? '#ef4444' : undefined,
                  transition: 'all 0.2s', boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                }}
                onFocus={e => { e.currentTarget.style.borderColor = 'var(--color-primary)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16,185,129,0.1)'; e.currentTarget.style.background = '#ffffff' }}
                onBlur={e => { e.currentTarget.style.borderColor = errors.password ? '#ef4444' : '#d1d5db'; e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)'; e.currentTarget.style.background = '#f9fafb' }}
                {...register('password', { 
                  required: 'Password is required', 
                  minLength: { value: 8, message: 'Must be at least 8 characters' },
                  pattern: {
                    value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
                    message: 'Must include uppercase, lowercase, number, and special character'
                  }
                })}
              />
              {errors.password && <span style={{ color: '#ef4444', fontSize: 12, marginTop: 4, display: 'block' }}>{errors.password.message}</span>}
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Confirm Password</label>
              <input
                type="password"
                placeholder="Confirm your password"
                style={{
                  width: '100%', padding: '14px 16px', borderRadius: 12,
                  border: '1px solid #d1d5db', background: '#f9fafb',
                  fontSize: 15, color: '#111827', outline: 'none',
                  borderColor: errors.confirmPassword ? '#ef4444' : undefined,
                  transition: 'all 0.2s', boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                }}
                onFocus={e => { e.currentTarget.style.borderColor = 'var(--color-primary)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16,185,129,0.1)'; e.currentTarget.style.background = '#ffffff' }}
                onBlur={e => { e.currentTarget.style.borderColor = errors.confirmPassword ? '#ef4444' : '#d1d5db'; e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)'; e.currentTarget.style.background = '#f9fafb' }}
                {...register('confirmPassword', {
                  required: 'Please confirm password',
                  validate: (v) => v === password || 'Passwords do not match',
                })}
              />
              {errors.confirmPassword && <span style={{ color: '#ef4444', fontSize: 12, marginTop: 4, display: 'block' }}>{errors.confirmPassword.message}</span>}
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, margin: '20px 0 24px' }}>
              <input type="checkbox" id="terms" required style={{ accentColor: 'var(--color-primary)', marginTop: 4, width: 16, height: 16, cursor: 'pointer' }} />
              <label htmlFor="terms" style={{ color: '#4b5563', fontSize: 13.5, cursor: 'pointer', lineHeight: 1.5 }}>
                I agree to ITS TRAVELS AND TOURS&apos;s{' '}
                <Link href="#" style={{ color: 'var(--color-primary)', fontWeight: 600, textDecoration: 'none' }}>Terms of Service</Link>
                {' '}and{' '}
                <Link href="#" style={{ color: 'var(--color-primary)', fontWeight: 600, textDecoration: 'none' }}>Privacy Policy</Link>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '16px', background: 'var(--color-primary)', color: 'white',
                border: 'none', borderRadius: 999, fontSize: 16, fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10,
                transition: 'all 0.2s',
                boxShadow: '0 4px 14px rgba(16,185,129,0.3)',
              }}
              onMouseEnter={e => { if (!loading) { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 20px color-mix(in srgb, var(--color-primary) 30%, transparent)'; e.currentTarget.style.background = 'var(--color-primary)'; } }}
              onMouseLeave={e => { if (!loading) { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 14px color-mix(in srgb, var(--color-primary) 30%, transparent)'; e.currentTarget.style.background = 'var(--color-primary)'; } }}
            >
              {loading ? (
                <>
                  <div style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                  Creating account...
                </>
              ) : 'Create account'}
            </button>
          </form>
          )}

          <p style={{ textAlign: 'center', marginTop: 32, fontSize: 14, color: '#6b7280' }}>
            Already have an account? <Link href="/auth/login" style={{ fontWeight: 600, color: 'var(--color-primary)', textDecoration: 'none' }}>Sign in</Link>
          </p>

        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @media (min-width: 992px) {
          .auth-mobile-logo {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
