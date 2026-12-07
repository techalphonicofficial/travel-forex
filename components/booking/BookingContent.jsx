'use client';

import { useEffect, useState } from 'react';
import { ChatTextFill, Clock, ExclamationTriangle, Headset, InfoCircle, LockFill, QuestionCircle, TelephoneFill, Whatsapp, X } from 'react-bootstrap-icons';

import './booking-content.css';

/* Used until the admin texts arrive (or when they cannot be loaded) */
const FALLBACK = {
    flight: {
        disclaimerTitle: 'Please note before you continue',
        disclaimer: 'Fares and seats shown for the selected dates are subject to change until your booking is confirmed.',
        instructions: [],
        terms: ['Booking charges and GST on them, if any, are non-refundable if you cancel.'],
    },
    hotel: {
        disclaimerTitle: 'Please note before you continue',
        disclaimer: 'Room prices and availability shown for the selected dates are subject to change until your booking is confirmed.',
        instructions: [],
        terms: ['Booking charges and GST on them, if any, are non-refundable if you cancel.'],
    },
};

/* "Hold" pop-up (Admin > Booking Content): same for flights and hotels */
const HOLD_FALLBACK = {
    message: 'To hold this booking, please contact our customer care team by call, message or WhatsApp. Holds are subject to airline/hotel guidelines and availability for the selected fare or room.',
    numbers: ['+91 93126 97020', '+91 93113 97020', '+91 93100 97020'],
};

let request = null;

/* Admin > Booking Content. type: 'flight' | 'hotel' */
export function useBookingContent(type) {
    const [content, setContent] = useState({ ...FALLBACK[type], hold: HOLD_FALLBACK });

    useEffect(() => {
        let active = true;
        if (!request) {
            request = fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/booking-content`)
                .then((response) => (response.ok ? response.json() : Promise.reject(new Error('not loaded'))))
                .then((payload) => payload?.data || null)
                .catch(() => {
                    request = null;
                    return null;
                });
        }
        request.then((data) => {
            if (active && data?.[type]) {
                setContent({
                    ...FALLBACK[type],
                    ...data[type],
                    hold: data.hold?.numbers?.length ? { ...HOLD_FALLBACK, ...data.hold } : HOLD_FALLBACK,
                });
            }
        });
        return () => {
            active = false;
        };
    }, [type]);

    return content;
}

/*
 * Price pop-up once per search: key = something unique to the search.
 * seen(key) / markSeen(key) use sessionStorage (no storage -> always show).
 */
export const disclaimerSeen = (key) => {
    try {
        return Boolean(key) && sessionStorage.getItem(`price_notice:${key}`) === '1';
    } catch {
        return false;
    }
};
export const markDisclaimerSeen = (key) => {
    try {
        if (key) sessionStorage.setItem(`price_notice:${key}`, '1');
    } catch {
        /* storage disabled */
    }
};

export function BookingModal({ title, icon = null, onClose, children, footer, width = 560 }) {
    useEffect(() => {
        const onKey = (event) => event.key === 'Escape' && onClose();
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = overflow;
            window.removeEventListener('keydown', onKey);
        };
    }, [onClose]);

    return (
        <div className="bc bc-backdrop" role="presentation" onClick={onClose}>
            <div
                className="bc-modal"
                role="dialog"
                aria-modal="true"
                aria-label={title}
                onClick={(event) => event.stopPropagation()}
                style={{ maxWidth: width }}
            >
                <div className="bc-modal-head">
                    <h2>{icon}{title}</h2>
                    <button type="button" className="bc-close" onClick={onClose} aria-label="Close"><X size={20} /></button>
                </div>
                <div className="bc-modal-body">{children}</div>
                {footer && <div className="bc-modal-foot">{footer}</div>}
            </div>
        </div>
    );
}

/* Admin pop-up text, Bootstrap buttons, theme colours */
export function PriceDisclaimer({ type, onContinue, onClose }) {
    const content = useBookingContent(type);
    return (
        <BookingModal
            title={content.disclaimerTitle}
            icon={<InfoCircle size={20} aria-hidden="true" />}
            onClose={onClose}
            width={480}
            footer={(
                <>
                    <button type="button" className="bc-btn bc-btn-outline" onClick={onClose}>Go back</button>
                    <button type="button" className="bc-btn" onClick={onContinue} autoFocus>OK, continue</button>
                </>
            )}
        >
            <p>{content.disclaimer}</p>
        </BookingModal>
    );
}

/* One line above the result list */
export function PriceNote({ type }) {
    const content = useBookingContent(type);
    return (
        <p className="bc bc-notice">
            <InfoCircle size={15} aria-hidden="true" />
            <span>{content.disclaimer}</span>
        </p>
    );
}

/* align: put it on its own row, right aligned */
export function InstructionsButton({ type, align = false }) {
    const content = useBookingContent(type);
    const [open, setOpen] = useState(false);
    if (!content.instructions.length) return null;
    const button = (
        <button type="button" className="bc bc-btn bc-btn-outline bc-btn-sm" onClick={() => setOpen(true)}>
            <QuestionCircle size={15} aria-hidden="true" /> Portal Booking Instructions
        </button>
    );
    return (
        <>
            {align ? <div className="bc bc-toolbar">{button}</div> : button}
            {open && (
                <BookingModal
                    title="Portal Booking Instructions"
                    icon={<QuestionCircle size={20} aria-hidden="true" />}
                    onClose={() => setOpen(false)}
                    footer={<button type="button" className="bc-btn" onClick={() => setOpen(false)}>Got it</button>}
                >
                    <ol className="bc-steps">
                        {content.instructions.map((text) => <li key={text}>{text}</li>)}
                    </ol>
                </BookingModal>
            )}
        </>
    );
}

export function TermsList({ type }) {
    const content = useBookingContent(type);
    return (
        <ul className="bc bc-terms">
            {content.terms.map((text) => <li key={text}>{text}</li>)}
        </ul>
    );
}

/* ---------- final review ---------- */

export function ReviewPage({ title = 'Review your booking', secondsLeft = null, children }) {
    const urgent = secondsLeft !== null && secondsLeft <= 180;
    return (
        <div className="bc bc-review">
            <h1>{title}</h1>
            <p className="bc-review-sub">Check everything below before you pay.</p>
            {secondsLeft !== null && secondsLeft > 0 && (
                <p className={`bc-timer ${urgent ? 'urgent' : ''}`}>
                    <Clock size={14} aria-hidden="true" />
                    Fare held for {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')} more
                </p>
            )}
            {children}
        </div>
    );
}

export function ReviewSection({ title, onEdit, children }) {
    return (
        <section className="bc-card">
            <div className="bc-card-head">
                <h2>{title}</h2>
                {onEdit && <button type="button" className="bc-link" onClick={onEdit}>Edit</button>}
            </div>
            {children}
        </section>
    );
}

/* one traveller / room / flight inside a section */
export function ReviewItem({ title, children }) {
    return (
        <div className="bc-item">
            {title && <strong>{title}</strong>}
            {children}
        </div>
    );
}

export function ReviewGrid({ items }) {
    return (
        <dl className="bc-grid">
            {items.filter(([, value]) => value !== undefined && value !== null && value !== '' && value !== false).map(([label, value]) => (
                <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                </div>
            ))}
        </dl>
    );
}

export function ReviewRow({ label, value, strong }) {
    return (
        <div className={`bc-row ${strong ? 'total' : ''}`}>
            <span>{label}</span>
            <span>{value}</span>
        </div>
    );
}

/* Red line above the confirmations (e.g. fare about to expire) */
export function ReviewAlert({ children }) {
    return (
        <p className="bc-notice danger" role="alert">
            <ExclamationTriangle size={15} aria-hidden="true" />
            <span>{children}</span>
        </p>
    );
}

/* Two confirmations + pay; on phones also a bar fixed at the bottom */
/*
 * "Hold": no hold is made on the portal. The customer contacts customer
 * care by call, SMS or WhatsApp; SMS / WhatsApp carry the booking details.
 */
export function HoldPopup({ type, holdText, onClose }) {
    const { hold } = useBookingContent(type);
    const text = holdText || 'Hi, I would like to hold this booking.';
    const body = encodeURIComponent(text);
    return (
        <BookingModal
            title="Hold this booking"
            icon={<Headset size={20} aria-hidden="true" />}
            onClose={onClose}
            width={520}
            footer={<button type="button" className="bc-btn bc-btn-outline" onClick={onClose} autoFocus>Close</button>}
        >
            <p>{hold.message}</p>
            <ul className="bc-hold-list">
                {hold.numbers.map((number) => {
                    const digits = number.replace(/\D/g, '');
                    return (
                        <li key={number}>
                            <strong>{number}</strong>
                            <div className="bc-hold-actions">
                                <a className="bc-btn bc-btn-sm bc-btn-outline" href={`tel:+${digits}`} aria-label={`Call ${number}`}>
                                    <TelephoneFill size={13} aria-hidden="true" /> Call
                                </a>
                                <a className="bc-btn bc-btn-sm bc-btn-outline" href={`sms:+${digits}?&body=${body}`} aria-label={`Send a message to ${number}`}>
                                    <ChatTextFill size={13} aria-hidden="true" /> Message
                                </a>
                                <a className="bc-btn bc-btn-sm bc-btn-whatsapp" href={`https://wa.me/${digits}?text=${body}`} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${number}`}>
                                    <Whatsapp size={13} aria-hidden="true" /> WhatsApp
                                </a>
                            </div>
                        </li>
                    );
                })}
            </ul>
            <div className="bc-hold-text">
                <small>Your message will include:</small>
                <p>{text}</p>
            </div>
        </BookingModal>
    );
}

export function ReviewConfirm({ type, amountLabel, busy, checked, setChecked, accepted, setAccepted, onBack, onPay, backLabel = 'Back', notice, holdText }) {
    const [holdOpen, setHoldOpen] = useState(false);
    const ready = checked && accepted;
    const toConfirm = () => document.getElementById('review-confirm')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return (
        <>
            <section id="review-confirm" className="bc-card bc-confirm">
                {notice}
                <p className="bc-notice">
                    <ExclamationTriangle size={15} aria-hidden="true" />
                    <span><b>Please check every detail.</b> Nothing can be changed after payment.</span>
                </p>
                <label className="bc-check">
                    <input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} />
                    <span>I have checked the names, dates, contact details and all other details, and they are correct.</span>
                </label>
                <label className="bc-check">
                    <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
                    <span>
                        I accept the {type === 'flight' ? 'fare rules' : 'hotel’s cancellation policy'}, the terms &amp; conditions above, the{' '}
                        <a href="/terms" target="_blank" rel="noopener noreferrer">terms of use</a> and the{' '}
                        <a href="/cancellation" target="_blank" rel="noopener noreferrer">cancellation &amp; refund policy</a>.
                        {' '}Booking charges and GST on them, if any, are non-refundable if you cancel.
                    </span>
                </label>
                <div className="bc-actions">
                    <button type="button" className="bc-btn bc-btn-outline" disabled={busy} onClick={onBack}>{backLabel}</button>
                    <button type="button" className="bc-btn bc-btn-outline" disabled={busy} onClick={() => setHoldOpen(true)}>
                        <Headset size={14} aria-hidden="true" /> Hold
                    </button>
                    <button type="button" className="bc-btn" disabled={busy || !ready} onClick={onPay}>
                        {busy ? 'Please wait…' : <><LockFill size={13} aria-hidden="true" /> Pay {amountLabel} securely</>}
                    </button>
                </div>
                <p className="bc-secure"><LockFill size={11} aria-hidden="true" /> You will be redirected to the secure ICICI payment page.</p>
            </section>
            <div className="bc-paybar-space" aria-hidden="true" />
            <div className="bc-paybar" role="region" aria-label="Payment">
                <div>
                    <small>Amount payable</small>
                    <strong>{amountLabel}</strong>
                </div>
                <div className="bc-paybar-buttons">
                    <button type="button" className="bc-btn bc-btn-outline" disabled={busy} onClick={() => setHoldOpen(true)}>Hold</button>
                    <button type="button" className="bc-btn" disabled={busy} onClick={ready ? onPay : toConfirm}>
                        {busy ? 'Please wait…' : ready ? 'Pay securely' : 'Confirm details'}
                    </button>
                </div>
            </div>
            {holdOpen && <HoldPopup type={type} holdText={holdText} onClose={() => setHoldOpen(false)} />}
        </>
    );
}
