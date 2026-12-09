const BASE = 'https://admin.travel-forex.com/api/v1';
const post = async (p, body) => { const t = Date.now(); const r = await fetch(BASE + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); const j = await r.json().catch(() => null); return { status: r.status, ms: Date.now() - t, j }; };
const d = new Date(); d.setDate(d.getDate() + 14); const checkIn = d.toISOString().slice(0, 10); d.setDate(d.getDate() + 2); const checkOut = d.toISOString().slice(0, 10);
const CASES = [['Delhi', { regionIds: ['725862'], countryName: 'India' }], ['Bangkok', { regionIds: ['727326'], countryName: 'THAILAND' }], ['Dubai', { regionIds: ['147862'], countryName: 'United Arab Emirates' }], ['Maldives (whole country)', { countryName: 'MALDIVES' }]];
for (const [name, filter] of CASES) {
    const start = Date.now();
    const m = await post('/tripjack/content/hids-by-region', { ...filter, page: 0, size: 2000 });
    const hids = [...new Set((m.j?.data?.hotels || []).map((h) => String(h.tjHotelId)))];
    const pg = m.j?.data?.pageable || {};
    const base = { checkIn, checkOut, rooms: [{ adults: 2 }], currency: 'INR', correlationId: 'prog' + Date.now(), nationality: '106', timeoutMs: 13000 };
    const listing = async (part) => { const r = await post('/tripjack/hotels/listing', { ...base, hids: part }); return { ...r, hotels: (r.j?.data?.hotels || []).filter((h) => h.options?.length).length }; };
    // first part (100), then parts of 300, two at a time
    const first = await listing(hids.slice(0, 100));
    const firstAt = Date.now() - start;
    let rest = hids.slice(100); let total = first.hotels; let slowest = first.ms; let failed = first.status !== 200 ? 1 : 0; let calls = 1;
    while (rest.length) {
        const parts = [rest.slice(0, 300), rest.slice(300, 600)].filter((p) => p.length); rest = rest.slice(600);
        const res = await Promise.all(parts.map(listing));
        res.forEach((r) => { total += r.hotels; slowest = Math.max(slowest, r.ms); failed += r.status !== 200 ? 1 : 0; calls += 1; });
    }
    console.log(JSON.stringify({ name, totalHotelsInArea: pg.totalElements, pages: pg.totalPages, page1Ids: hids.length, firstResultsAfterSec: +(firstAt / 1000).toFixed(1), firstHotels: first.hotels, allDoneAfterSec: +((Date.now() - start) / 1000).toFixed(1), hotelsWithRooms: total, requests: calls, slowestRequestSec: +(slowest / 1000).toFixed(1), failedRequests: failed }));
    await new Promise((r) => setTimeout(r, 2000));
}
