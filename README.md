# Liwa Live · Two tents away

**A visitor can walk past a weaving demonstration without ever seeing the artisan. If they do meet, how will they find that maker again when they get home?**

At Liwa International Festival in Al Dhafra, a craft seller has a short window to reach visitors. Liwa Live lets the seller announce a demonstration, show how a product is made and keep taking questions after the festival. The visitor follows a live pin into a 3D tent, inspects the basket and saves the maker. Later, they can ask for a different size and receive a reply.

The festival is large. The last edition drew [more than 700,000 visitors, with 274,440 at Liwa Village](https://en.aletihad.ae/amp/news/culture/4646231/liwa-international-festival-2026--liwa-2026--highlights-al-d). One maker in one tent is easy to miss.

**Team CyberSound · Tatweer Hackathon 2026 · Track 2 — Community**

[Open the MVP](https://liwa-live.onrender.com/) · [Demo video, 1:46](https://drive.google.com/file/d/1LLwiZKpJzy7qIyRBcb2Y1-rICYSo66I1/view?usp=sharing) · [Try the basket in Tent 01](https://liwa-live.onrender.com/#tent-1) · [Seller studio](https://liwa-live.onrender.com/#sell) · [Tested source](https://github.com/Abdulrahman-Drizi/liwa-live/tree/a3673f1700cac18d519d326890e9f03c5e4e4c9d) · [Public deployment test](https://github.com/Abdulrahman-Drizi/liwa-live/actions/runs/50296857432) · [Proof file for judges](JUDGES.md)

> `main` now holds the deployed version. The December 18 walkthrough tested release `a3673f1` in two independent browser sessions. For the full demo use the visitor link generated in Sell.

## Changes since Milestone 3

- Added a walkable village, a short introduction and booth details anchored to the selected label. The visitor can plan a route and switch between English and Arabic.
- Added a printable booth code, a visitor passport and a seller dashboard that distinguishes self-reported visits from confirmed codes.
- Opened the After Liwa souk with private questions and seller replies. A visitor can return to the same maker after a demonstration ends.
- Added optional AI product reconstruction from multiple views. [A separate generation test](https://github.com/Abdulrahman-Drizi/liwa-live/actions/runs/50269094076) used rendered basket views. The live walkthrough works without generating a model.
- Acted on feedback from two students: a clearer live pin, a live banner on the booth page, save confirmations and a phone map hint. See [Evidence from real users](#evidence-from-real-users).
- Merged the deployed branch into `main` and added [JUDGES.md](JUDGES.md), with a data flow diagram and a list of what is live and what is sample data.

## Try it in two minutes

No sign-in or AI key required. Use two phones or one regular window and one private window. The free API may need time to wake up.

1. **Seller** — Open **Sell → Create demo workspace**. Copy the visitor link to the second device. Each workspace has its own Tent 01, programme and inbox.
2. **Visitor** — Open that link and watch Palm & Thread. On the seller phone, press **Start demonstration**. The weaving pin changes to **Live now** on the next update.
3. **Visitor** — Tap the pin, follow the virtual route or choose **Explore booth**. Listen to the introduction, rotate the basket to find the handle attachments and save the maker.
4. **At the tent** — The seller opens **Booth QR**. Scan with the visitor phone and confirm, or enter the displayed code under **Booth check-in**. Use the same browser to link earlier discovery to this check-in.
5. **Back home** — Reopen the visitor link in that browser. Choose **Discover → After Liwa · Souk → Ask the seller**. Try “Can you make a smaller basket?” The seller opens **Sell → Seller impact** and replies. Tap **Refresh replies** on the visitor phone.

## What the prototype demonstrates

| Question | Evidence to inspect |
| --- | --- |
| Can a seller change what another visitor sees? | [Two-session browser test](https://github.com/Abdulrahman-Drizi/liwa-live/blob/a3673f1700cac18d519d326890e9f03c5e4e4c9d/tests/browser.cjs) starts a demonstration, checks the live pin and publishes a seller profile and a GLB. |
| Can someone return and get an answer? | The same test sends a question from the souk and checks that the original visitor sees the seller’s reply. |
| Can a seller tell a save from a check-in? | [Community tests](https://github.com/Abdulrahman-Drizi/liwa-live/blob/a3673f1700cac18d519d326890e9f03c5e4e4c9d/tests/test_community.py) cover duplicate and invalid codes, access to messages and seller-only actions. Browser tests use the check-in link. A physical camera scan remains to be tested. |
| What changed after team review? | The opening map needed an explanation and the old bottom card separated details from the tent. We added the guide and moved the description under its label. The browser test checks the card position after panning. |

## Evidence from real users

Two university students tried the app and sent written feedback. One studies at Al Ain University. This is a small, informal sample. We did not time tasks, and neither student has tried the version with the changes below.

One student worked through the seller and visitor steps. The labels they quoted match the version that was live from 15 to 18 December. They rated live sync as the strongest feature: after they started a demonstration, the visitor link already showed Palm & Thread as live. The other student liked exploring booths in 3D and the way vendors can promote their own booth. Both said they would use it at the festival.

| What confused them | Status |
| --- | --- |
| The live booth looked like every other booth on the map | **Changed 19 December.** The live pin is now red with a white border and a glow. |
| The booth page did not say it was live | **Changed 19 December.** A red **Live now** banner sits above the booth name. |
| The start button looked the same after tapping it | The 18 December release swapped it for a finish button. **Changed 19 December:** the status is now a red bar and the button says **Finish demonstration**. |
| "Private draft" appeared on a booth visitors could already see | The 18 December release removed that label. **Changed 19 December:** the editor now says what visitors can see and what stays private until it is published. |
| Saving a seller gave no confirmation, and the saved list was hard to find | **Changed 19 December.** A message confirms the save and says where the list is. |
| The menu bar partly covered the enquiry box | Not present in the current version. On a 412-pixel-wide test screen, Confirm sits above the menu bar. |
| Moving around was difficult on a phone | **Partly changed 19 December.** Map labels are larger and a hint explains drag, pinch and tap. Walking controls are unchanged. |

No artisan or festival visitor has tested it yet, and no sales have been measured. The field test we propose is described under [How to interpret the dashboard](#how-to-interpret-the-dashboard).

## What is distinctive about Liwa Live?

The closest alternative is the festival's own app. It was [announced in October](https://www.khaleejtimes.com/uae-attractions/abu-dhabi-liwa-international-festival-2026-start-official-app) with these functions:

| | Official Liwa festival app, as announced | Liwa Live |
| --- | --- | --- |
| Main job | Plan a festival visit | Connect a visitor with one maker |
| Content | Event calendar and announcements | A pin the maker switches to live, and a 3D view of the product |
| Transactions | Camping and RV booking | None. Questions only |
| After the visit | Not mentioned | Saved makers and replies to questions |

We compared the announcement, not the app itself. Liwa Live could sit beside the official app rather than replace it.

[Map Your Show](https://www.mapyourshow.com/mys-professional) already connects exhibitor directories and floor plans. Our focus is the journey of an Al Dhafra maker. A live weaving pin, the visible construction of a basket, a code displayed at the tent and a later request for a custom size all belong to the same seller. The question for a pilot is whether someone who discovered a maker through the map actually returns to ask them for work.

## Who would run it and what would it cost?

**Proposed pilot:** one artisan, one tent and one festival coordinator. The coordinator checks the listing and tent location, prints the booth code and helps with setup. The maker updates the demonstration and answers questions. Visitors use a phone browser. The seller keeps a contact link available after the programme ends.

**Demo budget:** the static site, API and database use Render’s free configuration. The template walkthrough needs no paid AI calls.

| Monthly cost | Demo today | Always on |
| --- | --- | --- |
| Static site | $0 | $0 |
| API | $0, sleeps when idle | $7 |
| PostgreSQL | $0, expires after 30 days | $6, plus $0.30 per GB stored |
| **Total** | **$0** | **About $13 plus storage, or AED 48** |

These are [Render's list prices](https://render.com/pricing), checked on 19 December 2026. The cost is per server, not per tent. We have not tested it under festival load.

A field pilot must budget for staff time, printing, connectivity, reliable database hosting, backups and any extra GPU usage. Before adding sellers, test weak connections, account recovery, moderation and message retention. No revenue or attendance uplift has been measured.

### How to interpret the dashboard

**Seller impact** counts distinct visitor browsers per action for Tent 01. Map selections, routes, booth and product opens, saves, self-reported visits, confirmed codes, demo enquiries, contact clicks and questions are separate. “Opened before check-in” requires an earlier booth open in the same browser. “From the souk” tracks where a question began, regardless of date.

A shared code can travel. Browser counts can miss people or count one person twice. These signals cannot establish physical attendance, completed sales or increased income. The seller can answer individual questions. Keep the visitor link and browser storage to retrieve replies, and avoid personal information in the demo.

**Proposed field test** — Partner with a local artisan. With consent, compare visitors using photos and an interactive view of the same basket. Ask where the handles attach and record accuracy, confidence, saves and enquiries. Compare code check-ins with observed visits and ask the artisan about follow-up enquiries a week later. Record confirmed purchases separately. No field results have been collected.

## What you can explore

| Destination | Working features |
| --- | --- |
| Map | Introductory guide, skippable camera flight, overhead and first-person modes, anchored labels, touch joystick or WASD, reset, animated lighting and sand, pause and a venue list for unsupported devices. |
| Plan my walk | Select stops or suggest up to three using live status, saved places and an AED budget for one item per shop. The path avoids obstacles in the model and updates as you walk. This is virtual guidance, with illustrative timings and no GPS. |
| Events | UAE-time programme, live and finished states, direct venue links and seller controls to start, delay or finish the weaving demonstration. |
| Inside a booth | Explore the loom and textiles, read or hear the introduction, compare the featured basket still and 3D views, save a seller, mark a visit or enquire. Supported devices can offer AR for custom GLBs. |
| Discover | Browse by craft, revisit saved makers, unlock cultural passport stories and collect a separate check-in stamp. The souk keeps products, AED prices and seller contact options accessible after a visit. |
| Sell | Edit a profile, draft an introduction from product details with a template, add a photo, price, contact link and demonstration time, then preview and publish. Print or replace the QR poster, review activity and answer questions. |
| Language | English and right-to-left Arabic for the core journey. Seller content stays in its original language. Some research text, status and error messages remain in English. |

The festival layout, programme, vendors and prices are illustrative. One seller manages Tent 01 per workspace. Dates and coffee stalls are sample listings. The stage and wheel are landmarks. There is no checkout, payment or order fulfilment.

## Where AI contributes

A maker can show the side or back of a product that a single photo hides. **Sell** offers a prepared weaving booth, GLB upload or **Reconstruct from phone photos**. The first two work independently of the AI service.

- Photograph an isolated object against a plain background from the front and one to three more sides. Match the view labels and confirm consent. Use only images you have permission to share.
- The browser resizes images. The Python API sends them to [Tencent Hunyuan3D-2mv on Hugging Face](https://huggingface.co/spaces/tencent/Hunyuan3D-2mv). This is an external public Space. Avoid sensitive images.
- Use **Check status** to resume in the seller workspace. Inspect the estimated, untextured shape before publishing. Use a separate product photo for colour. The model cannot reconstruct a whole tent interior.
- Generated GLBs must fit 3 MB. Unpublished results are seller-only in Liwa Live and expire after 24 hours. The demo limits requests to three attempts per rolling day, subject to Space availability and GPU quota. Use the prepared booth if unavailable.

The linked generation test used two rendered basket views. Testing real artisan phone photos is still part of the pilot. Route suggestions and introduction drafts use local rules.

## AI tools used to build this

Claude helped write documentation and produce the demo video and pitch deck. Tencent Hunyuan3D-2mv is the only AI model the app calls, and only when a seller asks for it.

## Run and deploy

Use Python 3.11+ from the repository root.

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 tests/serve.py
```

Open [localhost](http://127.0.0.1:8292/). The development server serves the static modules and Python API together. Use a second browser profile for the visitor. Localhost QR links only work on the same computer.

```sh
python3 tests/test_rooms.py
python3 tests/test_shapes.py
python3 tests/test_community.py
# With the local server running, Node.js and Google Chrome installed
npm install --prefix /tmp/liwa-test playwright@1.56.1
NODE_PATH=/tmp/liwa-test/node_modules node tests/browser.cjs
```

- **Render** — Both services deploy the `festival-walk` branch, which we keep identical to `main`. Publish `site/` as the static site. For the API install `requirements.txt` and start `gunicorn server:app --threads 4`. See [render.yaml](https://github.com/Abdulrahman-Drizi/liwa-live/blob/a3673f1700cac18d519d326890e9f03c5e4e4c9d/render.yaml). Deploy the API before the site. A new host must update the API URL in [guide.mjs](https://github.com/Abdulrahman-Drizi/liwa-live/blob/a3673f1700cac18d519d326890e9f03c5e4e4c9d/site/guide.mjs) and allowed origin in [server.py](https://github.com/Abdulrahman-Drizi/liwa-live/blob/a3673f1700cac18d519d326890e9f03c5e4e4c9d/server.py).
- **Storage** — Set `DATABASE_URL` on the API to the internal PostgreSQL URL. Local development uses SQLite with optional `LIWA_DB` and `LIWA_PORT`. Workspaces, published profiles, events, messages and activity use server storage. Browser storage holds seller access, visitor identifiers, language and saved activity. Clearing storage can lose access. Demo access is browser-based without account recovery.
- **Optional AI** — Set `HF_TOKEN` only in Render → liwa-live-community-api → Environment and redeploy the API. Keep secrets out of source and static files. The core walkthrough uses no generation quota.
- **Verification** — [Judge journey](https://github.com/Abdulrahman-Drizi/liwa-live/blob/a3673f1700cac18d519d326890e9f03c5e4e4c9d/.github/workflows/judge.yml) runs API and browser checks. Select the production option to exercise the public site in isolated sessions. Ordinary journey tests check consent without submitting a generation job.

## Sources and credits

The setting draws on [Liwa International Festival, 2025–26](https://liwainternationalfestival.ae/en/event/liwa-village), [Liwa Village, 2026–27](https://www.liwavillage.ae/en/village/) and [Experience Abu Dhabi, 2026–27](https://visitabudhabi.ae/en/events/platinum-events/liwa-international-festival). Team CyberSound supplied the festival and booth geometry. Programme and directory artwork was rendered from the model.

**Why explore in 3D?** in the app covers product understanding, engagement and purchase intentions, including limitations. See [Jiang & Benbasat (2004)](https://doi.org/10.1080/07421222.2004.11045817), [Schlosser (2003)](https://doi.org/10.1086/376807) and [Verhagen, Vonkeman & van Dolen (2016)](https://doi.org/10.1089/cyber.2015.0520).

**Team CyberSound** — Abdulrahman Ahmad Drizi (leader), Clark Kevin Montemayor, Muhammad Faraj Ameer and Faheem Abdul Azees.

Commits by `firstTimeUser` are from Abdulrahman Ahmad Drizi's second GitHub account.
