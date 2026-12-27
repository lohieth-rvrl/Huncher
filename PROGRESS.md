# Hunchy POP Studio: progress so far

Updated 27 December 2026

## Goal

A website that turns audio, images and a logo into a music video, drafts the title and description, and posts it to a chosen YouTube channel. It starts with the owner and a small group.

## Setup

| Item | Status |
|---|---|
| GitHub repo `lohieth-rvrl/Huncher` | Created |
| Vercel project `huncher` | Linked to the repo |
| Live address | https://huncher-git-main-lohieths-projects.vercel.app (branch preview) |
| Supabase | Account connected, no project created |
| Google Cloud (YouTube Data API, OAuth client) | Steps given, completion not confirmed |

## Code

| File | What it does | On GitHub |
|---|---|---|
| `index.html` | Video maker | First version confirmed live; newer version still to upload |
| `style.css` | New design | Still to upload |
| `yt.js` | YouTube connection, posting, title drafts | Still to upload |

### Built

- Upload audio, background image or video, logo and GIF
- 16:9 and 9:16
- Ring, bars and wave animations
- Full song or a chosen clip
- Volume boost
- MP4 or WebM recording (depends on the browser)
- Saved in the browser for 1 hour, 1 day or 7 days
- Connect several YouTube channels; channel picture used as the logo
- Title, description and tag templates in English, Hindi, Telugu and Tamil
- Post to YouTube as Private, Unlisted or Public, with a rights checkbox

### Testing

- `yt.js` passed a syntax check.
- The first version of the page loads on Vercel.
- Video creation and YouTube posting have **not** been tested in a browser.

## Still to do

1. Upload the three files and test video creation.
2. Add the live address to **Authorized JavaScript origins** in Google Cloud, then test posting.
3. AI-written titles and descriptions (free model).
4. Sign-in, approved email list and saved channels (Supabase).
5. Built-in music GIF library.
6. Image sharpening and better audio processing.
7. Move to Next.js.
8. Set up the main (production) address for the group.

## Good to know

- Recording runs in real time, so keep the tab visible.
- Use Chrome on a computer.
- The Google client secret is not needed by the current code. Never put it in the repo.
- Only post audio and artwork you have the rights to.
