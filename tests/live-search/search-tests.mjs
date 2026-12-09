/*
 * Search-only test run against the live public API (same calls the website makes).
 * NO review / book / payment calls. One request at a time.
 *
 *   node search-tests.mjs flights|hotels|all  [baseUrl]
 */
import fs from 'node:fs';

const BASE = process.argv[3] || 'https://admin.travel-forex.com/api/v1';
const MODE = process.argv[2] || 'all';
const OUT = new URL('./results-' + MODE + '.json', import.meta.url);
const STORAGE_LIMIT = 4.5 * 1024 * 1024; // what fit in browser sessionStorage in our Edge test

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mb = (n) => (n / 1024 / 1024).toFixed(2) + ' MB';

async function call(method, path, body, timeoutMs = 180000) {
    const started = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(BASE + path, {
            method,
            headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: 'https://travel-forex.com' },
            body: body ? JSON.stringify(body) : undefined,
            signal: controller.signal,
        });
        const text = await res.text();
        let json = null;
        try { json = JSON.parse(text); } catch { /* html error page */ }
        return {
            status: res.status,
            ms: Date.now() - started,
            bytes: Buffer.byteLength(text),
            json,
            snippet: json ? null : text.slice(0, 160).replace(/\s+/g, ' '),
            cors: res.headers.get('access-control-allow-origin'),
            server: res.headers.get('server'),
        };
    } catch (error) {
        return { status: 0, ms: Date.now() - started, error: error.name === 'AbortError' ? `client timeout ${timeoutMs}ms` : error.message };
    } finally {
        clearTimeout(timer);
    }
}

const iso = (d) => d.toISOString().slice(0, 10);
const plus = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return iso(d); };

/* ---------------- flights ---------------- */
const FLIGHTS = [
    ['Domestic one way DEL-BOM', [['DEL', 'BOM', 11]]],
    ['Domestic one way BLR-GOI', [['BLR', 'GOI', 12]]],
    ['Domestic round trip DEL-BOM', [['DEL', 'BOM', 11], ['BOM', 'DEL', 18]]],
    ['Domestic round trip CCU-IXB', [['CCU', 'IXB', 13], ['IXB', 'CCU', 17]]],
    ['International one way DEL-DXB', [['DEL', 'DXB', 11]]],
    ['International round trip DEL-DXB', [['DEL', 'DXB', 9], ['DXB', 'DEL', 16]]],
    ['International round trip BOM-LHR', [['BOM', 'LHR', 14], ['LHR', 'BOM', 24]]],
    ['International round trip DEL-BKK', [['DEL', 'BKK', 10], ['BKK', 'DEL', 15]]],
    ['International round trip BLR-SIN', [['BLR', 'SIN', 12], ['SIN', 'BLR', 19]]],
    ['International one way DEL-JFK', [['DEL', 'JFK', 20]]],
    ['Multi city DEL-BOM-GOI', [['DEL', 'BOM', 11], ['BOM', 'GOI', 14]]],
    ['RT DEL-DXB, 2 adults 1 child 1 infant', [['DEL', 'DXB', 9], ['DXB', 'DEL', 16]], { ADULT: '2', CHILD: '1', INFANT: '1' }],
    ['RT DEL-DXB, direct flights only', [['DEL', 'DXB', 9], ['DXB', 'DEL', 16]], null, { isDirectFlight: true }],
    ['RT DEL-DXB, preferred airline EK', [['DEL', 'DXB', 9], ['DXB', 'DEL', 16]], null, null, 'EK'],
];

function flightSummary(json) {
    const infos = json?.searchResult?.tripInfos || {};
    const keys = Object.keys(infos);
    const counts = Object.fromEntries(keys.map((k) => [k, Array.isArray(infos[k]) ? infos[k].length : 0]));
    return { keys, counts, success: json?.status?.success, message: json?.message, errors: json?.errors };
}

async function runFlights() {
    const rows = [];
    for (const [name, legs, pax, modifiers, airline] of FLIGHTS) {
        const payload = {
            searchQuery: {
                cabinClass: 'ECONOMY',
                ...(airline && { preferredAirline: [{ code: airline }] }),
                paxInfo: pax || { ADULT: '1', CHILD: '0', INFANT: '0' },
                routeInfos: legs.map(([from, to, d]) => ({ fromCityOrAirport: { code: from }, toCityOrAirport: { code: to }, travelDate: plus(d) })),
                searchModifiers: { isDirectFlight: false, isConnectingFlight: false, ...(modifiers || {}) },
            },
        };
        const r = await call('POST', '/tripjack/flight/search', payload);
        const s = r.json ? flightSummary(r.json) : {};
        const row = {
            name, status: r.status, ms: r.ms, size: r.bytes ? mb(r.bytes) : '-',
            tooBigForBrowser: (r.bytes || 0) > STORAGE_LIMIT,
            results: s.counts, success: s.success,
            message: s.message || s.errors?.[0]?.message || r.error || r.snippet || null,
        };
        rows.push(row);
        console.log(JSON.stringify(row));
        await sleep(1500);
    }
    return rows;
}

/* ---------------- hotels ---------------- */
const HOTEL_QUERIES = ['Delhi', 'Mumbai', 'Goa', 'Jaipur', 'Manali', 'Udaipur', 'Noida', 'Dubai', 'Bangkok', 'Singapore', 'London', 'Bali', 'Maldives', 'Pattaya'];
const NAME_QUERIES = ['Taj', 'Hyatt', 'Radisson'];

async function runHotels() {
    const rows = [];
    const checkIn = plus(14);
    const checkOut = plus(16);
    for (const q of NAME_QUERIES) {
        const r = await call('GET', `/tripjack/content/hotel-search?query=${encodeURIComponent(q)}&limit=6`);
        const row = { kind: 'hotel-name-suggest', query: q, status: r.status, ms: r.ms, count: r.json?.data?.length ?? null, first: (r.json?.data || []).slice(0, 3).map((h) => h.name), message: r.json?.message || r.error || r.snippet || null };
        rows.push(row);
        console.log(JSON.stringify(row));
        await sleep(500);
    }
    for (const q of HOTEL_QUERIES) {
        const row = { query: q };
        // 1. suggestions
        const s = await call('GET', `/tripjack/content/city-search?query=${encodeURIComponent(q)}&limit=15`);
        const list = s.json?.data || [];
        Object.assign(row, { suggestStatus: s.status, suggestMs: s.ms, suggestions: list.length, top: list.slice(0, 3).map((c) => `${c.cityName} [${c.regionType}] ${c.countryName}`), suggestError: s.json?.message || s.error || s.snippet || null });
        const pick = list[0];
        if (!pick) { rows.push(row); console.log(JSON.stringify(row)); continue; }
        row.picked = `${pick.cityName} (${pick.cityRegionId}, ${pick.countryName})`;

        // 2. hotel ids of the region (same as the website: size 2000)
        const h = await call('POST', '/tripjack/content/hids-by-region', { regionIds: [String(pick.cityRegionId)], countryName: pick.countryName, page: 0, size: 2000 });
        const hotels = h.json?.data?.data?.hotels || h.json?.data?.hotels || [];
        const hids = [...new Set(hotels.map((x) => String(x?.tjHotelId || x?.hotelId || x?.hid || x?.id || '')).filter(Boolean))];
        Object.assign(row, { hidsStatus: h.status, hidsMs: h.ms, hids: hids.length, hidsError: h.json?.message || h.error || h.snippet || null });
        if (!hids.length) { rows.push(row); console.log(JSON.stringify(row)); continue; }

        // 3. listing (live prices)
        const correlationId = `test${Date.now()}${Math.random().toString(16).slice(2, 8)}`;
        const l = await call('POST', '/tripjack/hotels/listing', { checkIn, checkOut, rooms: [{ adults: 2 }], currency: 'INR', correlationId, nationality: '106', timeoutMs: 13000, hids });
        const listed = l.json?.data?.data?.hotels || l.json?.data?.hotels || [];
        const withRooms = listed.filter((x) => Array.isArray(x?.options) && x.options.length);
        Object.assign(row, { listingStatus: l.status, listingMs: l.ms, listingSize: l.bytes ? mb(l.bytes) : '-', listed: listed.length, withRooms: withRooms.length, listingError: l.json?.message || l.error || l.snippet || null, cors: l.cors, server: l.server });

        // 4. pricing (room list on the hotel page) for the first 2 hotels with rooms
        row.pricing = [];
        for (const hotel of withRooms.slice(0, 2)) {
            const p = await call('POST', '/tripjack/hotels/pricing', { hid: String(hotel.hotelId), checkIn, checkOut, rooms: [{ adults: 2 }], currency: 'INR', correlationId: l.json?.data?.correlationId || correlationId, nationality: '106', timeoutMs: 13000 });
            const options = p.json?.data?.hotel?.options || p.json?.data?.options || p.json?.data?.data?.options || [];
            row.pricing.push({ hotel: hotel.name, status: p.status, ms: p.ms, options: Array.isArray(options) ? options.length : null, success: p.json?.data?.status?.success, error: p.json?.message || p.json?.data?.errors?.[0]?.message || p.error || p.snippet || null });
            await sleep(800);
        }
        rows.push(row);
        console.log(JSON.stringify(row));
        await sleep(1500);
    }
    return rows;
}

const result = { base: BASE, ranAt: new Date().toISOString() };
if (MODE === 'flights' || MODE === 'all') result.flights = await runFlights();
if (MODE === 'hotels' || MODE === 'all') result.hotels = await runHotels();
fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
console.log('saved', OUT.pathname);
