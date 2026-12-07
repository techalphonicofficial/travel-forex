'use client';

import { useState } from 'react';
import { ReviewAlert, ReviewConfirm, ReviewGrid, ReviewItem, ReviewPage, ReviewRow, ReviewSection, TermsList } from '@/components/booking/BookingContent';
import { travellerText } from '@/utils/paxText';

const money = (value) => `₹${(Number(value) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const PAX = { ADULT: 'Adult', CHILD: 'Child', INFANT: 'Infant' };
const REFUND = { 0: 'Non-refundable', 1: 'Refundable', 2: 'Partially refundable' };
const ADD_ONS = { SEAT: 'Seat', MEAL: 'Meal', BAGGAGE: 'Extra baggage', EXTRA: 'Service' };

// airline local times: shown as sent, without time zone conversion
const when = (value) => {
    const [date, time] = String(value || '').split('T');
    const d = new Date(`${date}T12:00:00`);
    if (!date || Number.isNaN(d.getTime())) return '--';
    return `${d.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}, ${String(time || '').slice(0, 5)}`;
};

const place = (airport) =>
    `${airport?.city || ''} (${airport?.code || ''})${airport?.terminal ? `, ${airport.terminal}` : ''}`;

/* Pre-filled SMS / WhatsApp text for the "Hold" pop-up (our reference only, never supplier ids) */
const holdMessage = (trips, paxInfo, amount, reference) => {
    const legs = trips.map((trip) => {
        const segments = trip.sI || [];
        const first = segments[0];
        const last = segments[segments.length - 1];
        if (!first || !last) return '';
        const flights = segments.map((s) => `${s.fD?.aI?.code || ''}-${s.fD?.fN || ''}`).join(' + ');
        return `${first.da?.city || first.da?.code} (${first.da?.code}) to ${last.aa?.city || last.aa?.code} (${last.aa?.code}), ${flights}, ${when(first.dt)}`;
    }).filter(Boolean);
    return [
        `Hi, I would like to hold this flight booking: ${legs.join(' | ')}`,
        travellerText(paxInfo),
        `Amount ${money(amount)}`,
        reference ? `Booking reference ${reference}` : '',
    ].filter(Boolean).join('. ') + '.';
};

/* Everything the customer is booking, checked once more before payment */
export default function FlightFinalReview({ flow, trips, addOns, payment, busy, secondsLeft = null, onBack, onEditTravellers, onPay }) {
    const [checked, setChecked] = useState(false);
    const [accepted, setAccepted] = useState(false);

    const passengers = flow.passengers || [];
    const paxInfo = flow.review?.searchQuery?.paxInfo || {};
    const fare = flow.review?.totalPriceInfo?.totalFareDetail?.fC || {};
    const base = Number(fare.BF || 0);
    const flightFare = Number(payment.breakup?.fare ?? fare.TF ?? 0);
    const addOnTotal = Number(payment.breakup?.addOns || 0);
    const segments = trips.flatMap((trip) => trip.sI || []);
    const contact = flow.contact || {};
    const gst = flow.gstInfo;

    return (
        <ReviewPage secondsLeft={secondsLeft}>

            <ReviewSection title="Flights">
                {trips.map((trip, index) => {
                    const price = trip.totalPriceList?.[0] || {};
                    const adult = price.fd?.ADULT || {};
                    return (
                        <ReviewItem key={index}>
                            {(trip.sI || []).map((segment) => (
                                <ReviewItem key={segment.id || segment.dt} title={`${segment.fD?.aI?.name || ''} ${segment.fD?.aI?.code}-${segment.fD?.fN}`}>
                                    <ReviewGrid items={[
                                        ['From', place(segment.da)],
                                        ['Departure', when(segment.dt)],
                                        ['To', place(segment.aa)],
                                        ['Arrival', when(segment.at)],
                                    ]} />
                                </ReviewItem>
                            ))}
                            <ReviewGrid items={[
                                ['Cabin', String(adult.cc || '').replace(/_/g, ' ')],
                                ['Fare type', String(price.fareIdentifier || '').replace(/_/g, ' ')],
                                ['Cabin bag (adult)', adult.bI?.cB],
                                ['Check-in bag (adult)', adult.bI?.iB],
                                ['Cancellation', REFUND[adult.rT]],
                            ]} />
                        </ReviewItem>
                    );
                })}
            </ReviewSection>

            <ReviewSection title={travellerText(paxInfo)} onEdit={onEditTravellers}>
                {passengers.map((p, index) => {
                    const extras = addOns.filter((item) => item.passengerIndex === index);
                    return (
                        <ReviewItem key={p.id || index} title={`${index + 1}. ${p.title} ${p.firstName} ${p.lastName}`}>
                            <ReviewGrid items={[
                                ['Type', PAX[p.type]],
                                ['Date of birth', p.dob],
                                ['Nationality', p.passportNumber ? p.nationality : ''],
                                ['Passport number', p.passportNumber],
                                ['Passport expiry', p.passportExpiry],
                                ['Passport issue date', p.passportIssueDate],
                                ['PAN', p.pan],
                                ['ID number', p.documentId],
                                ['Frequent flyer', p.ffNumber ? `${p.ffAirline || ''} ${p.ffNumber}`.trim() : ''],
                                ...extras.map((item) => {
                                    const seg = segments.find((s) => String(s.id) === String(item.key));
                                    return [`${ADD_ONS[item.type] || 'Add-on'}${seg ? ` · ${seg.da?.code}-${seg.aa?.code}` : ''}`, `${item.desc || item.code}${item.amount ? ` · ${money(item.amount)}` : ''}`];
                                }),
                            ]} />
                        </ReviewItem>
                    );
                })}
            </ReviewSection>

            <ReviewSection title="Contact & other details" onEdit={onEditTravellers}>
                <ReviewGrid items={[
                    ['Email', contact.email],
                    ['Mobile', [contact.countryCode, contact.mobile].filter(Boolean).join(' ')],
                    ['Emergency contact', flow.emergencyContact?.name ? `${flow.emergencyContact.name}, ${flow.emergencyContact.mobile}` : ''],
                    ['GSTIN', gst?.gstNumber],
                    ['GST company', gst?.registeredName],
                    ['GST email', gst?.email],
                    ['GST phone', gst?.mobile],
                    ['GST address', gst?.address],
                    ['Notes', flow.notes],
                ]} />
            </ReviewSection>

            <ReviewSection title="Price" onEdit={onBack}>
                {base > 0 && <ReviewRow label="Base fare" value={money(base)} />}
                <ReviewRow label="GST & other taxes" value={money(flightFare - base)} />
                {addOnTotal > 0 && <ReviewRow label="Seats, meals & add-ons" value={money(addOnTotal)} />}
                <ReviewRow strong label="Amount payable" value={money(payment.amount)} />
            </ReviewSection>

            <ReviewSection title="Terms & conditions"><TermsList type="flight" /></ReviewSection>

            <ReviewConfirm
                type="flight"
                amountLabel={money(payment.amount)}
                busy={busy}
                checked={checked}
                setChecked={setChecked}
                accepted={accepted}
                setAccepted={setAccepted}
                onBack={onBack}
                backLabel="Back to seats & meals"
                onPay={onPay}
                holdText={holdMessage(trips, paxInfo, payment.amount, payment.bookingReference || flow.booking?.bookingReference)}
                notice={secondsLeft !== null && secondsLeft <= 180 && (
                    <ReviewAlert>
                        {secondsLeft > 0
                            ? `Only ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')} left to pay at this fare. After that you will need to search again.`
                            : 'This fare has expired. Please search again.'}
                    </ReviewAlert>
                )}
            />
        </ReviewPage>
    );
}
