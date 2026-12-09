import hotelService from '../services/hotelService';
import { slimHotel } from './hotelUtils';

/*
 * Live prices for a city, in parts.
 *
 * A big city has 2,000+ hotels. Asking for all of them in one request took
 * 40-45 s (20 supplier calls behind our server), close to the web server's
 * time limit, and the browser showed "Failed to fetch" when it was crossed.
 * Now the first hotels come in one small request and are shown at once; the
 * rest load in the background in parts of a few hundred, and further pages
 * of the city (Delhi has 5,700+ hotels) load on "Show more hotels".
 */

export const FIRST_PART = 100; // one supplier call: first results in a few seconds
export const NEXT_PART = 300; // background parts (3 supplier calls each)
export const PARALLEL_PARTS = 2;
export const MAPPING_PAGE_SIZE = 2000; // supplier maximum

/* hotel ids from the region API (several possible shapes) */
export const extractHids = (response) => {
    const hotels = response?.data?.hotels || response?.hotels || [];
    return [...new Set(
        (Array.isArray(hotels) ? hotels : [])
            .map((hotel) => hotel?.tjHotelId || hotel?.hotelId || hotel?.hid || hotel?.id)
            .filter(Boolean)
            .map(String)
    )];
};

const totalPagesOf = (response) =>
    Number(response?.data?.pageable?.totalPages ?? response?.pageable?.totalPages ?? 1) || 1;

const totalHotelsOf = (response) =>
    Number(response?.data?.pageable?.totalElements ?? response?.pageable?.totalElements ?? 0) || 0;

/* One page of hotel ids for a city / area (regionId) or a whole country */
export const fetchHotelIds = async ({ regionId, countryName, page = 0 }) => {
    const response = await hotelService.hotelIdsByRegion({
        ...(regionId && { regionIds: [String(regionId)] }),
        ...(countryName && { countryName }),
        page,
        size: MAPPING_PAGE_SIZE,
    });
    const totalPages = totalPagesOf(response);
    return {
        hids: extractHids(response),
        nextPage: page + 1 < totalPages ? page + 1 : null,
        totalHotels: totalHotelsOf(response),
    };
};

/* Live prices for some hotel ids -> slim hotels that have rooms */
export const fetchListing = async (hids, base) => {
    if (!hids.length) return [];
    const response = await hotelService.listing({ ...base, hids });
    const body = response?.data || {};
    const raw = body.data?.hotels || body.hotels || [];
    return (Array.isArray(raw) ? raw : [])
        .filter((hotel) => Array.isArray(hotel?.options) && hotel.options.length)
        .map((hotel) => slimHotel(hotel, base.correlationId));
};

/* Add hotels, without repeats */
export const mergeHotels = (current = [], more = []) => {
    const seen = new Set(current.map((hotel) => String(hotel.hotelId)));
    return [...current, ...more.filter((hotel) => {
        const id = String(hotel.hotelId);
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
    })];
};

/*
 * First results: the first part, and further parts while nothing with
 * rooms has been found yet (so a city is never shown as empty too early).
 * Returns { hotels, pending } (pending = ids still to check).
 */
export const fetchFirstHotels = async (hids, base, onProgress) => {
    let hotels = [];
    let rest = [...hids];
    let size = FIRST_PART;
    while (rest.length && !hotels.length) {
        const part = rest.slice(0, size);
        rest = rest.slice(size);
        hotels = mergeHotels(hotels, await fetchListing(part, base));
        onProgress?.(hids.length - rest.length, hids.length);
        size = NEXT_PART;
    }
    return { hotels, pending: rest };
};

/*
 * Background parts. onPart(newHotels, pendingLeft) after each round;
 * stop() returns true when the search changed. A failed part is skipped.
 */
export const fetchRemainingHotels = async (pending, base, { onPart, stop }) => {
    let rest = [...pending];
    while (rest.length && !stop()) {
        const parts = [];
        for (let i = 0; i < PARALLEL_PARTS && rest.length; i += 1) {
            parts.push(rest.slice(0, NEXT_PART));
            rest = rest.slice(NEXT_PART);
        }
        const found = await Promise.all(parts.map((part) => fetchListing(part, base).catch(() => [])));
        if (stop()) return;
        onPart(found.flat(), rest);
    }
};
