# Live search tests (search only)

These call the public search endpoints of the live API, one request at a time.
They never call review, book, payment or cancel.

| Command | What it checks |
|---|---|
| `node tests/live-search/search-tests.mjs flights` | 14 flight searches: time, response size, results, and whether the response is too big for browser storage |
| `node tests/live-search/search-tests.mjs hotels` | 14 cities and 3 hotel names: suggestions, hotel ids, live prices, room pricing |
| `node tests/live-search/progressive-test.mjs` | Big cities in parts (first 100 hotels, then 300 at a time): time to first results, total time, slowest request |
| `node tests/live-search/suggest-test.mjs` | Order of the destination suggestions (Singapore, Bali, Udaipur, Maldives...) with the current suggestion rules |

An optional second argument to `search-tests.mjs` is the API base URL (default `https://admin.travel-forex.com/api/v1`).
`suggest-test.mjs` imports `app/tripjack-hotels/hotelUtils.js`, so run it with a Node version that loads ES modules from `.js` files (Node 22+).
