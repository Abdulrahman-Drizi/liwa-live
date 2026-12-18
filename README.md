# Liwa Live · From two tents away to a week later

**Can a visitor discover a weaving demonstration two tents away, meet the maker, then ask for a custom basket a week after leaving Liwa?**

Liwa Live gives an Al Dhafra artisan a space that stays open after the festival. A seller can turn phone photos of one product into an **interactive 3D shape with AI**, announce a live demonstration and reply to visitors who return through the digital souk. A seller dashboard connects booth discovery to code check-ins and enquiries so the team can test whether the map helps local businesses.

**Team CyberSound · Tatweer Hackathon 2026 · Track 2 — Community**

[Explore the festival](https://liwa-live.onrender.com/) · [Enter Tent 01](https://liwa-live.onrender.com/#tent-1) · [Open Sell](https://liwa-live.onrender.com/#sell) · [Browser tests](https://github.com/Abdulrahman-Drizi/liwa-live/actions/workflows/judge.yml?query=branch%3Afestival-walk) · [AI generation test](https://github.com/Abdulrahman-Drizi/liwa-live/actions/runs/50269094076)

## Try it in two minutes

No sign-in or AI key required. Use two phones or one regular window and one private window. The free API may need time to wake up.

1. **Seller** — Open **Sell → Create demo workspace**. Copy the visitor link to the second device. Each workspace has its own Tent 01, programme and inbox.
2. **Visitor** — Open that link and watch Palm & Thread. On the seller phone, press **Start demonstration**. The weaving pin changes to **Live now** on the next update.
3. **Visitor** — Tap the pin, follow the virtual route or choose **Explore booth**. Listen to the introduction, rotate the basket to find the handle attachments and save the maker.
4. **At the tent** — The seller opens **Booth QR**. Scan with the visitor phone and confirm, or enter the displayed code under **Booth check-in**. Use the same browser to link earlier discovery to this check-in.
5. **Back home** — Reopen the visitor link in that browser. Choose **Discover → After Liwa · Souk → Ask the seller**. Try “Can you make a smaller basket?” The seller opens **Sell → Seller impact** and replies. Tap **Refresh replies** on the visitor phone.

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

## Evidence and community impact

**Seller impact** counts distinct visitor browsers per action for Tent 01. Map selections, routes, booth and product opens, saves, self-reported visits, confirmed codes, demo enquiries, contact clicks and questions are separate. “Opened before check-in” requires an earlier booth open in the same browser. “From the souk” tracks where a question began, regardless of date.

A shared code can travel. Browser counts can miss people or count one person twice. These signals cannot establish physical attendance, completed sales or increased income. The seller can answer individual questions. Keep the visitor link and browser storage to retrieve replies, and avoid personal information in the demo.

**Proposed field test** — Partner with a local artisan. With consent, compare visitors using photos and an interactive view of the same basket. Ask where the handles attach and record accuracy, confidence, saves and enquiries. Compare code check-ins with observed visits and ask the artisan about follow-up enquiries a week later. Record confirmed purchases separately. No field results have been collected.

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

- **Render** — Both services use `festival-walk`. Publish `site/` as the static site. For the API install `requirements.txt` and start `gunicorn server:app --threads 4`. See [render.yaml](render.yaml). Deploy the API before the site. A new host must update the API URL in [guide.mjs](site/guide.mjs) and allowed origin in [server.py](server.py).
- **Storage** — Set `DATABASE_URL` on the API to the internal PostgreSQL URL. Local development uses SQLite with optional `LIWA_DB` and `LIWA_PORT`. Workspaces, published profiles, events, messages and activity use server storage. Browser storage holds seller access, visitor identifiers, language and saved activity. Clearing storage can lose access. Demo access is browser-based without account recovery.
- **Optional AI** — Set `HF_TOKEN` only in Render → liwa-live-community-api → Environment and redeploy the API. Keep secrets out of source and static files. The core walkthrough uses no generation quota.
- **Verification** — [Judge journey](.github/workflows/judge.yml) runs API and browser checks. Select the production option to exercise the public site in isolated sessions. Ordinary journey tests check consent without submitting a generation job.

## Sources and credits

The setting draws on [Liwa International Festival, 2025–26](https://liwainternationalfestival.ae/en/event/liwa-village), [Liwa Village, 2026–27](https://www.liwavillage.ae/en/village/) and [Experience Abu Dhabi, 2026–27](https://visitabudhabi.ae/en/events/platinum-events/liwa-international-festival). Team CyberSound supplied the festival and booth geometry. Programme and directory artwork was rendered from the model.

**Why explore in 3D?** in the app covers product understanding, engagement and purchase intentions, including limitations. See [Jiang & Benbasat (2004)](https://doi.org/10.1080/07421222.2004.11045817), [Schlosser (2003)](https://doi.org/10.1086/376807) and [Verhagen, Vonkeman & van Dolen (2016)](https://doi.org/10.1089/cyber.2015.0520).

**Team CyberSound** — Abdulrahman Ahmad Drizi (leader), Clark Kevin Montemayor, Muhammad Faraj Ameer and Faheem Abdul Azees.
