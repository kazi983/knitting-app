# App tour

A walk through each screen of Knitting App. The app is mobile-first, so the screenshots are taken on a phone-sized screen. The bottom navigation switches between the five screens.

## Favorites

<img src="../images/favorites.png" alt="Favorites list with type and status filters" width="300">

Save the videos, patterns and articles you knit from, in one place.

- Search by title, and filter by type (video, pattern, article, other) and by status (on the needles, done).
- YouTube links show the video thumbnail.
- Each card opens a detail page and can be edited or deleted.
- Favorites are stored per user, so this screen needs sign-in. Sign-in is passwordless: you enter a 6-digit code sent by email.

## Needle sizes

<img src="../images/needles.png" alt="Needle size chart with 3.0 mm selected" width="300">

Needle sizes are written differently in each country. Select a size in mm to see the US, UK and Japanese sizes for it.

- Japanese sizes step by 0.3 mm, so they often have no exact US or UK match. The chart shows **Same size** when the sizes match and the **closest size** (with the difference in mm) when they do not. Cells without a match show "—".
- The data sources are listed under the chart.

## Yarn weights

<img src="../images/yarn.png" alt="Yarn weight chart with category 4 expanded" width="300">

Yarn weights use the Craft Yarn Council categories 0–7, with the UK and Japanese names next to each.

- Select a category to see the suggested needle sizes and the gauge (stitches per 10 cm).
- Categories do not match exactly across countries or brands, so every value is a guideline. The data sources are listed under the chart.

## Knitting terms

<img src="../images/terms.png" alt="Search results for k2tog" width="300">

An English–Japanese dictionary of knitting terms.

- Search in English, Japanese or by abbreviation (for example `k2tog`).
- Each entry shows the Japanese term with its reading, a short explanation and its category.
- Where US and UK terms differ, both are listed (bind off / cast off).

## Counter

<img src="../images/counter.png" alt="Counter showing row 6 and 34 stitches" width="300">

A row and stitch counter for the project on your needles.

- **+1 stitch** is the large button so it is easy to tap while knitting; **−1 stitch** undoes a mistake.
- **Next row** moves to the next row and starts the stitch count again.
- The count is saved on the device only (IndexedDB), so it does not need sign-in and keeps working offline.

## Works offline

The app can be installed to the home screen. The needle and yarn charts, the dictionary and the counter work without a connection. Favorites need the server, so they show a message when you are offline.
