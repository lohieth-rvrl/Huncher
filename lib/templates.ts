export const LANGUAGES = ['Telugu', 'Tamil', 'Hindi', 'English'] as const;
export type Language = (typeof LANGUAGES)[number];

export type Song = {
  name: string; language: Language; emoji: string;
  composer: string; singers: string; lyrics: string;
  brand: string; email: string;
};
export type Draft = { title: string; description: string; tags: string };

/** "A.R. Rahman" becomes "ARRahman". Keeps letters of any script. */
const tag = (value: string) => value.replace(/[^\p{L}\p{M}\p{N}]+/gu, '');
/** YouTube rejects angle brackets in titles and descriptions. */
const clean = (value: string) => value.replace(/[<>]/g, '').trim();

/** The owner's title and description format. Empty credits are left out. */
export function buildDraft(song: Song): Draft {
  const name = clean(song.name), composer = clean(song.composer), singers = clean(song.singers);
  const lyrics = clean(song.lyrics), brand = clean(song.brand), email = clean(song.email), emoji = clean(song.emoji);

  const head = [`${name} Ringtone`, emoji].filter(Boolean).join(' ');
  // Keep whole parts only, within YouTube's 100 characters.
  const title = [composer, `${song.language} BGM`, brand]
    .filter(Boolean)
    .reduce((all, part) => (`${all} | ${part}`.length <= 100 ? `${all} | ${part}` : all), head)
    .slice(0, 100);

  const credits = [
    singers && `🎤 Singers: ${singers}`,
    lyrics && `✍️ Lyrics: ${lyrics}`,
    composer && `🎼 Music: ${composer}`,
  ].filter(Boolean).join('\n');

  const hashtags = [name, composer, `${song.language}Ringtone`, 'Ringtone', brand]
    .map(tag).filter(Boolean).map((t) => `#${t}`).join(' ');

  const description = [
    [emoji, `${name} ringtone`].filter(Boolean).join(' '),
    credits,
    brand && `👍 Like, share and subscribe to ${brand} Ringtones.`,
    hashtags,
    '⚠️ Copyright / Fair Use Notice\n' +
      'This is an unofficial fan-made video for entertainment purposes, not affiliated with or endorsed by the makers, music label or artists. ' +
      'All rights to the song and other copyrighted material belong to their respective owners. ' +
      'Copyright law may permit certain uses under fair use, depending on factors such as purpose, amount used and market impact. ' +
      'This notice does not itself establish fair use. ' +
      `If you are a copyright owner with concerns, please contact me${email ? ` at ${email}` : ''}.`,
  ].filter(Boolean).join('\n\n');

  const tags = [name, `${name} ringtone`, composer, ...singers.split(','), `${song.language} ringtone`, 'ringtone', 'bgm', brand]
    .map((t) => t.trim()).filter(Boolean).join(', ').slice(0, 450);

  return { title, description: description.slice(0, 4900), tags };
}
