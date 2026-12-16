# Mythiko Chorio — Branded Supabase Auth Email Templates

Paste these HTML templates into your EU Supabase Dashboard (**Authentication → Email Templates**) so parents and teachers receive branded bilingual Mythiko Chorio emails:

1. **Confirm signup**
   - Subject: `Μυθικό Χωριό • Confirm your Mythiko Chorio account`
   - Body: paste contents of `confirm-signup.html`

2. **Reset password**
   - Subject: `Μυθικό Χωριό • Reset your Mythiko Chorio password`
   - Body: paste contents of `reset-password.html`

3. **Redirect URLs** (**Authentication → URL Configuration → Redirect URLs**):
   - `https://mythiko-chorio.oramalabs.dev/auth/callback`
   - `https://mythiko-chorio.oramalabs.dev/auth/reset`
   - `https://o-kosmos-mas.oramalabs.dev/auth/callback`
   - `https://o-kosmos-mas.oramalabs.dev/auth/reset`
   - `http://localhost:5173/auth/callback`
   - `http://localhost:5173/auth/reset`
