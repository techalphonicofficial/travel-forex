/*
 * One wording for traveller / guest counts everywhere:
 *   paxParts({ adults: 2, children: 2, infants: 1 })  -> "2 Adults, 2 Children, 1 Infant"
 *   travellerText(...)                                  -> "5 Travellers (2 Adults, 2 Children, 1 Infant)"
 *   guestText(rooms)                                    -> "2 Rooms · 3 Guests (2 Adults, 1 Child)"
 * Counts can be { adults, children, infants } or TripJack paxInfo { ADULT, CHILD, INFANT }.
 */

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

export const paxCounts = (value = {}) => ({
    adults: Number(value.adults ?? value.ADULT ?? 0) || 0,
    children: Number(value.children ?? value.CHILD ?? 0) || 0,
    infants: Number(value.infants ?? value.INFANT ?? 0) || 0,
});

export const paxParts = (value) => {
    const { adults, children, infants } = paxCounts(value);
    return [
        adults && plural(adults, 'Adult', 'Adults'),
        children && plural(children, 'Child', 'Children'),
        infants && plural(infants, 'Infant', 'Infants'),
    ].filter(Boolean).join(', ');
};

export const paxTotal = (value) => {
    const { adults, children, infants } = paxCounts(value);
    return adults + children + infants;
};

/* "1 Traveller" for one person, else the total with the split */
export const travellerText = (value) => {
    const total = paxTotal(value) || 1;
    const head = plural(total, 'Traveller', 'Travellers');
    return total > 1 ? `${head} (${paxParts(value)})` : head;
};

export const guestText = (rooms = [], { withRooms = true } = {}) => {
    const list = Array.isArray(rooms) ? rooms : [];
    const counts = list.reduce((acc, room) => ({
        adults: acc.adults + (Number(room?.adults) || 0),
        children: acc.children + (Number(room?.children) || 0),
    }), { adults: 0, children: 0 });
    const total = counts.adults + counts.children;
    const guests = `${plural(total, 'Guest', 'Guests')}${total > 1 ? ` (${paxParts(counts)})` : ''}`;
    return withRooms ? `${plural(list.length || 1, 'Room', 'Rooms')} · ${guests}` : guests;
};
