# Revamp 2027: Dean's desk

Status: **the home page since 2026-12-29** (Dean: "update my new site, push and commit"). `index.html` is the desk; its code is still in `src/lab/desk*`. `classic.html` is the site before 2027: browsers without 3D, and search engines, get it at the same address (see `createStage` in `src/lab/desk.ts`). Direction chosen by Dean (2026-12-25): the desk seen from above, after the Tiger / Mad Candy 3D reference. Reference: https://www.lsvp.com/ (Lightspeed). The device model does not change.

## 1. The idea in one line

The black void behind the device becomes a real place: Dean's desk, lit by the time of day where Dean is. The desk is seen from above. The device floats over it as the one working object, sunlight falls through blinds across everything, and the things around it are the menu.

## 2. What Lightspeed does (studied live, 2026-12-25)

| What you see | How it is made |
|---|---|
| A 3D room | **Pre-rendered pictures, not live 3D.** Stacked WebP renders (`/site/room3d/…`) with small cut-out layers for the lamp, shelf and desk. No Three.js in the scripts checked. |
| The light feels right | The room was rendered at about 35 different hours of the day. The page reads the visitor's clock and blends the two nearest. |
| The screen is alive | A video (832 × 624) masked to the CRT glass, with a "spill" picture that throws its light on the desk. |
| Objects you can open | Three labels with a + under real objects: rolodex = Team, computer = Recent Fundings, floppies = Companies. Each pile has nine small sprite frames for its hover motion. |
| Zooming into the computer | The room picture pushes in and the content is drawn on the glass. The address changes to a real page (`/funding`, `/about`, `/offices`). |
| Everything else | Plain, fast pages on near-black that carry the object's look: companies are floppy disks, people are rolodex cards. |
| Clean chrome | Header: Agent, logo, Menu. Footer: legal, tagline, four social icons. No scrolling at all: the home page is one screen high. |
| Phone | Its own upright crop of the room, not a squeezed desktop one. |
| Agent mode | `/agent` redraws the room in text characters and serves the content as Markdown. |

The page had loaded about 3.5 MB when measured, including pages it fetches ahead.

**Worth taking:** one screen, objects as navigation, three labels only, content pages that stay simple, light that follows the clock.
**Not worth taking:** the CRT, the wood cabin, orange, floppy disks. Those are theirs, and copying them makes the site look like a tribute.

## 3. Where dean-fi.my stands today

- **Strong:** the device (nobody else has it), the project pages, the figures, the copy, SEO.
- **Weak:** the device floats in an empty dark space, so the hero has an object but no world.
- **Crowded header:** brand, Share, Device / List switch, settings eye, Work with Dean.
- **Same content three times:** on the device screen, in the page copy beside it, and in the List view.
- **Two sites in one:** Device and List are separate modes, and the visitor has to choose before knowing why.
- **Hash addresses** (`#/work/kairma`): one page to a search engine, one preview card when shared.

## 4. The desk

Chosen: a plain grey desk pad (about 970 x 430 mm) on a wooden desk, seen from above, with the device lying on it. Not chosen: a floating device, a room seen from the side, a hook wall, a charging bay.

**Why it suits this site:** the device already faces the camera, and the camera already looks straight ahead. A desk behind it reads as a desk from above, so neither has to change. It is also further from Lightspeed than a room would be.

| Object | Opens | Notes |
|---|---|---|
| The device | Works, Events, About | Design unchanged but for its fourth key, removed on 2026-12-26 because there are only three pages. Live screen and keys, lies still on the pad |
| Paper sheet under the lamp | Process | The design process as one drawing. Pressed, it slides out and comes up to be read |
| Badge on the lanyard | Contact details | Dean's own card as a small screen with two pages. A touch changes the page through halftone dots. On the second page, the email row copies, and the WhatsApp and LinkedIn rows open |
| Cartridge box | Archive | A walnut box with a brass plate and black foam, holding one cartridge for each of the six archived projects, labelled in that project's own colours. Picking one plugs it into the slot under the device, and the screen shows that project |
| Smart watch | Nothing, it tells the time | Dean's own Xiaomi Watch S3 with his watch face, built to Xiaomi's sizes (case 47 mm, strap 22 mm wide narrowing to 20 mm, long side 124 mm). It rests on its own closed strap, and its screen must stay fully in view at every window size. The ring is clean: no numbers or marks. Everything on it is live (GMT+8): the time with a blinking colon, then the day and date, then Selangor with its temperature and sky, all plain text. Only the next prayer sits in a box, a pill with the green gradient, because it must stand out |
| Desk lamp | Its own switch | After Dean's photo: a flat black base with touch buttons, a hinge and an upright leg that leaves the frame. All four buttons work: on or off, half light (press again to go back), brighter and dimmer in five steps. They glow while the lamp is on. No words on screen, at Dean's request; screen readers still get names. On by itself after sunset; the visitor can switch it at any time |

Contact is in the header, the menu and on the badge's second page. The "About" label beside the badge opens the device's About page; touching the badge itself turns its page. Dressing: the pencil. The device manual sheets became the process sheet on 2026-12-26. The key card, lo-fi cartridge, screwdriver and screws left on 2026-12-26 because they did nothing.

**The pad:** Dean first asked for his own mouse pad (Crypto from Apex Legends, Sombra from Overwatch), saw it on the desk and found it too much. Plain grey was chosen over plain black because the device, badge, watch and lamp are all black and sank into a black pad. Dean asked for it slightly bigger (2026-12-27): it was 900 x 400 mm. Any deeper and its front edge runs behind the tagline.

**Light:** real time. The sun is where it is in Kuala Lumpur right now: sunrise and sunset are worked out from the date, and it crosses the window through the day, low and orange at the ends, high and white at noon. After sunset there is faint moonlight and the lamp comes on. A visitor's own choice for the lamp lasts until the next sunrise or sunset.

**Badge:** black glass in a slim graphite case. Page one: a black-and-white cut-out of Dean on black, and a blue panel with the name, role and a QR code to the site. Page two: full black with the studio name, a white D and three rows of contact details (email, WhatsApp, LinkedIn), as large as they fit; its resting dots are faint and stay clear of the text. The domain on it and in its QR code is 0xdean.dev. The change (1.25 s) breaks the page into a grid of dots that swell and shrink with drifting clouds, take on the next page's colours and close up into it. A few of the same dots drift in the empty parts of a resting page. It is a shader (`src/lab/deskBadge.ts`); the reference clip is stock footage and is not used.

**Watch data:** prayer times come from JAKIM's own e-Solat service (zone SGR01, Selangor: Shah Alam, Petaling, Gombak, Sepang), asked once a day for today and tomorrow, and are never worked out here. If JAKIM can't be reached the line stays off and is asked for again every five minutes. The weather comes from MET Norway's open forecast (CC BY 4.0), for Shah Alam, every 30 minutes; without it the line reads only "Selangor". **Before this goes live, the site needs a small credit: "Weather: MET Norway".**

**Screens in the dark:** each screen spills soft light on what lies around it, strongest with the lamp off and gone by day. The order is fixed: the device is brightest, then the badge, then the watch. The badge and watch turn themselves down and the badge goes warmer, as behind a blue-light filter.

**Small screens:** when the badge's contact page would be too small to read or partly cut off, the view moves in on the badge while that page shows.

**Breakpoint:** taller than 10:9 (width / height under 0.9) is the phone and tablet arrangement, everything else the wide one. A window that crosses it goes dark and starts again at the same place with the other arrangement.

**Phones:** a phone's page is short while the browser's bars show (393 x 659 on an iPhone 15, 375 x 553 on an iPhone SE). Dean's rule (2026-12-27): an object may run off the screen as long as enough of it shows to be recognised and tapped. So the tall arrangement has its own places: the sheet top left, the watch, the lamp top right, the device large in the middle, the badge bottom left, the cartridge box bottom right. `VIEW` in `src/lab/deskLayout.ts` says how much of the desk must fit, and `approach()` in `src/lab/desk.ts` sets the camera from it. The header lies above the objects' tap areas, and the top and bottom of the page are darkened so its text stays readable over the sheet and the badge. On its side a phone hides the tagline. Tablets held upright use the same arrangement.

**Speed on a phone (2026-12-27, production build, simulated: processor 4 times slower than this PC, 1.4 Mbit/s with 150 ms delay; not a real phone):**

| | Desk before | Desk now | Live site |
|---|---|---|---|
| First text | 1.8 to 2.1 s | 1.5 s | 1.3 to 1.5 s |
| Something to look at | 16.1 s | 2.2 s (a still picture) | 9.6 to 10.6 s |
| Live and ready to press | 16.1 s | 9.1 to 10.1 s | 9.6 to 10.6 s |
| Longest freeze while loading | 5.1 s | 0.8 to 1.0 s | 3.7 to 4.1 s |
| Downloaded | 881 KB | 989 KB | 621 KB |
| Graphics memory (estimate) | 179 MB | 124 MB | 39 MB |
| Work per second at rest, on this PC | about 580 ms | about 145 ms | about 340 ms |

- **Still picture:** `public/media/desk/still-*.webp`, seven hours of the day for each arrangement, taken from the real page by `scripts/desk/still.mjs`. A few lines in `index.html` choose one by Kuala Lumpur time and place it with the same sums as the live camera; `desk.ts` checks that they agree. The watch is blank in it, because its readings would be wrong. On desktop it matches the live desk to the pixel, on phones to within 3 px at the usual sizes and 6 px at the edges of a full-screen one. **Take them again after any change to the desk.**
- **Lighter on phones:** the two helper buffers (`seen` and the sun's shadow map) are half the size, with a larger shadow offset so edges do not shade themselves in stripes.
- **Calm at rest:** four seconds after the last touch the page draws 20 frames a second on phones, 30 on desktop, 4 with reduced motion. Any touch brings back the full rate (`stage.pace`).
- **Shorter freezes:** the desk is built in steps with pauses between them, the sheet's drawing is made once instead of twice, the key card and memory card the desk never shows are not built, and the shadows' shaders are prepared early.
- **Lost graphics:** a phone can take the graphics back, above all from a page in the background, and everything drawn on a canvas is then blank. The page reloads at the same address when that happens, unless it is under 20 seconds old. Without a connection it waits for one, because Chrome on Android would show a saved copy on which nothing works. If the graphics fail several times in a row, Chrome stops giving them to the page, and only the visitor can reload it.

**Testing on phones:** WebKit on Windows (Playwright) shows layout, fonts and errors as Safari does, but cannot draw tilted HTML, so the device's screen is blank there; that is the tool, not the page. The iOS Simulator needs a Mac. Android Studio on this PC has a virtual phone (`Medium_Phone_API_36.1`, Chrome 134). Checked on it 2026-12-27: the arrangement, taps on the sheet, the device, the badge, the lamp, the box and the menu, the Back button, and recovery with and without a connection. Its graphics process sometimes stops by itself. In one series, a minute per page: the desk 0 of 3, the live site 1 of 3, the desk forced to its full rate all the time 2 of 2; in earlier single runs the desk failed too. So this virtual phone does it to both sites, more often under steady drawing. What a real phone does is not known yet.

**Lanyard:** the strap follows real webbing: it lies flat where it is straight and rises onto its edge where it bends. Both sides leave the clip together, one runs on and the other flops over, and they meet at the back: it is one closed loop, so no window shape shows a cut end. The loop must stay inside the baked picture, or its far side smears in very wide windows.

## 5. How it is built

Half baked, half live, so it looks rendered but stays light.

- **Baked once in Blender (Cycles), as pictures:** the mat, wood, metal and plastic, soft room light, and the lamp's glow with its shadows. Three pictures per layout: room, sun without shadows, lamp. The process sheet moves, so it is live, and has two tiny pictures of its own: the same room and lamp light on plain white paper, seen even behind the things on it. The pictures are taken from one spot, so when the view moves in, places an object hid from that spot are filled from the surface just beyond it (`hidden()` in `src/lab/desk.ts`); otherwise the box would show a second rim.
- **Live in the browser:** the sun's direction and colour, the blinds, every shadow the sun casts, the rays and dust, the watch's head and face, the badge, the lamp switch, and the device.
- The pictures are projected from the bake camera onto bare copies of the same objects, so live shadows fall correctly over them.
- The e-ink screen is HTML, which 3D light cannot reach. The same blinds pattern is laid over it with a matching transform.
- Two layouts, wide and phone, each with its own pictures. A visitor loads one; the lamp picture loads when it is needed.
- To change a prop: edit `src/lab/deskProps.ts` or `deskLayout.ts`, open `lab/desk-export.html`, then run `scripts/desk/run.sh` and `scripts/desk/encode.sh`, and last `node scripts/desk/still.mjs`. Visitors never load Blender or the models' artwork.
- To change one prop without a whole bake: `run.sh --layout wide --crop l,t,r,b`, then `scripts/desk/patch.py`, which refuses to save if a seam would show.
- Measured at 1440 × 810 on an RTX 3060 laptop, GPU time per frame: about 1 ms in all, of which the desk is less than half. The badge screen adds nothing measurable. The screens' glow adds nothing measurable. Whole frame as a browser test times it, 2026-12-26 with the process sheet: 3.6 to 4.0 ms (3.45 before the sheet). Downloads: wide 334 KB, phone 123 KB, plus 119 KB for the badge and 55 to 112 KB for the lamp. **Not measured on a real phone or a weak laptop.**
- Without WebGL the page is replaced, at the same address, by `classic.html`, which opens in its List view. Without JavaScript the text in `<main>` shows (`scripts/seo/generate.mjs`). Old links (`#/work/…`, `#/stage/…`, `#/about`, `#/contact`) lead to the new places.
- The hour slider shows on the dev server only. The credits for the weather and the prayer times are at the foot of the menu.
- **Main address: `https://0xdean.dev`** (Dean, 2026-12-29), in the search tags, share cards, sitemap, robots and llms files. It is set in the heads of `index.html` and `classic.html`, `SITE` in `scripts/seo/generate.mjs`, `public/robots.txt`, `public/_headers` and `vercel.json`. Cloudflare serves it. `www.dean-fi.my` (Vercel) serves the same pages at its own address again: its permanent redirect to 0xdean.dev ran from 2026-12-29 and Dean had it removed on 2026-12-31, so browsers that visited in between may still jump until their cache is cleared. The canonical tag names 0xdean.dev on both.
- `index.html` carries the whole page as text in `<main>` for crawlers that run no scripts (many of the AI ones). Not in `<noscript>`: text readers skip that.

## 6. IA

**Now:** Hero → scroll → Console (Works, Events, About, Contact) + List view + detail pages.

**2027:**

```
/                 the desk (one screen, no scroll)
/works            all works, grouped by type, grid or list   ← today's List view
/works/kairma     project page                               ← today's detail page
/events           /events/<name>
/about            bio, how I work, tools and languages
/contact
menu              full screen, over the blurred desk
```

- The Device / List switch goes. The desk is the front door, and the pages are the list. That removes the choice and the third copy of the content.
- Old links (`#/work/…`, `#/stage/…`) redirect.
- Each page gets its own title, description and share picture, from the generator in `scripts/seo`.
- Menu: Works, Events, About, Contact in large type. Under them in small type: sound, music, motion, share. The settings eye and its tray go.

## 7. User flow

| Visitor | Today | 2027 |
|---|---|---|
| Client with 30 seconds | Scroll, find a project on the device, select, open | Works → pick a project |
| Recruiter | Scroll, About tab, read more | Menu → About |
| Event organiser | Scroll, tab 02, browse | Menu → Events |
| Ready to talk | Work with Dean | Contact, always in the header |
| Curious designer | Plays with the device | Same, plus a room to explore |

**The move that sells it:** clicking a label pushes the camera in on that object (about 800 ms), the address changes, and Back or Esc pulls out to the desk. For Works, the push-in lands on the device screen with the works list, as the Console does now. Scrolling or swiping on the desk does the same push-in, because people will try to scroll.

### The device push-in (built in the lab 2026-12-25, waiting for Dean's verdict)

Dean's direction: crisp like Lightspeed, no pixel filter on pictures, logos or transitions. The whole project lives on the screen and scrolls there; there is no separate project page. No "TYPE / BYTES" corners and no Read .md / Save / Copy link row, but the navigation stays.

- **Tabs:** 01 Works, 02 Events, 03 About, under the device's three keys. The open tab's key stays down and turns champagne. The shared device model still has four keys for the live site; `threeKeys()` in `deskLayout.ts` takes the last one off here.
- **Events (`#events`, 02):** nine rows, the city with the event's name on the left and Dean's role on the right. An event's page has its photos in full colour, what he spoke about, his conclusion and the organisers' logos.
- **About (`#about`, 03):** one page: bio, tools, languages. The coin leads to Contact.
- **Process (`#process`):** the paper sheet, not the device. Drawn as if Dean did it by hand: shaky boxes, single-stroke letters, doodled logos and a doodle of him at Review, all in one pen, with his real signature in blue at the bottom right and "2026-2027" under it, by the same pen at the same tilt. No printed logo on it. The step you are on is filled in, and the strip at the bottom explains it. Left alone, a dot runs along the lines and tells each step in turn; the first touch stops that. No numbers; the paper is heard sliding as it goes up and comes back. On the desk it is a 3D sheet so things can lie on it; off the desk the same drawing is HTML, sharp at any size. The way up: flat along the desk until it is out from under the lamp, then one curve towards you. The 3D sheet becomes the HTML one at 21 to 27% of the way, when it is above the watch and the lamp but not yet over the device's screen; the way back is the same in reverse. Until then the 3D sheet takes on the light of the HTML one, so the change can't be seen. Code: `src/lab/deskPlan.ts` (layout, movement) and `src/lab/deskHand.ts` (the pen: letters, doodles, signature; no font and no pictures). The signature is an outline traced from his scan by `scripts/desk/sign.py`.
- **Move:** the camera orbits the screen's centre (a straight line loses the device halfway). Instant with reduced motion.
- **Works:** the top five only, one row each: logo on the left, project type on the right. No middle column, no picture. The selected row turns to ink. The last row, "Archive", leads to the cartridge box.
- **Archive (`#archive`):** the view moves in on the box. A cartridge rises a little under the pointer. Picking one flies it to the slot, it clacks in, the view moves to the device and the screen opens that project. Back ejects it and returns to the box; Next swaps it for the next one. The address alone decides what is plugged in, so links and the browser's Back button always agree with the desk. With reduced motion everything is in place at once. Code: `src/lab/deskCarts.ts`.
- **Project page, top to bottom:** logo, link to the official site with its status, the animated drawing, Project details (folded), description, highlights, visual system.
- **Project details:** type, role, team, tools and stack are about the project, not its story, so they are one group folded inside a dotted outline, closed at first. It must not look like a button.
- **Progress:** a thin bar replaces the 01-04 row on project pages (the list keeps the row). No number.
- **Sections:** one long scroll. The strip where Lightspeed prints the file name is the section index (Overview, Highlights, Visual system): it follows the scroll and jumps on a press. Archive projects are one short page without it.
- **The drawing:** one signature drawing per project, one idea, no text, in the screen's ink plus that project's accent. Kairma has its own Keep vault with sealed scrolls riding out. Proposed for the rest: Hevium a coin landing on its star floor; Stashcube a card lifting off its cube; NARO one coin splitting into its pools; ASEAN Labs its own emblem; ENI app-chains snapping onto a hub; OpenCrew people placed into roles; PayGo request, 402, pay, OK; FlowFi two treasuries; Nikola three layers. Fortuna HK still needs an idea.
- **Menu inside the device:** the menu button stays while moved in; there is no Close. Its Contact goes to the badge and turns it.
- **Badge (`#badge`) (Dean, 2026-12-29):** where the badge lies too small to read or is cut off (phones, narrow windows), the first press moves in on its front, and each press after that turns it. Where it can be read on the desk it turns in place. Contact goes straight to the second page.
- **Watch (`#watch`) (Dean, 2026-12-29):** a press moves in on it, on any screen. Its crown (top right) is an easter egg with no label: it changes the time for a stopwatch and back, from the desk too. Up close the glass has reset and start or stop; nothing else stops it or puts it back, so it runs on behind the time and wherever the view goes. The watch's head is live 3D (`wrist` in `desk.ts`), as its baked picture is too coarse up close; the strap is still baked. It lies well clear of the device: any nearer, the device's gold knob looks like its crown up close (Dean). After changing its look, run `node scripts/desk/still.mjs`; after moving it, bake again.
- **Lost blocks (`#404`, `#blocks`) (Dean, 2026-12-29):** a path this site doesn't have leads to the device's screen, where "404" stands in blocks. Its 30 blocks are just three rows, so on Play they fall, fill them and clear, and a game of falling blocks starts. Arrow keys move, turn and lower, space drops; on a phone swipe, tap, drag down and flick down. The coin starts it and turns a piece. The best score is kept only in the visitor's browser (`dean-lost-blocks`). It waits while the menu is open. It is an easter egg too, with no label or hint: the device's gold knob, from the desk or moved in on the device, opens it at `#blocks` with "DEAN" in place of "404" (40 blocks, four rows; a new word must fill whole rows as well). On a phone the knob is out of view once moved in, so it is pressed from the desk, where its tap area is larger than it looks. Own name and own block patterns: never call it Tetris, its owners enforce the name. No sounds. The server still answers 200 at such a path; a real 404 status needs a Cloudflare setting, which Dean hasn't been asked for yet. Test swipes with real touch events, not a mouse.
- **Leaving:** Back, Esc, the device's back key, the browser's Back, or a press on the desk. Every view has its own address (`#works/kairma`, `#events/bali`, `#archive`, `#process`).
- **Menu:** 01 Works, 02 Events, 03 About, then Process and Contact without numbers. Below the sheet: sound as an icon (waves on, a cross off), with the weather and prayer time credits to its right (Dean, 2026-12-29). A champagne button; the sheet is built like the device, a dark body around a paper screen with rows that turn to ink.
- **Wheel:** the scroll area needs its own layer (`will-change: transform`). Without it Chrome cannot find it inside the tilted 3D screen, and the mouse wheel does nothing. Test scrolling with real wheel events, not `scrollTop`.
- **Sound:** four sounds, from three recordings Dean picked: the lamp's beep (any of its keys), a cartridge scraping in and clicking home, the slot letting it go, and paper for the process sheet. Nothing on the screens makes a sound, over a button or on a press, and neither do the device's keys or the badge. The cartridge is Pixabay 41208 (Nintendo DS cartridge); where the beep and the paper come from is not noted yet. `scripts/desk/sounds.py` cuts them into one file (22 KB WebM, 30 KB MP3); the recordings stay out of the repo. The click falls on the frame the cartridge seats (0.28 s after the scrape starts). On and off sits in the menu and shares the live site's setting. With reduced motion only the lamp is heard, as nothing else moves.
- **Code:** `src/lab/deskSound.ts` (sound), `src/lab/deskScreen.ts` (screen), `src/lab/deskKeep.ts` (Kairma's drawing), `src/lab/deskGame.ts` (Lost blocks), the "moving in on the device" block in `src/lab/desk.ts`.
- **Checking it:** the hidden Browser pane freezes CSS animations and videos. Use a headless Chrome for anything that moves.

## 8. Design system

| Part | Keep | Change |
|---|---|---|
| Type | Apfel Grotezk, Geist, JetBrains Mono | None: `docs/design-tokens.md` applies everywhere (Dean, 2026-12-25). Geist for header and labels; Apfel for the name (phones), slogan, menu and titles; mono for the device screen and readouts |
| Colour | Near-black, bone, champagne | Add room tones: walnut, brass, mat graphite, window blue. The interface itself stays neutral, the room supplies the colour |
| Header | Logo | Contact and Menu. The name is on the badge, so it shows here on phones only, where Contact is in the menu; wide screens keep it for screen readers and search engines (Dean, 2026-12-30) |
| Footer (new, desk only) | | Social icons only, none on phones. The slogan stands on the device's resting screen: it seemed to float in the footer (Dean, 2026-12-30) |
| Buttons | One filled champagne button | Used only on inner pages; on the desk, labels with a small + |
| Surfaces | Solid near-black pages | Menu is a small sheet built like the device |
| Page details | | Each page borrows its object: About as the badge, the contact page as the key card |
| Motion | Current easing | Add one signature move, the push-in; everything else quiets down |

Slogan, Dean's own line (new 2026-12-30): "AI doesn't have taste. Humans do."

Leaves the hero: scroll cue, Share, Device / List switch, settings eye, control callouts, big corner title, side paragraph (it moves to About and stays in the page's meta text).

## 9. Phases

The desk went live on `main` on 2026-12-29. The list below is the plan from before that.

1. **Look test.** Done; it became the home page.
2. **Greybox.** The real page with plain shapes instead of the room: header, footer, labels, push-in, menu. Proves the flow before any art is final.
3. **Structure.** Real addresses, redirects, pages moved over, Device / List removed.
4. **The desk.** Move it from the lab into the stage, weak-device settings.
5. **Life.** Hover motion on the objects, lamp and badge sounds.
6. **Finish.** Phone, reduced motion, speed, accessibility, SEO, then launch.

Later, if wanted: an `/agent` view. Dean's site already ships `llms.txt`, and it suits an AI-native designer.

## 10. Decisions needed

1. Does the look test beat today's hero? What should change?
2. ~~Mat colour~~ Decided 2026-12-26: a plain grey desk pad.
3. Name in the header: Muhammad Hasnuddin or Dean Studio?
4. Social links: only LinkedIn, WhatsApp and email are in the site today. Which others, with addresses?
5. OK to drop the Device / List switch?
6. ~~Where should Events live?~~ Decided 2026-12-26: on the device, key 02.

## 11. Risks

- **Looks like Lightspeed.** The look test decides; compare the two side by side.
- **Slow phones.** Light on a laptop, but test on a real phone before the greybox is final.
- **Too busy.** Every prop competes with the device. Remove one before adding one.
- **Search traffic during the address change.** Redirects and the sitemap ship in the same release.

## 12. Launch film

A before and after film is finished (2026-12-29), outside this repo, in the video factory project `deanfi-2027-launch` (its `HANDOVER.md` and `BOARD.md` hold the state). It films `index.html` and the live page as they are, so moving objects, renaming nodes or changing the camera here can break its shots: note such changes there.
