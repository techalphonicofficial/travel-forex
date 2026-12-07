'use client';

import { useState } from 'react';
import { ReviewConfirm, ReviewGrid, ReviewItem, ReviewPage, ReviewRow, ReviewSection, TermsList } from '@/components/booking/BookingContent';
import { CancellationTable } from './HotelDetails';
import { PayAtHotel, PolicySections } from './HotelInfo';
import { formatDate, mealLabel, money, splitInclusions } from './hotelUtils';
import { guestText } from '@/utils/paxText';

const day = (value) => formatDate(value, { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });

/* Pre-filled SMS / WhatsApp text for the "Hold" pop-up (no supplier ids) */
const holdMessage = ({ hotel, search, option, nights, total }) => {
    const rooms = [...new Set((option.roomInfo || []).map((room) => room.name).filter(Boolean))].join(', ');
    const city = hotel.address?.city?.name || hotel.address?.city || hotel.city || '';
    return [
        `Hi, I would like to hold this hotel booking: ${hotel.name}${typeof city === 'string' && city ? `, ${city}` : ''}`,
        `${day(search.checkIn)} to ${day(search.checkOut)} (${nights} night${Number(nights) === 1 ? '' : 's'})`,
        rooms ? `Room: ${rooms}` : '',
        guestText(search.rooms || []),
        `Amount ${money(total)}`,
    ].filter(Boolean).join('. ') + '.';
};

/* Everything the customer is booking, checked once more before payment */
export default function HotelFinalReview({ hotel, search, option, guests, contact, gst, specialRequest, nights, total, taxes, checkTimes, busy, onBack, onChangeRoom, onPay }) {
    const [checked, setChecked] = useState(false);
    const [accepted, setAccepted] = useState(false);
    const pricing = option.pricing || {};
    const inclusions = splitInclusions(option.inclusions);

    return (
        <ReviewPage>

            <ReviewSection title="Hotel" onEdit={onChangeRoom}>
                <ReviewGrid items={[
                    ['Hotel', hotel.name],
                    ['Address', hotel.address?.full],
                    ['Check-in', `${day(search.checkIn)}${checkTimes.checkin_from ? `, from ${checkTimes.checkin_from}` : ''}`],
                    ['Check-out', `${day(search.checkOut)}${checkTimes.checkout_from ? `, by ${checkTimes.checkout_from}` : ''}`],
                    ['Nights', nights],
                    ['Meal plan', mealLabel(option.mealBasis)],
                    ['Included', inclusions.perks.join(', ')],
                ]} />
            </ReviewSection>

            <ReviewSection title="Rooms & guests" onEdit={onBack}>
                {(option.roomInfo || []).map((room, roomIndex) => (
                    <ReviewItem key={roomIndex} title={`Room ${roomIndex + 1}: ${room.name}`}>
                        {guests.filter((g) => g.roomIndex === roomIndex).map((g) => (
                            <ReviewGrid key={g.guestIndex} items={[
                                ['Guest', `${g.title} ${g.firstName} ${g.lastName}`],
                                ['Type', g.type === 'ADULT' ? 'Adult' : 'Child'],
                                ['PAN', g.isPrimary ? g.pan : ''],
                                ['Passport number', g.passportNumber],
                            ]} />
                        ))}
                    </ReviewItem>
                ))}
            </ReviewSection>

            <ReviewSection title="Contact & other details" onEdit={onBack}>
                <ReviewGrid items={[
                    ['Email', contact.email],
                    ['Mobile', `${contact.countryCode} ${contact.mobile}`],
                    ['GSTIN', gst.enabled ? gst.gstNumber : ''],
                    ['GST company', gst.enabled ? gst.registeredName : ''],
                    ['Special request', specialRequest],
                ]} />
            </ReviewSection>

            <ReviewSection title="Cancellation policy"><CancellationTable option={option} /></ReviewSection>
            <ReviewSection title="Hotel policies & fees">
                <PayAtHotel hotel={hotel} option={option} search={search} />
                <PolicySections hotel={hotel} />
            </ReviewSection>

            <ReviewSection title="Price">
                <ReviewRow label={`${(option.roomInfo || []).length} room(s) × ${nights} night(s)`} value={money(pricing.basePrice ?? total)} />
                {taxes > 0 && <ReviewRow label="GST & other taxes" value={money(taxes)} />}
                {Number(pricing.discount) > 0 && <ReviewRow label="Discount" value={`− ${money(pricing.discount)}`} />}
                <ReviewRow strong label="Amount payable" value={money(total)} />
                <small className="hb-muted">The final price is confirmed with the hotel before payment. If it changes, we will ask you first.</small>
            </ReviewSection>

            <ReviewSection title="General terms & conditions"><TermsList type="hotel" /></ReviewSection>

            <ReviewConfirm
                type="hotel"
                amountLabel={money(total)}
                busy={busy}
                checked={checked}
                setChecked={setChecked}
                accepted={accepted}
                setAccepted={setAccepted}
                onBack={onBack}
                backLabel="Back to guest details"
                onPay={onPay}
                holdText={holdMessage({ hotel, search, option, nights, total })}
            />
        </ReviewPage>
    );
}
