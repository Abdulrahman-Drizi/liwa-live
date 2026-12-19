# Liwa Live: proof file for judges

Track 2, Community. Team CyberSound.

**What it does:** a craft seller at Liwa International Festival shows visitors when a demonstration is live. Visitors explore the product in 3D, check in at the tent, and can still ask that seller a question after they go home.

[Open the app](https://liwa-live.onrender.com/) | [Demo video, 1:46](https://drive.google.com/file/d/1LLwiZKpJzy7qIyRBcb2Y1-rICYSo66I1/view?usp=sharing) | [Seller studio](https://liwa-live.onrender.com/#sell) | [README](README.md)

## Check it yourself in two minutes

Use two phones, or one normal window and one private window. No sign-in. The API runs on a free plan and sleeps when idle, so the first request can take about a minute.

1. **Seller:** open **Sell → Create demo workspace**. Copy the visitor link to the second device.
2. **Seller:** press **Start demonstration**. The weaving pin on the visitor's map changes to **Live now** within a few seconds.
3. **Visitor:** open the weaving tent, rotate the basket and save the maker.
4. **Seller:** open **Booth QR**. The visitor scans it, or types the code under **Booth check-in**.
5. **Visitor:** open **Discover → After Liwa · Souk → Ask the seller** and send a question. The seller replies under **Seller impact**. The visitor presses **Refresh replies**.

## How it works

```mermaid
flowchart LR
  S[Seller's phone<br/>holds the room key] -->|profile, start or finish,<br/>QR code, replies| A[Python API<br/>server.py + community.py]
  V[Visitor's phone<br/>holds a random visitor ID] -->|saves, check-in code,<br/>questions| A
  A -->|room status<br/>every 3.5 seconds| V
  A -->|counts and questions<br/>seller only| S
  A <--> D[(PostgreSQL<br/>SQLite on a laptop)]
  A -.->|optional: 2 to 4 product photos| H[Hunyuan3D-2mv<br/>on Hugging Face]
  H -.->|untextured 3D shape| A
```

Each demo workspace is a separate room. Creating one returns a secret key, which stays in the seller's browser. The database keeps only a hash of that key. Anyone with the visitor link can read the room. Only the key holder can edit it, see the counts or reply.

The scene (map, tents, basket) is static files in the browser. Only the seller's changes, check-ins, counts and messages go through the API.

## Where the code is

| Part | File |
| --- | --- |
| Screens, 3.5-second sync, seller studio, questions | [site/guide.mjs](site/guide.mjs) |
| 3D festival scene and walking (Three.js) | [site/festival.mjs](site/festival.mjs) |
| Route that avoids tents and other obstacles | [site/trail.mjs](site/trail.mjs) |
| Tent interior and 3D product viewer | [site/interior.mjs](site/interior.mjs), [site/viewer.mjs](site/viewer.mjs) |
| English and Arabic text | [site/language.mjs](site/language.mjs) |
| Rooms, access keys, profile and GLB checks | [server.py](server.py) |
| Check-in codes, QR images, counts, messages | [community.py](community.py) |
| Optional photo-to-3D job | [reconstruction.py](reconstruction.py) |
| Deployment | [render.yaml](render.yaml) |

## Run it

Python 3.11 or later. No keys or accounts needed.

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 tests/serve.py
```

On Windows, activate with `.venv\Scripts\activate`. Open http://127.0.0.1:8292/. To run the checks:

```sh
python3 tests/test_rooms.py
python3 tests/test_shapes.py
python3 tests/test_community.py
```

[tests/browser.cjs](tests/browser.cjs) plays a seller and a visitor in two separate browser sessions. GitHub Actions runs it through [judge.yml](.github/workflows/judge.yml) on each push.

## What is new here

Festival apps and maps exist. The official Liwa festival app was [announced](https://www.khaleejtimes.com/uae-attractions/abu-dhabi-liwa-international-festival-2026-start-official-app) with an event calendar, announcements, and camping and RV booking. [Map Your Show](https://www.mapyourshow.com/mys-professional) connects exhibitor lists to floor plans. We do not claim festival maps or event lists as new.

Our work follows one maker, from a live demonstration to a question weeks later.

| What we built | Where to see it in the app | Where in the code |
| --- | --- | --- |
| The **seller controls the pin**. One tap changes what visitors see on their map. | Sell → Start demonstration | `server.py`: the `event` action. `guide.mjs`: `sync()` |
| **Saves, self-reported visits and confirmed check-ins are counted separately.** A confirmed check-in needs the code shown at the tent. The seller can replace that code. | Sell → Seller impact, Booth QR | `community.py`: the `check`, `rotate` and `impact` actions |
| The dashboard shows how many visitors **opened the tent in the app before they checked in**. | Seller impact → Opened before check-in | `community.py`: the `linked` query |
| The **conversation stays open after the festival**, with no account. The same browser gets the reply. | Discover → After Liwa · Souk | `community.py`: `message`, `messages`, `reply` |

## What is real and what is simulated

| Part | Status |
| --- | --- |
| Seller workspace, profile, start, delay and finish | **Live.** Shared between devices. |
| Booth QR, check-in, counts, questions and replies | **Live.** A scan with a physical phone camera still needs a recorded test. |
| Walking route | **Live, calculated in the browser.** It is a route in the 3D model, with no GPS. |
| Introduction drafts and route suggestions | **Live, rule based.** Not AI. |
| Photo-to-3D | **Live but limited.** It uses a free public Hugging Face Space with a daily limit of three attempts. It can be busy. We tested it with rendered basket views, not an artisan's photos. |
| Festival layout, tents, sellers, programme and prices | **Illustrative.** They are not the real festival plan or real sellers. |
| Basket and loom models | **Made for the demo.** |
| Payments and orders | **Not built.** |
| User feedback | **Two university students, informal.** What confused them and what we changed is in the [README](README.md#evidence-from-real-users). They have not retested it. |
| Pilot with an artisan | **Not started.** No sales measured. |

## Known limits

- Access lives in the browser. Clearing it loses the seller key or the visitor's replies.
- Counts are browsers, not people. They do not prove attendance or sales.
- Render's free database expires after 30 days. See the costs in the [README](README.md).
- Some status and error messages are in English only.
