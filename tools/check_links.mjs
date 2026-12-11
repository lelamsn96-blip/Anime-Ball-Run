// Checks every external address the game depends on, from a machine with open internet.
import {GUEST_ROSTER, GUEST_URL, addGuestImages, ANILIST, CAST_QUERY, castFrom} from '../data.js';
const headers = {Origin: 'https://lelamsn96-blip.github.io', 'User-Agent': 'AnimeBallRun-linkcheck/1.0 (https://github.com/lelamsn96-blip/Anime-Ball-Run)'};
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function probe(label, url, options) {
  try {
    const r = await fetch(url, {headers, ...options, signal: AbortSignal.timeout(20000)});
    console.log(`${r.ok ? 'OK  ' : 'BAD '} ${r.status} cors=${r.headers.get('access-control-allow-origin') || 'none'} ${label} ${url.slice(0, 110)}`);
    return r.ok ? r : null;
  } catch (e) { console.log(`BAD  ${e.message} ${label} ${url.slice(0, 110)}`); return null; }
}
const wiki = await probe('guest portrait lookup', GUEST_URL);
if (wiki) {
  addGuestImages(await wiki.json());
  for (const g of GUEST_ROSTER) { if (g.img) await probe(g.name, g.img); else console.log('BAD  no image for', g.name); await sleep(1000); }
}
for (const title of ['Naruto', "JoJo's Bizarre Adventure", 'Solo Leveling']) {
  const r = await probe('AniList ' + title, ANILIST, {method: 'POST', headers: {...headers, 'Content-Type': 'application/json'}, body: JSON.stringify({query: CAST_QUERY, variables: {s: title}})});
  const found = r ? castFrom(await r.json()) : [];
  console.log('  ', found[0]?.series, found.length, 'characters, e.g.', found.slice(0, 3).map(c => c.name).join(', '));
  if (found[0]) await probe('portrait', found[0].img);
  await sleep(2000);
}
for (const artist of ['Josh Woodward', 'Kevin MacLeod']) {
  const r = await probe('Commons search', 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=50&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata&gsrsearch=' + encodeURIComponent(`filetype:audio "${artist}"`));
  const pages = Object.values((await r?.json())?.query?.pages || {});
  const usable = pages.map(p => p.imageinfo[0]).filter(i => /^(cc0|public domain|cc by(-sa)? )/i.test(i.extmetadata?.LicenseShortName?.value || '') && i.size < 16e6 && !(i.duration < 60 || i.duration > 420));
  console.log(artist, 'results', pages.length, 'usable', usable.length, 'sample duration', usable[0]?.duration);
  if (usable[0]) await probe('audio file', usable[0].url);
}
