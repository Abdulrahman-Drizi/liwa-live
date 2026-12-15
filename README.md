# Liwa Live

[Open the festival map](https://liwa-live.onrender.com/) · [Enter the weaving booth](https://liwa-live.onrender.com/#tent-1) · [Demo screenshots](docs/demo.md)

Team CyberSound built this guide for Tatweer Hackathon Track 2 — Community. At Liwa a visitor can discover a weaving demonstration, meet its seller, and keep a way to enquire after leaving. The village, sellers, prices and programme are illustrative.

## Two phones, two minutes

1. On the seller’s phone open **Sell → Create demo workspace**. Send the displayed visitor link to the second phone. Each workspace has its own programme, so use this link for both sides of the demonstration.
2. Leave the visitor on **Map**. On the seller’s phone choose **Start demonstration**. Within a polling interval the weaving pin changes to **Live now**. The free API can take longer on its first request.
3. On the visitor’s phone tap the weaving pin, then **Explore booth**. The canopy gives way to the loom, textiles and basket. Read or play the introduction. Tap **Inspect basket** and drag to see the handle bindings. Compare the product still and open **Why explore in 3D?**.
4. **Save seller**, open **Discover → Saved sellers**, reopen the booth and choose **Enquire → Confirm demo enquiry**. **Mark visited** is a separate self-report. A seller can publish an HTTPS contact link in place of the fictional enquiry.
5. On the seller’s phone, edit the profile, choose a booth source, then **Preview before publishing → Publish this preview**. Refresh the visitor’s booth. Try **Delay demonstration** or **Finish** and check **Events**.

## Run and test

Python 3.10+ runs the entire local demo with the standard library. Start in the repository root.

```sh
python3 tests/serve.py
# Open http://127.0.0.1:8292/
python3 tests/test_rooms.py
node models/render.mjs
```

The last command regenerates vector views from the models. The published static modules need no transpiler. Locally the server uses SQLite. Set LIWA_DB to select its file and LIWA_PORT to change the port. On Render, gunicorn serves the API with PostgreSQL via DATABASE_URL. The static site publishes the site directory. render.yaml describes the existing site and two free resources. In Render, sync the blueprint from Track 2 main and check both deployments. The previous site deployment was dep-dcdetb142hec73bs10a0 at 603a9e5d7f4dccd8fee8ad8747fff595c8e6cc60 on liwa-live-static. It can be selected in the static site’s deployment history.

## Models, sources and limitations

The map and weaving booth use textured WebGL models. The procedural catalogue basket lives in site/interior.mjs. The featured still is a render of the same basket. The booth changes viewpoint immediately on entry. Use List or Discover to navigate without map graphics. Imported self-contained GLB 2.0 files use Google’s model-viewer, fetched on demand. They require WebGL and network access. Product photos are capped at 1 MB and imported models at 3 MB. The judge workspace edits one weaving booth. Browser storage carries the earlier three tent IDs, saves, visit confirmations and revised times forward. Save, visit and enquiry choices are device-local. Clearing site data removes the owner’s editing capability. Published profiles and live events persist in the shared database. Render free PostgreSQL has a limited lifetime. Export the data before the expiry shown in its dashboard.

| Setting source | Edition used | Inspiration |
|---|---|---|
| [Liwa International Festival, Liwa Village](https://liwainternationalfestival.ae/en/event/liwa-village) | 2025–26 | Village entertainment and markets |
| [Liwa Village](https://www.liwavillage.ae/en/village/) | 2026–27 | Market, stage and amusement attractions |
| [Experience Abu Dhabi](https://visitabudhabi.ae/en/events/platinum-events/liwa-international-festival) | 2026–27 | Festival setting near Tal Moreeb |

The research panel summarizes lab studies by [Jiang and Benbasat (2004)](https://doi.org/10.1080/07421222.2004.11045817), [Schlosser (2003)](https://doi.org/10.1086/376807) and [Verhagen, Vonkeman and van Dolen (2016)](https://doi.org/10.1089/cyber.2015.0520). For our pilot, randomly assign the same woven item in still or interactive form, ask how the handle attaches, then record accuracy, confidence, saves and enquiries separately. With a participating seller, compare self-reported visits to actual arrivals. No field results or sales measurements are available.

## Optional photo reconstruction

Meshy accepts different views of one object. The studio offers product reconstruction alongside a prepared booth and booth GLB import. It does not reconstruct tent interiors. Unpublished source photos stay in the seller’s browser until consent and operator approval. The server submits private data URIs. Meshy documents a typical 75 seconds for a multi-image 7.5 model with 2K textures. Check the current credit quote and licence for the account before authorizing a job. Use images you have rights to. [API contract](https://docs.meshy.ai/en/api/v2/multi-image-to-3d) · [Processing times](https://docs.meshy.ai/en/api/task-lifecycle) · [API pricing](https://docs.meshy.ai/en/api/pricing) · [Licensing and plans](https://docs.meshy.ai/en/webapp/pricing)

To activate one verification job, set **MESHY_API_KEY** and a separate operator-chosen **RECONSTRUCTION_APPROVAL** under **Render → liwa-live-community-api → Environment**, then save and redeploy. Never enter the provider key in the web app. In a new seller workspace choose **Reconstruct from phone photos**, select 2–4 consistent views of one product (front first, under 4 MB combined), confirm consent and enter the operator approval code. Submit once and check status. Inspect the returned GLB before publishing. A database reservation prevents duplicate submissions for the same room. If the network fails after submission, check the provider task history before authorizing any new room. An oversized model needs external simplification. Paid generation awaits credentials and explicit spending approval.

## Team CyberSound

Abdulrahman Ahmad Drizi (leader), Clark Kevin Montemayor, Muhammad Faraj Ameer and Faheem Abdul Azees.

### Current festival artwork

The atlas and weaving interior use a curated, textured subset of Team CyberSound’s supplied festival GLB. Select a labeled booth on the map or browse the illustrated Events and Discover cards. References in the header collects festival sources, supporting papers and artwork credits. The basket close-up remains the sample catalogue product.

The browser downloads approximately 1.5 MB of compressed overview geometry. Opening the weaving booth loads its separate interior. Source textures were resized for mobile. Models and card images can be regenerated with Node, sharp and the supplied GLB using `node models/prepare.mjs path/to/festival.glb`. The shipped .bin parts are consecutive 96,000-byte slices of each compressed GLB.
