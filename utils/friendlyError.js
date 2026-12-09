/**
 * Supplier error -> text a customer can understand.
 *
 * Supplier errors are written for developers ("The reviewhash has expired...
 * Re-run Search ... Do not retry with the same reviewhash"). Customers get a
 * plain message telling them what happened and what to do next.
 *
 * Copy of travelforexbackend/src/utils/friendlyError.js (same rules). The server
 * already sends readable text; this is the safety net for supplier text that
 * reaches the browser another way (old saved bookings, HTTP-200 failures,
 * axios errors such as "Request failed with status code 400").
 *
 * friendlyError(messageOrError, fallback) -> string
 *   - known supplier codes / texts are replaced
 *   - developer / technical text falls back to `fallback`
 *   - anything else (our own messages) is returned as it is
 */

export const SESSION_EXPIRED = 'Your session has expired because the page was open for a while. Please search again to see the latest prices and availability.';
const TRY_LATER = 'We are unable to process this right now. Please try again in a few minutes.';

/* "no longer available" depends on what the customer was booking */
const unavailable = (fallback = '') => {
    if (/room|hotel|stay/i.test(fallback)) return 'This room is no longer available. Please choose another room or hotel.';
    if (/seat/i.test(fallback)) return 'Seat selection is not available for this flight.';
    if (/flight|fare|airline/i.test(fallback)) return 'This fare is no longer available. Please choose another flight.';
    return 'This option is no longer available. Please search again and choose another option.';
};

/* Supplier error codes (air + common), from the supplier API docs */
const BY_CODE = {
    // session / expired keys
    2024: SESSION_EXPIRED,
    2503: SESSION_EXPIRED,
    808: SESSION_EXPIRED,
    410: SESSION_EXPIRED,
    876: SESSION_EXPIRED,
    1059: 'The hold time for this booking has ended. Please search again and make a new booking.',

    // fare / seat availability
    1000: unavailable,
    1071: unavailable,
    409: 'The selected seat could not be reserved. Please choose another seat.',
    1131: 'The selected seat is not available. Please choose another seat.',
    1056: 'Seat selection is not available for this flight.',
    8038: 'This fare needs a seat for every traveller. Please select seats and try again.',
    8113: 'No flights are available on this date for this route. Please try another date.',
    407: 'Search is not available for these details. Please change your search and try again.',
    1087: 'Hold is not available for this fare. Please book and pay now instead.',

    // search details
    1001: 'The number of infants cannot be more than the number of adults.',
    1002: 'The number of children cannot be more than the number of adults.',
    1003: 'Travel dates must be in order. Please check your dates.',
    1005: 'From and To cannot be the same city.',
    1006: 'You can book up to 9 travellers at a time.',
    1019: 'The time between these connecting flights is too short. Please choose another combination.',

    // traveller details
    1010: 'Two travellers have the same name. Please check the traveller names.',
    1012: 'Please check the date of birth of the adult travellers.',
    1013: 'Please check the date of birth of the child travellers.',
    1014: 'Please check the date of birth of the infant travellers.',
    1051: 'Please enter the date of birth for every adult traveller.',
    1052: 'Please enter the date of birth for every child traveller.',
    1053: 'Please enter the date of birth for every infant traveller.',
    1064: 'Please enter the passport number for every traveller.',
    1065: 'The passport issue date is not valid. Please check it.',
    1066: 'The passport expiry date is not valid. Please check it.',
    1067: 'A passport must be valid for at least 6 months from the travel date.',
    1088: 'Traveller details do not match the booking. Please check names, titles and dates of birth.',
    1134: 'Please fill in the details for every traveller.',
    2560: 'Please fill in the emergency contact details.',
    2567: 'Please enter the document number.',
    2568: 'The document number cannot contain special characters.',
    2569: 'Senior citizen fares need the traveller to be over 60 years on the travel date.',
    805: 'Please enter a valid 15-character GSTIN.',
    806: 'Please enter a valid email address and mobile number.',
    819: 'Please enter a valid address.',

    // price / payment
    1015: 'The price has changed. Please review the latest price and try again.',
    1047: 'The price has changed. Please review the latest price and try again.',
    816: 'This request was already received. Please check My Bookings before trying again.',
    429: 'Too many requests. Please wait a minute and try again.',

    // after booking
    1152: 'As per the airline policy, this booking cannot be cancelled because it is too close to departure.',
    8037: 'As per the airline policy, this booking cannot be cancelled because it is too close to departure.',
    8042: 'As per the airline policy, this booking cannot be changed because it is too close to departure.',
    2543: 'The travel date has already passed.',
    2541: 'A request for this booking is already in progress.',
    2544: 'A request for this booking is already in progress.',
    2512: 'A request for this booking is already in progress.',
    2603: 'Web check-in is already done for this journey, so it cannot be changed online. Please contact us.',

    // hotel API v3 (65xx)
    6502: SESSION_EXPIRED,
    6503: SESSION_EXPIRED,
    6504: 'This hotel is no longer available. Please choose another hotel.',
    6505: unavailable,
    6506: unavailable,
    6514: unavailable,
    6515: unavailable,
    6507: 'Please fill in the details for every guest.',
    6508: 'Please check the guest names. Use letters only, as on the photo ID.',
    6509: 'Please fill in the details for every guest in every room.',
    6510: 'This request was already received. Please check My Bookings before trying again.',
    6512: 'This booking can no longer be cancelled online. Please contact us.',
    6513: 'A cancellation request for this booking is already in progress.',
    6517: 'Too many requests. Please wait a minute and try again.',
    6522: 'Please check your check-in and check-out dates.',
    6523: 'Check-in date cannot be in the past.',
    6524: 'Check-out must be after check-in.',
    6525: 'These dates are too far ahead to book online. Please choose earlier dates.',
    6526: 'This stay is too long to book online. Please choose fewer nights.',
    6527: 'Each room needs at least one adult.',
    6528: 'Please enter the age of every child.',
    6529: 'Please enter the age of every child.',
    6530: 'Child ages must be between 0 and 17 years.',
    6531: 'Please enter the age of every child.',
};

/* Codes that only mean "something technical failed": use the caller's fallback */
const TECHNICAL_CODES = new Set([
    400, 401, 403, 404, 408, 411, 412, 422, 500, 503, 802, 810, 881,
    1009, 1037, 1045, 1057, 1075, 1091, 2011, 2501, 2504, 2539, 4038, 5001,
    6511, 6516, 6518, 6519, 6520, 6521,
]);

/* Text rules that always apply (the hotel API sends plain text, no code) */
const ALWAYS = [
    [/review ?hash|session.{0,30}expired|expired.{0,30}session|search.?expired|re-?run (the )?search|(booking ?id|keys?|price ?ids?|correlation ?id|option ?id).{0,60}(expired|invalid)|user mismatch/i, () => SESSION_EXPIRED],
    [/hold time.{0,20}expired|hold.{0,20}(expired|lapsed)/i, () => BY_CODE[1059]],
    [/blocking is not allowed|hold (is )?not allowed/i, () => BY_CODE[1087]],
    [/(invalid|expired) (or expired )?token|jwt (expired|malformed)/i, () => 'Your login session has expired. Please log in again.'],
    // browser storage full (very large search results, e.g. 1,500+ round-trip combinations)
    [/exceeded the quota|quotaexceeded|quota.{0,20}exceeded/i, () => 'This search found too many flights to load at once. Please narrow it down, for example with a preferred airline or Direct flights only, and search again.'],
    // browser could not reach our server
    [/failed to fetch|networkerror|network error|load failed|err_network|err_internet_disconnected/i, () => 'We could not reach our server. Please check your internet connection and try again.'],
];

/*
 * Rules for supplier text only. Our own messages already tell the customer
 * what to do ("... Please choose again.") and are more specific, so a
 * message with "please" in it is kept as it is.
 */
const BY_TEXT = [
    [/(no longer|not|isn'?t|un)\s*available|sold ?out|no (rooms?|inventory|availability)|fare (has )?changed|price (has )?changed|rate (has )?changed|room.{0,30}not found|option.{0,30}not found/i, (fallback) => unavailable(fallback)],
    [/too many requests|rate limit/i, () => BY_CODE[429]],
    [/invalid gstin|gst ?number.{0,20}invalid/i, () => BY_CODE[805]],
    [/invalid (email|mobile|phone)/i, () => BY_CODE[806]],
    [/passport.{0,40}(6|six) months/i, () => BY_CODE[1067]],
    [/duplicate (pax|passenger|traveller|name)/i, () => BY_CODE[1010]],
    [/too close to (the )?departure/i, () => BY_CODE[1152]],
];

/* Developer text, never shown as it is */
const TECHNICAL_TEXT = new RegExp([
    'bookingId is missing', 'payload', 'not configured', 'ECONN', 'ETIMEDOUT', 'ENOTFOUND', 'timeout of \\d+ms',
    'socket hang up', 'status code \\d{3}', 'Unexpected token', 'Cannot read prop', 'undefined', '\\bnull\\b',
    'exception', 'stack ?trace', '\\bsql\\b', 'sequelize', 'axios', '\\bjson\\b', '\\bapi ?key\\b', '\\bapikey\\b',
    'whitelist', '\\bip\\b', 'access denied', 'unauthori[sz]ed', 'forbidden', 'internal server', 'service unavailable',
    'bad request', 'do not retry', 'retry with', '\\b(hid|tjid|priceId|optionId|correlationId|reviewHash|bookingId)\\b',
    '\\b[A-Z]+(_[A-Z]+)+\\b', '%s', 'invalid request', 'data passed is wrong', 'backend error',
    'is missing', 'missing or invalid', 'validation failed', 'request failed',
].join('|'), 'i');

/* field names such as totalPrice / priceIds (case-sensitive, starts lowercase) */
const FIELD_NAME = /\b[a-z]+[A-Z][A-Za-z]*\b/;

const SUPPLIER_TEXT = /\btrip\s*jack('s)?\b\s*/gi;

const codeOf = (error) => {
    const raw = error?.response?.data?.errors?.[0]?.errCode ?? error?.errCode ?? error?.code ?? error?.errors?.[0]?.errCode ?? error?.data?.errors?.[0]?.errCode;
    const code = Number(raw);
    return Number.isFinite(code) && code > 0 ? code : null;
};

const textOf = (error) => {
    if (error == null) return '';
    if (typeof error === 'string') return error;
    return String(
        error.response?.data?.message || error.message || error.errMsg || error.details ||
        error.errors?.[0]?.message || error.data?.errors?.[0]?.message || ''
    );
};

export const friendlyError = (error, fallback = 'Something went wrong. Please try again.') => {
    const code = codeOf(error);
    if (code && BY_CODE[code]) {
        const known = BY_CODE[code];
        return typeof known === 'function' ? known(fallback) : known;
    }

    const text = textOf(error).replace(SUPPLIER_TEXT, '').replace(/\s{2,}/g, ' ').trim();

    for (const [pattern, toText] of ALWAYS) {
        if (pattern.test(text)) return toText(fallback);
    }

    if (code && TECHNICAL_CODES.has(code)) return fallback || TRY_LATER;
    if (!text || TECHNICAL_TEXT.test(text) || FIELD_NAME.test(text)) return fallback || TRY_LATER;

    if (!/\bplease\b/i.test(text)) {
        for (const [pattern, toText] of BY_TEXT) {
            if (pattern.test(text)) return toText(fallback);
        }
    }

    return text.charAt(0).toUpperCase() + text.slice(1);
};

/* Rewrite supplier `errors[]` inside a response we pass on to the browser */
export const friendlyErrors = (body, fallback) => {
    if (!body || typeof body !== 'object') return body;
    if (Array.isArray(body.errors)) {
        body.errors = body.errors.map((item) => ({
            ...(item?.errCode != null && { errCode: item.errCode }),
            message: friendlyError(item, fallback),
        }));
    }
    if (body.data && typeof body.data === 'object' && body.data !== body) friendlyErrors(body.data, fallback);
    if (body.error && typeof body.error === 'object') friendlyErrors(body.error, fallback);
    return body;
};

