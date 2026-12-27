/** Reads Wikipedia for a song. Free, no key. Returns page text for the AI and the links it came from. */
export async function searchWikipedia(name: string, language: string): Promise<{ title: string; url: string; text: string }[]> {
  const api = async (params: Record<string, string>) => {
    const response = await fetch(`https://en.wikipedia.org/w/api.php?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`, {
      headers: { 'User-Agent': 'Huncher/1.0 (https://github.com/lohieth-rvrl/Huncher)' },
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) throw new Error(`Wikipedia ${response.status}`);
    return response.json();
  };

  const found = await api({ action: 'query', list: 'search', srsearch: `${name} ${language} song`, srlimit: '3' });
  const titles: string[] = found.query?.search?.map((r: { title: string }) => r.title) ?? [];
  const pages = await Promise.all(titles.map(async (title) => {
    const data = await api({ action: 'parse', page: title, prop: 'wikitext', redirects: '1' }).catch(() => null);
    const wikitext: string = data?.parse?.wikitext ?? '';
    // Long pages: keep the opening (infobox) and the part around the song in the track listing.
    const at = wikitext.toLowerCase().indexOf(name.toLowerCase(), 3000);
    const text = wikitext.slice(0, 3000) + (at > -1 ? `\n...\n${wikitext.slice(Math.max(3000, at - 2000), at + 3000)}` : wikitext.slice(3000, 6000));
    return { title, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`, text };
  }));
  return pages.filter((p) => p.text);
}
