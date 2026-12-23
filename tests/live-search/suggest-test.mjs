import { mergeDestinationSuggestions, placeSubtitle } from '../../app/tripjack-hotels/hotelUtils.js';
const BASE = 'https://admin.travel-forex.com/api/v1';
const get = async (p) => (await (await fetch(BASE + p)).json()).data || [];
// the live server does not have the new country rows yet: add them like the new backend would
const COUNTRY = { maldives: 'MALDIVES', thailand: 'THAILAND' };
for (const q of (process.argv[2] ? process.argv.slice(2) : ['singapore', 'bali', 'udaipur', 'maldives', 'thailand', 'delhi', 'goa', 'mumbai', 'dubai', 'london', 'noida', 'taj', 'hyatt'])) {
    const cities = await get(`/tripjack/content/city-search?query=${q}&limit=15`);
    const hotels = q.length >= 3 ? await get(`/tripjack/content/hotel-search?query=${q}&limit=6`) : [];
    if (COUNTRY[q]) cities.unshift({ cityName: COUNTRY[q][0] + COUNTRY[q].slice(1).toLowerCase(), countryName: COUNTRY[q], regionType: 'COUNTRY', fullRegionName: `All hotels in ${COUNTRY[q][0] + COUNTRY[q].slice(1).toLowerCase()}`, matchRank: 0.4 });
    const list = mergeDestinationSuggestions(cities, hotels);
    console.log(`\n"${q}"`);
    list.slice(0, 7).forEach((item, i) => console.log(`  ${i + 1}. ${item.kind === 'HOTEL' ? '[hotel] ' + item.name + ' (' + [item.cityName, item.countryName].filter(Boolean).join(', ') + ')' : '[place] ' + item.cityName + ' — ' + placeSubtitle(item) + ' [' + item.regionType + ']'}`));
    await new Promise((r) => setTimeout(r, 300));
}
