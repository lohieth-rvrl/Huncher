# Hunchy POP Studio

Connect your Google accounts, add the channels under each, then turn an audio file and an image into a video, let AI write the description, and post it as private or public.

## How to use
1. **Connect Google account**, then **Add channel** under it (one at a time). Click a channel to choose it.
2. Add the audio, one image and the song name, then **Create video**.
3. Preview or download it.
4. Type a few words, let AI write the description, edit it, pick private or public and post.

**Stack:** Next.js (App Router) and TypeScript, Supabase (Google sign-in, approved list, saved channels), Vercel, Gemini (AI drafts). Videos are rendered in the browser and stored only there.

## Run locally

```
npm install
cp .env.example .env.local
npm run dev
```

With no settings filled in, the app runs in **local mode**: no sign-in, channels saved in the browser, template drafts.

**Local mode is open to anyone who has the address.** Set up Supabase before sharing it.

## Setup

### 1. Supabase (sign-in and saved channels)
1. Create a project at supabase.com.
2. SQL Editor: run `supabase/schema.sql`.
3. Add your own email, in lower case (only listed emails can open the app): `insert into public.allowed_emails (email) values ('name@gmail.com');`
4. Authentication > Providers: enable **Google** and turn **Email** off. It asks for a Google client ID and secret; the secret goes into Supabase only.
5. In Google Cloud, add the callback address Supabase shows you to **Authorized redirect URIs**.
6. Authentication > URL Configuration: set Site URL to your live address and add `https://YOUR-ADDRESS/auth/callback` to Redirect URLs.

### 2. Google Cloud (YouTube)
1. Enable **YouTube Data API v3**.
2. Create an OAuth client of type **Web application**.
3. Add your live address (and `http://localhost:3000`) to **Authorized JavaScript origins**.
4. While the consent screen is in Testing, add every Google account you will connect as a test user.

Uploads from a project that has not passed YouTube's API audit stay **private**. Apply for the audit to post publicly.

### 3. AI drafts (optional)
Create a free key at aistudio.google.com. Google may use free-tier prompts to improve its products. Without a key, or if the service fails, the app uses built-in templates. AI drafts need Supabase set up, so strangers cannot use your quota.

### 4. Vercel
Add the variables from `.env.example` under Settings > Environment Variables, then redeploy. Merge into `main` to update the production address.

## Good to know
- Use Chrome on a computer. Recording runs in real time; keep the tab visible.
- MP4 or WebM depends on the browser. YouTube accepts both.
- Only post audio and artwork you have the rights to.
