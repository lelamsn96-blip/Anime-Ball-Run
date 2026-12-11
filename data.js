// Franchises whose full casts are loaded from Jikan (MyAnimeList) at runtime.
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

// The non-anime stars from your reference file, with the image links it used.
const GUESTS = [
  ['pikachu', 'Pikachu', 'Pokémon', 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png'],
  ['spongebob', 'SpongeBob', 'SpongeBob SquarePants', 'https://upload.wikimedia.org/wikipedia/en/3/3b/SpongeBob_SquarePants_character.svg'],
  ['patrick', 'Patrick Star', 'SpongeBob SquarePants', 'https://upload.wikimedia.org/wikipedia/en/3/33/Patrick_Star.svg'],
  ['squidward', 'Squidward', 'SpongeBob SquarePants', 'https://upload.wikimedia.org/wikipedia/en/8/8f/Squidward_Tentacles.svg'],
  ['mrkrabs', 'Mr. Krabs', 'SpongeBob SquarePants', 'https://upload.wikimedia.org/wikipedia/en/f/f8/Mr._Krabs.svg'],
  ['mario', 'Mario', 'Super Mario', 'https://upload.wikimedia.org/wikipedia/en/5/5c/Mario_by_Shigehisa_Nakaue.png'],
  ['sonic', 'Sonic', 'Sonic the Hedgehog', 'https://upload.wikimedia.org/wikipedia/en/2/2d/Sonic_the_Hedgehog_Modern.png'],
  ['mickey', 'Mickey Mouse', 'Disney', 'https://upload.wikimedia.org/wikipedia/en/d/d4/Mickey_Mouse.png'],
  ['donald', 'Donald Duck', 'Disney', 'https://upload.wikimedia.org/wikipedia/en/b/b4/Donald_Duck.svg'],
  ['shrek', 'Shrek', 'Shrek', 'https://upload.wikimedia.org/wikipedia/en/4/4d/Shrek_%28character%29.png'],
];

// Reference clips that also belong to anime names above.
const CLIPS = { 'Goku': 'goku', 'Vegeta': 'vegeta', 'Naruto Uzumaki': 'naruto', 'Sasuke Uchiha': 'sasuke', 'Monkey D. Luffy': 'luffy' };

export const ROSTER = [
  ...Object.entries(OFFLINE).flatMap(([series, names]) =>
    names.split(',').map(name => ({ name, series, img: null, clip: CLIPS[name] || null }))),
  ...GUESTS.map(([clip, name, series, img]) => ({ name, series, img, clip })),
];

export const GUEST_ROSTER = ROSTER.filter(c => c.img);
