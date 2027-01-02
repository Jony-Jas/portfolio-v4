# Jony Jas, portfolio v4

A beach you walk down. The cover is drawn in the sand with a stick, a wave turns the page, footprints lead you to the sea, and a red crab comes along.

Every word on the site, and which sections show up, comes from one file: [content/site.json](content/site.json).

## Start

You need Node 20.19 or 22.12 and newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. Every time you save `site.json`, the page reloads.

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the site while you work on it |
| `npm run check` | Reads `site.json` for typos, missing files and leftover placeholders |
| `npm run build` | Writes the finished site to `dist/` |
| `npm run preview` | Shows what is in `dist/`, at http://localhost:4173 |

In VS Code, hover any key in `site.json` to see what it does, and press Ctrl+Space for suggestions. The hints come from [content/site.schema.json](content/site.schema.json).

## Before you publish

`npm run check` lists what is still a stand-in. This is left:

1. `"site": { "url" }` says `https://www.jonyjas.com`. Change it if the site gets another address. Search engines and shared links use it ([why](#search-engines)).
2. The sections `blog` and `words` are hidden, because they only hold samples. Write your own and set `"show": true`.

## Show, hide and move sections

Each block in `"sections"` is one stretch of the beach.

```json
{ "id": "words", "type": "words", "show": false, "nav": "Kind words", "title": "Kind words" }
```

- **Hide it:** `"show": false`. It leaves the page, the menu and the map. Set it to `true` and it is back.
- **Menu:** `"nav": "Blog"` puts it in the menu, `"nav": false` keeps it out. The map always lists every section that is shown.
- **Move it:** move the whole block up or down. The cover always comes first and the sea always comes last.
- **Add another:** copy a block and give it a new `"id"`. You can use every type more than once, except the cover and the sea.

| Type | What it is | What goes in |
| --- | --- | --- |
| `hero` | The cover | `greeting`, `name`, `intro`, `portrait`, `actions` |
| `about` | What the first wave leaves behind | `lead` (large), `text` |
| `treasure` | Achievements, buried under an X | `showFirst`, `postcard`, `items`: `title`, `text`, `meta`, `url` |
| `skills` | Icons drawn in the sand, one inner list for each line | `items`: `name`, `icon` |
| `background` | Planks, and a kiosk that chalks up what they stand for | `items`: `icon`, `title`, `text`, `output`, `url` |
| `projects` | One surfboard for each project | `showFirst`, `moreLink`, `items`: `title`, `text`, `tags`, `url`, `board` |
| `journey` | Flags along the footprints | `items`: `when`, `title`, `text` |
| `gallery` | Photos to pick up and throw | `items`: `image` or `scene`, `caption`, `alt` |
| `blog` | Postcards | `items`: `title`, `date`, `text`, `url`, `image` or `card` |
| `words` | Kind words from shells | `items`: `quote`, `name`, `role` |
| `sandpad` | A patch of sand to draw in | `intro`, `clear` |
| `text` | A plain page for anything else | `lead`, `text`, `items`, `action` |
| `sea` | The end, with the contact form | `email`, `web3formsKey`, `signature`, `copyright` |

A link with an empty `"url"` is not shown, so nothing on the page leads nowhere. Links to other pages, your resume included, open in a new tab. Mail links open the mail app.

### How many projects and achievements

`"showFirst": 3` in the `projects` section is the number of boards on the beach. Set it to anything from 1 to 6. The first ones in the list are shown, the others wait in `site.json` and stay off the page.

`"showFirst": 4` in the `achievements` section does the same there, with no upper limit. Leave it out and all of them are shown.

The button under the projects leads to your GitHub: `"moreLink": "github"` takes the address of that link from `"social"`. Write a full address to send people somewhere else, or `""` for no button.

The boards come in six patterns: `sunset`, `wave`, `classic`, `palm`, `retro` and `reef`. Leave `"board"` out and they take turns.

### What the chalk writes

Each plank in the `background` section has an `"output"`, and that is what goes on the board:

```json
"output": [
  ["College", "Name of your college"],
  ["CGPA", "8.92 / 10"],
  "A line without a label works too."
]
```

Add a `"url"` and a link appears below it. The board grows with your longest answer. The chalk knows the Latin alphabet and all digits; anything else, like Tamil or Hindi, is printed instead of drawn.

### A page for something new

`text` takes whatever does not fit the other types:

```json
{
  "id": "talks",
  "type": "text",
  "show": true,
  "nav": "Talks",
  "title": "Talks",
  "lead": "One large sentence.",
  "text": "A paragraph.\n\nAnother paragraph.",
  "items": [
    { "title": "Name of the talk", "text": "Where and when.", "url": "https://…", "linkLabel": "Watch it" }
  ]
}
```

## Pictures

Put files in `public/` and write their address with a slash in front: `public/photos/goa.jpg` is `"/photos/goa.jpg"`.

- **Your portrait** is `public/portrait.webp`, pressed into the sand. Only its light and shadow are used, so it takes on the colour of the beach. To swap it, use a square picture of a sand carving lit from the top left, with the face in the middle. The corners are never seen.
- For a normal photo in a white frame, add `"look": "photo"`. For the line drawing from before, write `"portrait": { "drawing": "portrait.svg", "alt": "…" }`.
- **Gallery and blog** use drawn scenes until you add an `"image"`. Square photos fit the gallery best.
- **Shared links** show `public/share.jpg`, 1200 × 630. Replace it when your cover changes.

Always fill in `"alt"`: one sentence on what the picture shows, for people who cannot see it.

## Icons and drawings

Every file in [content/drawings](content/drawings) is an icon. `"icon": "python"` is `python.svg`. A skill without a drawing gets its initials in a ring, so you can add the name first and draw later.

To draw one, save an SVG made of lines only, on a 100 × 100 canvas. Each path is one stroke of the stick, drawn in the order it is written:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#000" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
  <path d="M8 20H92V80H8V20"/>
  <path d="M8 22L50 56L92 22"/>
</svg>
```

Headings are written with a stick too. It knows the Latin alphabet with its accents. An emoji or a Tamil letter in a title comes out as a question mark, and `npm run check` tells you.

## Contact form

The form sends through [Web3Forms](https://web3forms.com), which mails every note to you. The free plan covers 250 notes a month.

1. Enter your email address on web3forms.com. They send you an access key.
2. Paste it into the `contact` section:

```json
"web3formsKey": "1a2b3c4d-1a2b-1a2b-1a2b-1a2b3c4d5e6f"
```

3. Send yourself a note to try it. Look in the spam folder the first time.

The key is meant to be public: all it can do is send mail to you.

If a note cannot be sent, because the visitor is offline, the key is wrong or the month is used up, their mail app opens with the same note in it. Next to it they find your address and a button that copies the note, in case no mail app opens. As long as the key is empty, the form always works that way.

## Logo

The snorkel in the lifebuoy is drawn in [src/render/art/logo.js](src/render/art/logo.js). Ready-made files for everything else are in [brand/](brand):

| File | For |
| --- | --- |
| `logo.svg` | Any size from 40 pixels up |
| `logo-small.svg` | 32 pixels and less, with a thicker J |
| `logo-navy.svg`, `logo-cream.svg` | One colour, for stamps, prints and watermarks |
| `logo-name.svg`, `logo-name-cream.svg` | With your name, for light and for dark backgrounds |
| `png/` | The same as pictures, 16 to 2048 pixels, see-through |
| `app/` | Square app icons, 180 to 1024 pixels, and one for Android that may be cut to any shape |
| `social/` | A profile picture on sand |

The browser tab uses `public/favicon.svg` and `favicon.ico`, phones use `public/apple-touch-icon.png`. `public/favicon.png` is for Google, which asks for more than 48 pixels. Google keeps its own copy of the icon, so a new one can take a few weeks to show up in search results.

## The beach

`"beach"` switches the effects on and off: `flood` (the wave that turns the page), `footprints`, `crab`, `gull`, `sound`, `stepsCounter`. `handwriting` picks the hand for the headings: `tech`, `elfin` or `script`.

`"colors"` repaints everything, the water included. Name only what you want to change:

```json
"colors": { "sand": "#f0cfc0", "shallow": "#c9b8f0", "mid": "#8f7fe0", "deep": "#5d4bb0" }
```

All colour names are in [src/styles/tokens.css](src/styles/tokens.css). Write `--sand-light` as `sandLight`.

`"labels"` holds the small words around your content, like the form and the map, in case you want the site in another language.

The board at the end of the beach has broken in two. One half carries `"copyright"` from the `contact` section, the other `"labels": { "links": { "home": "Back to shore" } }`.

## Put it online

`npm run build` makes `dist/`, a plain static site. Upload it to Netlify, Vercel, Cloudflare Pages or GitHub Pages. It also works from a sub-folder, so `name.github.io/portfolio/` is fine.

## Search engines

All your words are in the page itself, so search engines can read them without running anything. What they show comes from `"site"`:

| Key | What it does |
| --- | --- |
| `title` | The headline in the search results. Keep it under 60 characters |
| `description` | The text below it. Keep it under 160 characters |
| `jobTitle` | Your profession, in the facts about you |
| `url` | The address of the site. Turns on the canonical link, `sitemap.xml` and the picture for shared links |

The build also writes `robots.txt` and the facts about you in the form search engines understand: name, profession, skills and social links. They come from the same sections people see, so there is nothing to keep up to date twice.

Once the site is online:

1. Add it in [Google Search Console](https://search.google.com/search-console) and hand in the address of your `sitemap.xml`. That is the quickest way to be found.
2. Keep a section hidden while it holds samples. Search engines read them too.
3. `robots.txt` only counts at the top of a domain. In a sub-folder like `name.github.io/portfolio/` nobody looks for it, and nothing is lost without it.

If you want to write `robots.txt` or `sitemap.xml` yourself, put your own file in `public/`.

## Where things are

| Folder | What is in it |
| --- | --- |
| `content/` | Your words, the drawings, the hints for your editor |
| `public/` | Files that are copied as they are: resume, photos, share picture |
| `brand/` | Your logo in every size. The site itself does not use this folder |
| `src/render/` | Turns `site.json` into HTML when you build. One function for each section type, in `sections.js` |
| `src/client/` | What moves: `tide.js` (scrolling and the wave), `crab.js`, `steps.js` (footprints), `carve.js` (the stick), `engrave.js` (words cut into wood), `gl/` (sand and water) |
| `src/styles/` | The looks. Colours, sizes and speeds are in `tokens.css` |

Someone who asked their system for less motion gets the whole site without the flood and the following crab. Without WebGL or JavaScript everything can still be read.

## Credits

Built with [GSAP](https://gsap.com), [Lenis](https://github.com/darkroomengineering/lenis) and [Vite](https://vite.dev). Fonts: Shrikhand, Anek Latin, and the single-line EMS fonts for the stick. Their licences are in [public/licenses.txt](public/licenses.txt), which is published with the site because the fonts ask for that.
