# Photos needed

A shot list for swapping the stock photos for my own. JPG is best. Any phone photo works, and the site crops to fit.

## (a) Now: a hero photo of me

| What | Filename | Shape | Size |
|---|---|---|---|
| Me, outdoors or traveling, smiling, face clearly visible (no sunglasses ideally) | `assets/img/hero/cooper.jpg` | **Portrait** (taller than wide), about 4:5 | 1200 × 1500 px, under 250 KB |

**How to use it:** the hero is a postcard with the photo on the left and my note on the right. To swap the Barcelona skyline for my photo:
1. Save the photo as `assets/img/hero/cooper.jpg`, plus a smaller copy `assets/img/hero/cooper-800.jpg` (800 px wide).
2. In `index.html`, find the `<img>` inside `<figure class="hero-photo">` and the `<link rel="preload" as="image" …>` near the top. Change `barcelona` → `cooper` in all the paths.
3. Update `width="1200" height="1500"` and change the `alt` text to something like "Cooper grinning on a mountain trail".
4. Optional: add `object-position: center 30%;` to `.hero-photo img` in `css/styles.css` if the crop cuts off my head.
5. Remove the Barcelona row from `assets/img/CREDITS.md`.

Or just tell Claude: "use assets/img/hero/cooper.jpg as the hero photo."

## (b) After each trip: one photo of me at the landmark

**Landscape** (wider than tall), **4:3**, **1200 × 900 px**, under 250 KB, saved as `assets/img/postcards/{id}.jpg`:

| Trip | Filename | The shot |
|---|---|---|
| Lanzarote | `assets/img/postcards/lanzarote.jpg` | Me on the edge of a Timanfaya crater, or at Jameos del Agua |
| Madrid + Segovia | `assets/img/postcards/madrid.jpg` | Me with the friends under the Segovia aqueduct |
| Tromsø | `assets/img/postcards/tromso.jpg` | Me under the northern lights (tripod, long exposure) |
| Granada + the Alpujarras | `assets/img/postcards/granada.jpg` | Me at the Mirador de San Nicolás with the Alhambra behind |
| Porto + Douro Valley | `assets/img/postcards/porto.jpg` | Me on the top deck of the Dom Luís I bridge |
| Morocco: Sahara desert tour | `assets/img/postcards/morocco.jpg` | Me on a dune in Erg Chebbi at sunrise (camel optional) |
| Cappadocia | `assets/img/postcards/cappadocia.jpg` | Me in the balloon basket over the fairy chimneys |
| Amalfi, Florence + Rome | `assets/img/postcards/italy.jpg` | Me on the Path of the Gods, or at Piazzale Michelangelo over Florence |
| Madeira | `assets/img/postcards/madeira.jpg` | Me on Pico do Areeiro at sunrise above the clouds |
| Algarve coast | `assets/img/postcards/algarve.jpg` | Me inside the Benagil cave |
| Picos de Europa | `assets/img/postcards/picos.jpg` | Me at Lago Enol, or on the Ruta del Cares |
| Business trip: Gulf + Cairo | `assets/img/postcards/business-trip.jpg` | Me at the Giza pyramids, or at the Edge of the World outside Riyadh |
| Rwanda | `assets/img/postcards/rwanda.jpg` | Me on the gorilla trek in the Virungas |

Then set the trip's `status` to `"done"` and add the `postcard` object. The README has the exact steps.

## Replacing a trip's *stock* image with my own

Want my own photo on the trip card too, not just in Postcards home? Nine cards (Lanzarote, Tromsø, Porto, Cappadocia, Madeira, the Algarve, the Picos, the business trip and Rwanda) show drawn illustrations for now, so those are the first to swap.
1. Make a **landscape 3:2** version: `assets/img/trips/{id}.jpg` at **1200 × 800**, plus `assets/img/trips/{id}-800.jpg` at **800 × 533**. Both are required, and the data check fails if either is missing.
2. Overwrite the existing files with the same names. No code changes are needed.
3. Update that trip's `imageAlt` in `data/trips.json` (e.g. "Cooper on Pico do Areeiro") and delete its row from `assets/img/CREDITS.md`.

**Resizing on a Mac:** open the photo in Preview → Tools → Adjust Size → width 1200 → File → Export as JPEG at about 75% quality. Or just ask Claude to resize it.
