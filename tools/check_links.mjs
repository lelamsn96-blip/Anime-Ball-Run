// Checks every external address the game depends on, from a machine with open internet.
import {GUEST_ROSTER} from '../data.js';
const headers = {Origin: 'https://lelamsn96-blip.github.io', 'User-Agent': 'AnimeBallRun-linkcheck/1.0 (https://github.com/lelamsn96-blip/Anime-Ball-Run)'};
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function probe(label, url) {
  try {
    const r = await fetch(url, {headers, signal: AbortSignal.timeout(20000)});
    console.log(`${r.ok ? 'OK  ' : 'BAD '} ${r.status} cors=${r.headers.get('access-control-allow-origin') || 'none'} ${label} ${url.slice(0, 110)}`);
    return r.ok ? r : null;
  } catch (e) { console.log(`BAD  ${e.message} ${label} ${url.slice(0, 110)}`); return null; }
}
for (const c of GUEST_ROSTER) { await probe(c.name, c.img); await sleep(500); }
const found = await (await probe('Jikan search', 'https://api.jikan.moe/v4/anime?limit=1&q=Naruto'))?.json();
await sleep(1200);
if (found?.data?.[0]) {
  const cast = await (await probe('Jikan cast', `https://api.jikan.moe/v4/anime/${found.data[0].mal_id}/characters`))?.json();
  const img = cast?.data?.[0]?.character.images.jpg.image_url;
  console.log('cast size', cast?.data?.length);
  if (img) await probe('portrait', img);
}
for (const artist of ['Josh Woodward', 'Kevin MacLeod']) {
  const r = await probe('Commons search', 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=50&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata&gsrsearch=' + encodeURIComponent(`filetype:audio "${artist}"`));
  const pages = Object.values((await r?.json())?.query?.pages || {});
  const usable = pages.map(p => p.imageinfo[0]).filter(i => /^(cc0|public domain|cc by(-sa)? )/i.test(i.extmetadata?.LicenseShortName?.value || '') && i.size < 16e6 && !(i.duration < 60 || i.duration > 420));
  console.log(artist, 'results', pages.length, 'usable', usable.length, 'sample duration', usable[0]?.duration);
  if (usable[0]) await probe('audio file', usable[0].url);
}
