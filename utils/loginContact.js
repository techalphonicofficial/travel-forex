import { getCustomerProfile } from '@/utils/api';

/* "+919876543210", "09876543210", "+971501234567" -> { countryCode, mobile } */
export const splitPhone = (value, codes = ['+91']) => {
  const text = String(value || '').trim();
  const digits = text.replace(/\D/g, '');
  if (!digits) return null;
  if (text.startsWith('+') || text.startsWith('00')) {
    const full = text.startsWith('+') ? digits : digits.slice(2);
    const code = [...codes].sort((a, b) => b.length - a.length).find((c) => full.startsWith(c.slice(1)));
    return code ? { countryCode: code, mobile: full.slice(code.length - 1) } : null;
  }
  const local = digits.length === 12 && digits.startsWith('91') ? digits.slice(2)
    : digits.length === 11 && digits.startsWith('0') ? digits.slice(1)
      : digits;
  return /^[6-9]\d{9}$/.test(local) ? { countryCode: '+91', mobile: local } : null;
};

/* Email and mobile of the logged-in customer (null when not logged in) */
export const getLoginContact = async (codes) => {
  let auth = null;
  try {
    auth = JSON.parse(localStorage.getItem('wl_auth') || 'null');
    if (!auth?.id || !localStorage.getItem('wl_token')) return null;
  } catch {
    return null;
  }
  let profile = {};
  try {
    profile = (await getCustomerProfile())?.data || {};
  } catch {
    // the login details are enough for the email
  }
  const phone = [profile.phone_number, profile.customerProfile?.phone, auth.phone_number, auth.phone, auth.mobile]
    .map((value) => splitPhone(value, codes))
    .find(Boolean);
  return { email: profile.email || auth.email || '', ...(phone || {}) };
};

/* Fills only what the customer has not typed */
export const fillContact = (contact, login) => ({
  ...contact,
  email: contact.email.trim() ? contact.email : login.email || '',
  ...(!contact.mobile.trim() && login.mobile && { mobile: login.mobile, countryCode: login.countryCode }),
});
