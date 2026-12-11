// Franchises whose casts are loaded from AniList at runtime.
export const FRANCHISES = `JoJo's Bizarre Adventure|Naruto|Naruto Shippuden|One Piece|Dragon Ball|Dragon Ball Z|Dragon Ball Super|Bleach|Attack on Titan|Demon Slayer|Jujutsu Kaisen|Hunter x Hunter|Death Note|One Punch Man|My Hero Academia|Chainsaw Man|Tokyo Ghoul|Fullmetal Alchemist Brotherhood|Code Geass|Black Clover|Solo Leveling|Gurren Lagann|Fairy Tail|Sword Art Online|Steins;Gate|Cowboy Bebop|Neon Genesis Evangelion|Mob Psycho 100|Vinland Saga|Spy x Family|Frieren|Dandadan|Re:Zero|Konosuba|Haikyuu|Blue Lock|Gintama|Yu Yu Hakusho|Inuyasha|Rurouni Kenshin|Trigun|Hellsing Ultimate|Soul Eater|Akame ga Kill|Kill la Kill|Parasyte|Monster|Psycho-Pass|Tokyo Revengers|Dr. Stone|Fire Force|The Promised Neverland|Overlord|That Time I Got Reincarnated as a Slime|Mushoku Tensei|Noragami|Sailor Moon|Pokemon|Hajime no Ippo|Slam Dunk|Kaguya-sama|Horimiya|Toradora|Your Lie in April|Violet Evergarden|Made in Abyss|Bocchi the Rock|Kaiju No. 8|Jigokuraku|Mashle|Nanatsu no Taizai|Assassination Classroom|Saiki Kusuo|Shokugeki no Souma|Kuroko no Basket|Fate/Zero|No Game No Life|Bungou Stray Dogs|Durarara|The Eminence in Shadow|Classroom of the Elite|Golden Kamuy|Dorohedoro|Claymore|Samurai Champloo|Berserk|D.Gray-man|Katekyo Hitman Reborn|Beelzebub|Great Teacher Onizuka|Cardcaptor Sakura|Digimon Adventure|Yu-Gi-Oh|Beyblade|Saint Seiya|Cyberpunk Edgerunners|The Apothecary Diaries|Dungeon Meshi|Wind Breaker|Undead Unluck`.split('|');

// Built-in names, used when the character service is slow or offline (drawn as name badges).
const OFFLINE = {
  'Naruto': 'Naruto Uzumaki,Sasuke Uchiha,Sakura Haruno,Kakashi Hatake,Itachi Uchiha,Hinata Hyuga,Gaara,Jiraiya',
  'One Piece': 'Monkey D. Luffy,Roronoa Zoro,Nami,Sanji,Nico Robin,Tony Tony Chopper,Portgas D. Ace,Trafalgar Law',
  'Dragon Ball': 'Goku,Vegeta,Gohan,Piccolo,Trunks,Frieza,Bulma,Krillin',
  'Bleach': 'Ichigo Kurosaki,Rukia Kuchiki,Byakuya Kuchiki,Toshiro Hitsugaya,Sosuke Aizen,Orihime Inoue',
  'Attack on Titan': 'Eren Yeager,Mikasa Ackerman,Armin Arlert,Levi Ackerman,Erwin Smith,Hange Zoe',
  'Demon Slayer': 'Tanjiro Kamado,Nezuko Kamado,Zenitsu Agatsuma,Inosuke Hashibira,Kyojuro Rengoku,Shinobu Kocho',
  'Jujutsu Kaisen': 'Yuji Itadori,Megumi Fushiguro,Nobara Kugisaki,Satoru Gojo,Ryomen Sukuna,Maki Zenin',
  'Hunter x Hunter': 'Gon Freecss,Killua Zoldyck,Kurapika,Leorio,Hisoka',
  'Death Note': 'Light Yagami,L Lawliet,Ryuk,Misa Amane',
  'One Punch Man': 'Saitama,Genos,Tatsumaki,Garou',
  'My Hero Academia': 'Izuku Midoriya,Katsuki Bakugo,Shoto Todoroki,Ochaco Uraraka,All Might',
  'Chainsaw Man': 'Denji,Power,Makima,Aki Hayakawa',
  'Tokyo Ghoul': 'Ken Kaneki,Touka Kirishima',
  'Fullmetal Alchemist': 'Edward Elric,Alphonse Elric,Roy Mustang,Winry Rockbell',
  'Code Geass': 'Lelouch Lamperouge,C.C.,Suzaku Kururugi',
  'Black Clover': 'Asta,Yuno,Noelle Silva,Yami Sukehiro',
  'Solo Leveling': 'Sung Jinwoo,Cha Hae-In',
  'Gurren Lagann': 'Simon,Kamina,Yoko Littner',
  "JoJo's Bizarre Adventure": 'Jonathan Joestar,Joseph Joestar,Jotaro Kujo,Josuke Higashikata,Giorno Giovanna,Dio Brando',
};

// The non-anime stars from your reference file: [voice clip, name, series, English Wikipedia article].
// Seven of the reference's fixed image links returned 404, so images are looked up by article.
const GUESTS = [
  ['pikachu', 'Pikachu', 'Pokémon', 'Pikachu'],
  ['spongebob', 'SpongeBob', 'SpongeBob SquarePants', 'SpongeBob SquarePants (character)'],
  ['patrick', 'Patrick Star', 'SpongeBob SquarePants', 'Patrick Star'],
  ['squidward', 'Squidward', 'SpongeBob SquarePants', 'Squidward Tentacles'],
  ['mrkrabs', 'Mr. Krabs', 'SpongeBob SquarePants', 'Mr. Krabs'],
  ['mario', 'Mario', 'Super Mario', 'Mario'],
  ['sonic', 'Sonic', 'Sonic the Hedgehog', 'Sonic the Hedgehog (character)'],
  ['mickey', 'Mickey Mouse', 'Disney', 'Mickey Mouse'],
  ['donald', 'Donald Duck', 'Disney', 'Donald Duck'],
  ['shrek', 'Shrek', 'Shrek', 'Shrek (character)'],
];

export const GUEST_URL = 'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&pilicense=any&piprop=thumbnail&pithumbsize=300&titles=' +
  encodeURIComponent(GUESTS.map(g => g[3]).join('|'));

// Fill in guest images from the response to GUEST_URL.
export function addGuestImages(json) {
  const {pages = {}, redirects = [], normalized = []} = json.query || {};
  const images = Object.fromEntries(Object.values(pages).map(p => [p.title, p.thumbnail?.source]));
  const follow = title => redirects.concat(normalized).find(r => r.from === title)?.to || title;
  for (const guest of GUEST_ROSTER) guest.img = images[follow(guest.article)] || null;
}

// Anime franchises, one request each: title and portraits come from the same record.
export const ANILIST = 'https://graphql.anilist.co';
export const CAST_QUERY = 'query($s:String){Media(search:$s,type:ANIME,sort:SEARCH_MATCH){title{english romaji}characters(sort:[FAVOURITES_DESC],perPage:15){nodes{name{full}image{large}}}}}';
// English dub credits are fetched for the exact selected character within its anime; no cross-character actor substitution.
export const VOICE_ACTOR_QUERY = 'query($s:String){Media(search:$s,type:ANIME,sort:SEARCH_MATCH){id title{english romaji} characters(sort:[FAVOURITES_DESC],perPage:50){edges{node{name{full}} voiceActors(language:ENGLISH){name{full} languageV2}}}}}';
export function castFrom(json) {
  const media = json.data?.Media;
  const series = media?.title.english || media?.title.romaji;
  return (media?.characters.nodes || [])
    .map(c => ({name: c.name.full, series, img: c.image?.large}))
    .filter(c => c.name && c.name !== 'Narrator' && c.img && !c.img.endsWith('default.jpg'));
}

// Reference clips that also belong to anime names above.
const CLIPS = { 'Goku': 'goku', 'Vegeta': 'vegeta', 'Naruto Uzumaki': 'naruto', 'Sasuke Uchiha': 'sasuke', 'Monkey D. Luffy': 'luffy' };

export const ROSTER = [
  ...Object.entries(OFFLINE).flatMap(([series, names]) =>
    names.split(',').map(name => ({ name, series, img: null, clip: CLIPS[name] || null }))),
  ...GUESTS.map(([clip, name, series, article]) => ({ name, series, img: null, clip, article })),
];

export const GUEST_ROSTER = ROSTER.filter(c => c.article);
