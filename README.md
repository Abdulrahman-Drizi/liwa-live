# 🏜️ Liwa Live — Beyond the Festival

**The festival may end. The opportunity shouldn't.**

An interactive 3D festival experience that transforms temporary visits into lasting opportunities for Al Dhafra's local businesses, artisans and communities.

**Tatweer Hackathon 2026 | Track 2 — Community | Team CyberSound**

[🚀 Experience Liwa Live](https://liwa-live.onrender.com/) · [Explore a 3D Booth](https://liwa-live.onrender.com/#tent-1) · [Demo Screenshots](https://github.com/Abdulrahman-Drizi/liwa-live/blob/main/docs/demo.md)

---

## The Problem

Every year, Liwa attracts hundreds of thousands of visitors. Yet for local artisans and small businesses, the festival represents a limited window of economic opportunity.

Visitors miss cultural demonstrations, overlook local businesses and often lose contact with sellers once they return home.

**Why should the economic and cultural value of Liwa disappear when the festival ends?**

## Our Solution

Liwa Live brings the festival into an interactive digital world where visitors can explore, discover and connect with local businesses before, during and after their physical visit.

Rather than simply listing businesses on a map, we bring their spaces, products and stories to life through immersive 3D experiences.

## ✨ Key Innovations

| Feature | Experience |
|---|---|
| Interactive 3D Festival Map | Explore festival grounds, attractions and local businesses virtually. |
| Immersive Virtual Booths | Step inside traditional tents, discover artisans and interact with their products. |
| Live Events | Discover ongoing demonstrations and receive updated event information directly from sellers. |
| AI-Powered 3D Reconstruction | Enable sellers to transform ordinary product photographs into interactive 3D models through an optional AI integration. |
| Digital Seller Studio | Give local businesses control over their digital presence, products and demonstrations. |
| Beyond the Festival | Save businesses and reconnect with sellers after returning home. |

## What Makes Liwa Live Different?

Traditional festival applications focus on navigation and event schedules. Online marketplaces focus on transactions.

**Liwa Live connects physical tourism, cultural discovery and long-term economic opportunity in one experience.**

- **Before the festival:** Discover businesses, explore booths and plan meaningful visits.
- **During the festival:** Find live demonstrations, meet artisans and experience local culture.
- **After the festival:** Revisit virtual booths, reconnect with sellers and continue discovering local products.

The physical festival becomes the beginning of a lasting relationship rather than a one-time interaction.

## 🚀 Working Prototype

Liwa Live is a deployed, interactive web prototype, not just a concept or design mockup.

The current MVP includes:

- Interactive, textured 3D festival environments.
- Explorable weaving booth and interactive product models.
- Live event synchronization between seller and visitor devices.
- Seller profile editing and publishing.
- Saved sellers and demonstration enquiry workflows.
- Product reconstruction integration and custom 3D model imports.
- Mobile-friendly browser access.

### Experience It in Two Minutes

1. Open the [live festival map](https://liwa-live.onrender.com/).
2. Choose **Walk** and drag to look around. Move with the joystick or WASD. **Overview** returns to the aerial map. Select **Palm & Thread → Explore booth → Inspect basket**.
3. Save the seller and discover how visitors can reconnect after leaving.
4. Choose **Sell → Create demo workspace**. Open the visitor link on a second phone. Choose **Start demonstration** on the first phone and watch the weaving pin go live on the second.

The supplied festival model powers both map modes. The opening flight can be skipped. Use the pause button to stop ambient animation. On devices without WebGL 2, choose **Browse venues** for the directory.

Render serves the site and API from `festival-walk`. Run `python3 tests/serve.py` for a local demo at http://127.0.0.1:8292. Run `python3 tests/test_rooms.py` for the room tests.

The core demonstration requires no paid AI service.

## Community Impact

| Beneficiary | Expected Impact |
|---|---|
| Local businesses | Extended visibility and customer relationships beyond festival season. |
| Traditional artisans | Greater exposure for Emirati craftsmanship and cultural heritage. |
| Visitors | Better discovery and more meaningful festival experiences. |
| Local youth | Potential opportunities in digital content creation, 3D modelling and cultural storytelling. |
| Al Dhafra | Longer-lasting economic and cultural value from tourism. |

## Evidence and Validation

Our prototype demonstrates the complete journey from digital discovery to seller engagement.

Our approach is informed by research into interactive product visualization and virtual shopping experiences, including studies by [Jiang and Benbasat](https://doi.org/10.1080/07421222.2004.11045817) and [Verhagen et al.](https://doi.org/10.1089/cyber.2015.0520).

Our proposed field pilot will measure:

- Product understanding through interactive 3D versus static photographs.
- Visitor engagement and confidence.
- Saved businesses and seller enquiries.
- Conversion from digital discovery to physical visits.
- Continued engagement after the festival.

The current prototype uses illustrative festival data. Real-world impact and sales outcomes will be evaluated through future field testing.

## Sustainability and Scalability

Liwa Live is designed to grow beyond a single festival.

Its browser-based experience removes the need for dedicated hardware or application downloads. Sellers can manage their own digital presence, while reusable 3D environments reduce the cost of expanding to new locations.

Potential expansion includes permanent markets, heritage villages, family businesses, farms and other tourism destinations across Al Dhafra.

Future sustainability opportunities include partnerships with festival organizers, tourism authorities and local business support programs.

## Technology

- **Immersive experiences:** WebGL and GLB 3D models.
- **AI integration:** Tencent Hunyuan3D-2mv on Hugging Face Spaces.
- **Backend:** Python and PostgreSQL.
- **Deployment:** Render.
- **Accessibility:** Browser-based experience with alternative list navigation.

The core experience is functional without AI credentials. For optional shape generation, set `HF_TOKEN` only on the Render API service. This shared free demo caps submissions at three attempts per rolling 24 hours. Space availability and the account GPU quota also apply.

### Try photo reconstruction

In Sell, select **Reconstruct from phone photos**. Use the front and 1–3 other angles of the same isolated object. Choose matching sides and confirm consent before generating. The browser resizes the photos and sends them via the server to the [public Tencent Space](https://huggingface.co/spaces/tencent/Hunyuan3D-2mv). Avoid sensitive images. The output is an estimated, untextured product shape. Add a product photo separately for color. This does not scan an entire booth.

Use **Check status** to resume in the same seller workspace. Preview and publish to share the result with your visitors. Unpublished results are seller-only and expire after 24 hours. Generated GLBs must fit 3 MB. Use a template if the shared GPU is unavailable.

## Team CyberSound

**Tatweer Hackathon 2026 — Track 2: Community**

- Abdulrahman Ahmad Drizi — Team Leader
- Clark Kevin Montemayor
- Muhammad Faraj Ameer
- Faheem Abdul Azees

---

**Discover before. Experience during. Connect forever.**

*Liwa Live — From visitors to lasting opportunity.*
