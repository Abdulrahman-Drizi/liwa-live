# Liwa Live

[Open the live festival guide](https://liwa-live.onrender.com/)

Team CyberSound’s Tatweer Hackathon Check-in 2 prototype for Track 2 — Community. Explore a sample Liwa International Festival map, choose a demonstration and plan an in-person visit to its seller.

## Try the guide

1. Select a numbered tent on the festival map.
2. Read the seller introduction, rotate the booth preview and check the event time.
3. Save the tent and open **My visits**. Return to the seller and mark the visit.
4. Expand **Try a host timing update** to change the demonstration time.

## Run locally

From the repository root, run `python3 -m http.server 8000 --directory site` and open http://localhost:8000. The app uses separate HTML, CSS and JavaScript files and requires no installation, API keys or paid services.

## Prototype and field test

The three sellers, festival layout and times are illustrative. Booths are manually constructed CSS 3D models. Saved visits and host changes persist in this browser. Next we will photograph a participating seller’s tent, record their introduction and test photo-based reconstruction. With permission, ask visitors to choose a seller through the map and confirm with that seller whether they reached the tent. No field results have been collected.

## Team CyberSound

Abdulrahman Ahmad Drizi (leader), Clark Kevin Montemayor, Muhammad Faraj Ameer, and Faheem Abdul Azees.

Render publishes the site directory from the liwa-live-static branch of the already-connected private qurm-watch repository. Mirror future site changes to that branch to update the deployment.
