# Snowletter

A luxury Christmas 3D letter tree. Static frontend + Supabase database + Netlify hosting.

## Included
- `index.html`, `styles.css`: responsive website UI.
- `src/main.js`: Three.js tree, snow, clickable letters, shared visitor-created 3D decorations, Supabase reads/writes/realtime, synthesized Christmas bell melody.
- `src/config.js`: credentials placeholder for a NEW Supabase project.
- `supabase/setup.sql`: letters + decorations tables, RLS, grants and Realtime publication.
- `netlify.toml`: static-site deploy settings.

## 1) Create a NEW Supabase project
1. Create a new project at https://supabase.com/dashboard. Give it a new name such as `snowletter-db`.
2. Open SQL Editor > New query.
3. Paste all contents of `supabase/setup.sql` and run.
4. Open Project Settings > API (or Connect) and copy the Project URL and the **publishable** key (`sb_publishable_...`).
5. Open `src/config.js` and replace the two placeholder strings:
   - `SUPABASE_URL`
   - `SUPABASE_PUBLISHABLE_KEY`
6. Never use a `service_role` or secret key in frontend code.

## 2) Test locally
This is a static site using browser ES modules. Run it from a local web server (not by double-clicking `index.html`):
```bash
python -m http.server 5500
```
Open http://localhost:5500. You need internet access because Three.js, Supabase JS and fonts load from CDNs.

## 3) Publish with Netlify Drop (quickest)
1. Sign in at https://app.netlify.com/drop.
2. Drag the whole `Snowletter` folder onto the drop area.
3. Netlify publishes and gives you a `*.netlify.app` URL.
4. If you change files later, drag the updated folder again.

## 4) Recommended: GitHub + Netlify auto-deploy
1. Create a NEW GitHub repository, e.g. `snowletter`.
2. Upload the contents of this folder (not the zip itself).
3. In Netlify choose Add new project > Import an existing project > GitHub.
4. Select only the new `snowletter` repository.
5. Build command: leave empty. Publish directory: `.` (root).
6. Deploy. Future pushes to the connected branch trigger new deployments.

## 5) Test multi-device letters
1. Open the Netlify URL on two devices.
2. Confirm the status becomes `Trực tuyến`.
3. Submit a short test letter on device A.
4. Device B should receive it through Supabase Realtime. A 12-second refresh is included as a fallback.
5. Try the “TRANG TRÍ GỐC CÂY” button: place a gift, snowman, cake, doll, teddy, candy, star or ornament. Set a name, color, accessory (velvet bow, Santa hat, scarf or star stickers), position and sparkle effect.
6. Open the site on another device: decorations should appear there too through Supabase Realtime (with a refresh fallback).
7. If status says `Chưa cấu hình Supabase`, check `src/config.js`.
8. If letters or decorations do not load, confirm the complete updated `supabase/setup.sql` was run on the NEW project and both tables exist.

## Important privacy and abuse notes
- Letters are public and visible to every visitor. Do not include addresses, phone numbers, passwords, private details or other sensitive information.
- This starter allows public anonymous submissions. Before sharing widely, add server-side anti-spam/rate limiting and a moderation/reporting workflow. Client-side checks alone cannot stop automated spam.
- Public visitors can read and insert letters and decorations; the SQL does not grant public update/delete. Decorations are shared public content, so only add names or messages you are comfortable showing to everyone.
- The background music is a synthesized Christmas-style bell arrangement. It starts only after a visitor presses the music button because browsers block autoplay with sound.
- This project does not use Vercel and does not reference the previous Supabase project.
