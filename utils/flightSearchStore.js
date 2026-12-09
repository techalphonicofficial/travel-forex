/*
 * Last flight search of this tab.
 *
 * International round trips return 1,000-3,000 fare combinations (6-14 MB),
 * more than sessionStorage can hold (~5 MB, the save failed with
 * "exceeded the quota"). So:
 *   - sessionStorage keeps the small part (search form, request, time)
 *     under the same key as before, plus `responseId`;
 *   - the supplier response stays in memory (moving between pages of the
 *     app) and in IndexedDB (after a page reload, no practical size limit).
 */

export const FLIGHT_SEARCH_KEY = 'tripjack_flight_search';

const DB_NAME = 'tf_flight_search';
const STORE = 'responses';

let current = null; // { id, response }

const openDb = () => new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB not available'));
        return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
});

const withStore = async (mode, work) => {
    const db = await openDb();
    try {
        return await new Promise((resolve, reject) => {
            const tx = db.transaction(STORE, mode);
            const result = work(tx.objectStore(STORE));
            tx.oncomplete = () => resolve(result?.result);
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
        });
    } finally {
        db.close();
    }
};

/* only the latest search is kept */
const putResponse = (id, response) =>
    withStore('readwrite', (store) => {
        store.clear();
        store.put(response, id);
    });

const getResponse = (id) => withStore('readonly', (store) => store.get(id));

/* Save a search ({ search, tripType, segments, request, response, ... }); returns it with responseId */
export const saveFlightSearch = (saved) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const { response, ...meta } = saved || {};
    current = { id, response };
    sessionStorage.setItem(FLIGHT_SEARCH_KEY, JSON.stringify({ ...meta, responseId: id }));
    putResponse(id, response).catch(() => {
        /* no IndexedDB (private window): results stay in memory for this tab */
    });
    return { ...meta, responseId: id, response };
};

/* Small part from sessionStorage (no response) */
export const readFlightSearchMeta = () => {
    try {
        return JSON.parse(sessionStorage.getItem(FLIGHT_SEARCH_KEY) || 'null');
    } catch {
        return null;
    }
};

/* Response without waiting: in the saved object (older saves) or in memory */
export const flightResponseNow = (meta) => {
    if (!meta) return null;
    if (meta.response) return meta.response;
    return current && current.id === meta.responseId ? current.response : null;
};

/* Full search (meta + response); after a reload the response comes from IndexedDB. null if lost */
export const loadFlightSearch = async (meta = readFlightSearchMeta()) => {
    if (!meta) return null;
    const now = flightResponseNow(meta);
    if (now) return { ...meta, response: now };
    if (!meta.responseId) return null;
    try {
        const response = await getResponse(meta.responseId);
        if (!response) return null;
        current = { id: meta.responseId, response };
        return { ...meta, response };
    } catch {
        return null;
    }
};
