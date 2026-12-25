import type { ZoneId } from './types';

function pick(list: string[], seed: number): string {
  return list[Math.abs(Math.floor(seed)) % list.length];
}

const GREETINGS = [
  'Hey! It feels so magical out here with the snow falling.',
  'Hi there! Ready to explore Winterhaven together tonight?',
  'Hello! I was just admiring how golden the town lights look.',
];

const CAFE_LINES = [
  'This café always smells like roasted cinnamon and espresso. Want hot cocoa?',
  'I love sitting right by this window watching the snow drift past the plaza.',
  'Warm mugs and fairy lights — best way to beat the winter chill.',
];

const RESTAURANT_LINES = [
  'Noël Bistro looks so romantic with all those candles tonight.',
  'The roasted Christmas feast and warm spiced cider here are unbeatable.',
  'Pull up a chair! Dinner tastes even better when it is snowing outside.',
];

const HOTEL_LINES = [
  'Alpine Star Lodge feels like home — look how cozy the wool duvet is.',
  'Want to rest for a bit and wake up to golden sunset or bright morning snow?',
  'Listening to the wind outside from a warm hotel room is pure comfort.',
];

const CAMPFIRE_LINES = [
  'I could sit by this forest campfire under the stars for hours.',
  'Hear the pinewood crackling? Hold your hands closer, it is so warm.',
  'So peaceful out in the pines away from the town lights.',
];

const TREE_LINES = [
  'Look at that star glowing at the top! Make a Christmas wish with me.',
  'Merry Christmas! Every single ornament sparkles against the snow.',
  'I am really glad we spent this winter evening at the plaza together.',
];

const MUSIC_LINES = [
  'That melody fits the falling snow so well. You can load your own MP3s too!',
  'Soft holiday music makes every walk through town feel like a movie.',
];

const WISH_LINES = [
  'Merry Christmas to you! May this winter bring warmth, peace, and good memories.',
  'Wishing you the coziest holidays, great coffee, and starry snowy nights.',
];

const COMPLIMENT_LINES = [
  'Aww, thank you! That coat suits the winter lights really well too.',
  'You are the sweetest company to wander Winterhaven with.',
];

const FALLBACK_BY_ZONE: Record<ZoneId, string[]> = {
  plaza: [
    'Should we grab hot cocoa at the café or hike out to the forest campfire?',
    'Look how softly the streetlights reflect off the snow.',
  ],
  street: [
    'Keep walking — Hearth & Bean Café is west, Noël Bistro is east, and the Lodge is straight north.',
    'The trail to the pine forest campfire heads south-east from the square!',
  ],
  cafe: CAFE_LINES,
  restaurant: RESTAURANT_LINES,
  hotel: HOTEL_LINES,
  cabin: [
    'Maple Cottage feels so snug with that stone hearth going.',
    'Perfect little hideaway from the snowstorm.',
  ],
  gf_home: [
    'Welcome home to GF! It feels so warm, sweet, and peaceful in here.',
    'Should we sit down for a home-cooked meal or cuddle by the fireplace?',
  ],
  residential: [
    'Every house has wreaths and warm windows glowing — such a cozy neighborhood.',
    'See the chimney smoke curling into the night sky?',
  ],
  forest: [
    'Follow the wooden trail lanterns — the glowing campfire clearing is right ahead.',
    'The snow-laden pines look like a postcard out here.',
  ],
  campfire: CAMPFIRE_LINES,
};

export function getMayaReply(input: string, zone: ZoneId, turnCount = 0): string {
  const msg = input.toLowerCase().trim();

  if (/\b(hi|hello|hey|namaste|yo|hola)\b/.test(msg)) {
    return pick(GREETINGS, turnCount + msg.length);
  }
  if (/\b(coffee|cocoa|latte|tea|cafe|café|drink|chai)\b/.test(msg)) {
    return pick(CAFE_LINES, turnCount + msg.length);
  }
  if (/\b(food|dinner|eat|hungry|bistro|restaurant|meal|jev|khana)\b/.test(msg)) {
    return pick(RESTAURANT_LINES, turnCount + msg.length);
  }
  if (/\b(sleep|rest|bed|hotel|lodge|tired|nap|zop)\b/.test(msg)) {
    return pick(HOTEL_LINES, turnCount + msg.length);
  }
  if (/\b(fire|campfire|jungle|forest|pine|trail|wood|cold|chill)\b/.test(msg)) {
    return pick(CAMPFIRE_LINES, turnCount + msg.length);
  }
  if (/\b(music|song|playlist|mp3|melody|tune|gaana)\b/.test(msg)) {
    return pick(MUSIC_LINES, turnCount + msg.length);
  }
  if (/\b(christmas|xmas|wish|merry|santa|tree|gift)\b/.test(msg)) {
    return pick(WISH_LINES, turnCount + msg.length);
  }
  if (/\b(cute|pretty|nice|love|sweet|beautiful|coat|date|maya)\b/.test(msg)) {
    return pick(COMPLIMENT_LINES, turnCount + msg.length);
  }
  if (/\b(where|map|go|lost|place|guide|gf|home)\b/.test(msg)) {
    return 'We can visit Hearth & Bean Café (west), Noël Bistro (east), Alpine Star Lodge (north), Maple Cottage, GF Home (south-west), or the Pine Forest Campfire (south-east).';
  }
  if (/\b(topic:tree|tree)\b/.test(msg)) {
    return pick(TREE_LINES, turnCount);
  }

  return pick(FALLBACK_BY_ZONE[zone] ?? FALLBACK_BY_ZONE.plaza, turnCount + msg.length);
}

export function getMayaTopicLine(topic: string, turnCount = 0): string {
  switch (topic) {
    case 'cafe':
      return pick(CAFE_LINES, turnCount);
    case 'restaurant':
      return pick(RESTAURANT_LINES, turnCount);
    case 'hotel':
      return pick(HOTEL_LINES, turnCount);
    case 'campfire':
      return pick(CAMPFIRE_LINES, turnCount);
    case 'tree':
      return pick(TREE_LINES, turnCount);
    case 'cabin':
      return pick(FALLBACK_BY_ZONE.cabin, turnCount);
    case 'gf_home':
      return pick(FALLBACK_BY_ZONE.gf_home, turnCount);
    default:
      return pick(FALLBACK_BY_ZONE.plaza, turnCount);
  }
}
