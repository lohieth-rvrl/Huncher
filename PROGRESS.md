# Hunchy POP Studio: progress

Updated 27 December 2026

## Goal

A website that turns audio, images and a logo into a music video, drafts the title and description, and posts it to a chosen YouTube channel. It is for the owner only.

## Requirements (from the owner, 27 December 2026)

- Connect several Google accounts; add channels under each and list them
- Choose a channel, add audio, one image (changeable) and a few words; AI writes the description
- Create the video and post it as private or public
- Only the owner uses it
- Design: Swiss (International Typographic) Style, replacing the earlier blended look

## Page structure (requested 27 December 2026)

Home with login, Connect channel, a dashboard per channel, Plugins (Audio to video is the first), Upload.

Upload builds the title and description in the owner's ringtone format from song details; the app searches Wikipedia and AI picks out the credits. Results and errors show as dialogs. To add a plugin: a page under app/plugins and an entry in lib/plugins.ts.

Also added: live preview where the title, description and GIF can be dragged and resized; dark theme (default) with a light option; AI errors show Google's reason and fall back to a lighter model.

## Built (Next.js + TypeScript)

- Google accounts with channels grouped under each
- Swiss-style design and a four-step screen

- Video maker: 16:9 and 9:16, five animations, clip selection, MP4 or WebM
- Five original built-in GIFs, or upload your own
- Image sharpening; audio clean-up, fades and volume levelling
- Videos saved in the browser for 1 hour, 1 day or 7 days
- Google sign-in with an approved email list, saved channels (Supabase)
- YouTube posting with upload progress
- AI drafts (Gemini) with templates in English, Hindi, Telugu and Tamil as backup

## Tested

- Build and type check pass.
- In Chrome, local mode: video creation, download and template drafts.
- Database access rules, on a local Postgres with a stand-in for Supabase sign-in.

## Not tested yet

- Google sign-in, real Supabase, YouTube posting, AI drafts (all need your accounts).

## Still to do (see README.md for steps)

1. Create the Supabase project and run `supabase/schema.sql`.
2. Finish the Google Cloud setup.
3. Add environment variables in Vercel.
4. Merge into `main` for the production address.
5. Apply for the YouTube API audit so uploads can be public.
