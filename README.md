# Family World — Interactive 3D Playroom

Interactive 3D dollhouse playroom built with **Vite, React, TypeScript, Tailwind CSS, Zustand, Three.js (`@react-three/fiber` & `@react-three/drei`), Supabase Auth/Postgres, and Serverless `gemini-3.5-flash-lite` Voice Customization**.

---

## 1. Local Development

```bash
npm install
npm run dev
```

### Optional Local Environment Files (Git-ignored)
- **Supabase Cloud Sync (`.env.local`):** Copy `.env.example` to `.env.local` and set:
  ```ini
  VITE_SUPABASE_URL=https://nutnafvtgdjnoxsucoma.supabase.co
  VITE_SUPABASE_ANON_KEY=<your_supabase_publishable_key>
  VITE_R2_ASSETS_BASE_URL=
  ```
- **Live Gemini Voice Customization (`.dev.vars` or `.env.local`):** Copy `.dev.vars.example` to `.dev.vars` and set:
  ```ini
  GEMINI_API_KEY=<your_gemini_api_key>
  ```

---

## 2. Push to GitHub / GitLab / Bitbucket

This repository is initialized on branch `main` with strict `.gitignore` rules protecting all `.env*` and `.dev.vars` files:

```bash
# Create an empty repository on GitHub/GitLab, then link and push:
git remote add origin <your-git-repo-url>
git add .
git commit -m "Initial production-ready Family World 3D app"
git push -u origin main
```

---

## 3. Deploy on Netlify

`netlify.toml` is pre-configured so Netlify automatically detects all build, publish, SPA routing, microphone `Permissions-Policy`, asset caching, and serverless function settings:

- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **Functions directory:** `netlify/functions` (serves `POST /api/customize-room`)
- **Node version:** `22`

### Required Netlify Environment Variables
In **Netlify Dashboard → Site configuration → Environment variables**, add:

| Variable | Scope | Value |
| :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Builds & Functions | `https://nutnafvtgdjnoxsucoma.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Builds & Functions | Your Supabase Publishable / `anon` key |
| `GEMINI_API_KEY` | Functions (secret) | Your Google Gemini API key (never prefixed with `VITE_`) |
| `VITE_R2_ASSETS_BASE_URL` | Optional | Public `.glb` bucket base URL (falls back to built-in 3D meshes if unset) |

---

## 4. Custom Domain & DNS Setup

1. In **Netlify Dashboard → Domain management → Add a domain**, enter your custom domain (e.g. `example.com`).
2. Configure DNS using either option:
   - **Option A — External DNS at your registrar (keep existing DNS host):**
     - **Apex / Root (`@`):** `A` record pointing to `75.2.60.5` *(or `ALIAS` / `ANAME` pointing to `<your-site-name>.netlify.app` if your DNS host supports root CNAME flattening)*
     - **Subdomain (`www`):** `CNAME` record pointing to `<your-site-name>.netlify.app`
   - **Option B — Netlify DNS:** Delegate your domain's nameservers at your registrar to the 4 `nsone.net` nameservers shown in Netlify Domain Management.
3. Once DNS propagates, verify **HTTPS / Let's Encrypt SSL** is enabled under **Domain management → HTTPS** (required for browser `SpeechRecognition` Push-to-Talk microphone access).

---

## 5. Supabase Auth Production URL Configuration

After attaching your custom domain, update your Supabase Auth redirect allowlist in:
`https://supabase.com/dashboard/project/nutnafvtgdjnoxsucoma/auth/url-configuration`

- **Site URL:** `https://<your-custom-domain>`
- **Redirect URLs:** Add `https://<your-custom-domain>/**` (and `https://<your-site-name>.netlify.app/**` for preview testing)
