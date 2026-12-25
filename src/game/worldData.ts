import type {
  BuildingDef,
  CircleCollider,
  CoatPreset,
  EmoteDef,
  InteractableDef,
  InteriorZone,
  RectCollider,
  TimeOfDay,
  WaypointDef,
  ZoneId,
} from './types';

export const EMOTES: EmoteDef[] = [
  { id: 'wave', label: 'Wave', hotkey: '1', durationSec: 2.2, toastText: 'Waved hello!' },
  { id: 'cheer', label: 'Cheer', hotkey: '2', durationSec: 2.6, toastText: 'Cheering in holiday joy!' },
  { id: 'dance', label: 'Dance', hotkey: '3', durationSec: 3.4, toastText: 'Dancing under the winter lights!' },
  { id: 'heart', label: 'Heart', hotkey: '4', durationSec: 2.8, toastText: 'Sent warm love!' },
  { id: 'spin', label: 'Spin', hotkey: '5', durationSec: 2.2, toastText: 'Twirling in the snow!' },
];

export const WORLD_RADIUS = 58;
export const PLAYER_RADIUS = 0.42;

export const COAT_PRESETS: CoatPreset[] = [
  {
    id: 'burgundy',
    label: 'Cranberry Wool',
    coat: '#7d2431',
    scarf: '#e8d8c3',
    hat: '#2c1e22',
    pants: '#22262e',
  },
  {
    id: 'evergreen',
    label: 'Alpine Pine',
    coat: '#204538',
    scarf: '#d9a45b',
    hat: '#1f2825',
    pants: '#252930',
  },
  {
    id: 'camel',
    label: 'Camel Shearling',
    coat: '#9a7048',
    scarf: '#5d1f26',
    hat: '#3b2b20',
    pants: '#1f2329',
  },
  {
    id: 'midnight',
    label: 'Midnight Navy',
    coat: '#1e304c',
    scarf: '#c84b44',
    hat: '#172030',
    pants: '#2a2a2e',
  },
  {
    id: 'slate',
    label: 'Frost Charcoal',
    coat: '#3d4450',
    scarf: '#c88b4b',
    hat: '#252932',
    pants: '#1d2026',
  },
];

export const ZONE_LABELS: Record<ZoneId, string> = {
  plaza: 'Christmas Tree Plaza',
  street: 'Snowline Avenue',
  cafe: 'Hearth & Bean Café',
  restaurant: 'Noël Bistro',
  hotel: 'Alpine Star Lodge',
  cabin: 'Maple Cottage',
  gf_home: 'GF Home',
  residential: 'Pineview Homes',
  forest: 'Whispering Pine Forest',
  campfire: 'Campfire Clearing',
};

export const BUILDINGS: BuildingDef[] = [
  {
    id: 'cafe',
    name: 'Hearth & Bean Café',
    zone: 'cafe',
    cx: -17,
    cz: -13,
    width: 12,
    depth: 10,
    height: 4.5,
    wallThickness: 0.45,
    doorSide: 'south',
    doorOffset: 0,
    doorWidth: 3.4,
    doorHeight: 2.9,
    enterable: true,
    style: 'cafe',
  },
  {
    id: 'restaurant',
    name: 'Noël Bistro',
    zone: 'restaurant',
    cx: 17,
    cz: -13,
    width: 13,
    depth: 10,
    height: 4.7,
    wallThickness: 0.45,
    doorSide: 'south',
    doorOffset: 0,
    doorWidth: 3.4,
    doorHeight: 2.9,
    enterable: true,
    style: 'restaurant',
  },
  {
    id: 'hotel',
    name: 'Alpine Star Lodge',
    zone: 'hotel',
    cx: 0,
    cz: -29,
    width: 18,
    depth: 12,
    height: 5.2,
    wallThickness: 0.5,
    doorSide: 'south',
    doorOffset: 0,
    doorWidth: 3.8,
    doorHeight: 3.1,
    enterable: true,
    style: 'hotel',
  },
  {
    id: 'cabin_enterable',
    name: 'Maple Cottage',
    zone: 'cabin',
    cx: -21,
    cz: 14,
    width: 10,
    depth: 9,
    height: 4.4,
    wallThickness: 0.42,
    doorSide: 'east',
    doorOffset: 0,
    doorWidth: 3.0,
    doorHeight: 2.7,
    enterable: true,
    style: 'cabin',
  },
  {
    id: 'gf_home',
    name: 'GF',
    zone: 'gf_home',
    cx: -9.5,
    cz: 26.5,
    width: 10,
    depth: 9,
    height: 4.5,
    wallThickness: 0.42,
    doorSide: 'east',
    doorOffset: 0,
    doorWidth: 3.0,
    doorHeight: 2.75,
    enterable: true,
    style: 'cabin',
  },
  // Decorative winter homes & city townhouses framing the horizon
  {
    id: 'villa_sw',
    name: 'Cedar Villa',
    zone: 'residential',
    cx: -23,
    cz: 29,
    width: 9.5,
    depth: 8.5,
    height: 6.4,
    wallThickness: 0.4,
    doorSide: 'east',
    doorOffset: 0,
    doorWidth: 1.6,
    doorHeight: 2.4,
    enterable: false,
    style: 'villa',
  },
  {
    id: 'villa_east',
    name: 'Birch Residence',
    zone: 'residential',
    cx: 23,
    cz: 8,
    width: 9,
    depth: 8,
    height: 5.8,
    wallThickness: 0.4,
    doorSide: 'west',
    doorOffset: 0,
    doorWidth: 1.6,
    doorHeight: 2.4,
    enterable: false,
    style: 'villa',
  },
  {
    id: 'city_nw',
    name: 'Northgate Row',
    zone: 'street',
    cx: -33,
    cz: -26,
    width: 11,
    depth: 11,
    height: 11.5,
    wallThickness: 0.5,
    doorSide: 'south',
    doorOffset: 0,
    doorWidth: 2,
    doorHeight: 2.5,
    enterable: false,
    style: 'city',
  },
  {
    id: 'city_ne',
    name: 'Lantern Exchange',
    zone: 'street',
    cx: 33,
    cz: -26,
    width: 11.5,
    depth: 10.5,
    height: 12.8,
    wallThickness: 0.5,
    doorSide: 'south',
    doorOffset: 0,
    doorWidth: 2,
    doorHeight: 2.5,
    enterable: false,
    style: 'city',
  },
  {
    id: 'city_far_nw',
    name: 'Frostspire Flats',
    zone: 'street',
    cx: -21,
    cz: -36,
    width: 10,
    depth: 9,
    height: 13.5,
    wallThickness: 0.5,
    doorSide: 'south',
    doorOffset: 0,
    doorWidth: 2,
    doorHeight: 2.5,
    enterable: false,
    style: 'city',
  },
  {
    id: 'city_far_ne',
    name: 'Bellview House',
    zone: 'street',
    cx: 21,
    cz: -36,
    width: 10.5,
    depth: 9,
    height: 14.2,
    wallThickness: 0.5,
    doorSide: 'south',
    doorOffset: 0,
    doorWidth: 2,
    doorHeight: 2.5,
    enterable: false,
    style: 'city',
  },
];

export const INTERIOR_ZONES: InteriorZone[] = BUILDINGS.filter((b) => b.enterable).map((b) => ({
  id: b.zone,
  label: b.name,
  minX: b.cx - b.width / 2 + b.wallThickness,
  maxX: b.cx + b.width / 2 - b.wallThickness,
  minZ: b.cz - b.depth / 2 + b.wallThickness,
  maxZ: b.cz + b.depth / 2 - b.wallThickness,
  ceilingY: b.height,
  warmthRegen: b.zone === 'hotel' ? 14 : b.zone === 'cafe' ? 12 : b.zone === 'restaurant' ? 11 : 10,
}));

export const CAMPFIRE_POS = { x: 26, z: 27 };
export const TREE_POS = { x: 0, z: 0 };

export const WAYPOINTS: WaypointDef[] = [
  { id: 'plaza', label: 'Tree Plaza', zone: 'plaza', x: 0, z: 10.2, yaw: Math.PI },
  { id: 'cafe', label: 'Cozy Café', zone: 'cafe', x: -17, z: -11.4, yaw: Math.PI },
  { id: 'restaurant', label: 'Restaurant', zone: 'restaurant', x: 17, z: -11.4, yaw: Math.PI },
  { id: 'hotel', label: 'Lodge Hotel', zone: 'hotel', x: 0, z: -26.2, yaw: Math.PI },
  { id: 'cabin', label: 'Maple Cottage', zone: 'cabin', x: -18.5, z: 14, yaw: -Math.PI / 2 },
  { id: 'gf_home', label: 'GF Home', zone: 'gf_home', x: -6.8, z: 26.5, yaw: -Math.PI / 2 },
  { id: 'campfire', label: 'Forest Campfire', zone: 'campfire', x: 22.8, z: 27, yaw: Math.PI / 2 },
];

export function buildBuildingWallColliders(buildings: BuildingDef[]): RectCollider[] {
  const cols: RectCollider[] = [];
  for (const b of buildings) {
    const hw = b.width / 2;
    const hd = b.depth / 2;
    const t = b.wallThickness;
    if (!b.enterable) {
      cols.push({
        id: `${b.id}_solid`,
        minX: b.cx - hw,
        maxX: b.cx + hw,
        minZ: b.cz - hd,
        maxZ: b.cz + hd,
        maxY: b.height,
        blocksCamera: true,
      });
      continue;
    }

    const pushWallWithOptionalDoor = (
      side: 'north' | 'south' | 'east' | 'west',
      minX: number,
      maxX: number,
      minZ: number,
      maxZ: number,
    ) => {
      if (b.doorSide !== side) {
        cols.push({
          id: `${b.id}_${side}`,
          minX,
          maxX,
          minZ,
          maxZ,
          maxY: b.height,
          zone: b.zone,
          blocksCamera: true,
        });
        return;
      }
      if (side === 'north' || side === 'south') {
        const doorMin = b.cx + b.doorOffset - b.doorWidth / 2;
        const doorMax = b.cx + b.doorOffset + b.doorWidth / 2;
        cols.push({
          id: `${b.id}_${side}_l`,
          minX,
          maxX: doorMin,
          minZ,
          maxZ,
          maxY: b.height,
          zone: b.zone,
          blocksCamera: true,
        });
        cols.push({
          id: `${b.id}_${side}_r`,
          minX: doorMax,
          maxX,
          minZ,
          maxZ,
          maxY: b.height,
          zone: b.zone,
          blocksCamera: true,
        });
      } else {
        const doorMin = b.cz + b.doorOffset - b.doorWidth / 2;
        const doorMax = b.cz + b.doorOffset + b.doorWidth / 2;
        cols.push({
          id: `${b.id}_${side}_n`,
          minX,
          maxX,
          minZ,
          maxZ: doorMin,
          maxY: b.height,
          zone: b.zone,
          blocksCamera: true,
        });
        cols.push({
          id: `${b.id}_${side}_s`,
          minX,
          maxX,
          minZ: doorMax,
          maxZ,
          maxY: b.height,
          zone: b.zone,
          blocksCamera: true,
        });
      }
    };

    pushWallWithOptionalDoor('north', b.cx - hw, b.cx + hw, b.cz - hd, b.cz - hd + t);
    pushWallWithOptionalDoor('south', b.cx - hw, b.cx + hw, b.cz + hd - t, b.cz + hd);
    pushWallWithOptionalDoor('west', b.cx - hw, b.cx - hw + t, b.cz - hd, b.cz + hd);
    pushWallWithOptionalDoor('east', b.cx + hw - t, b.cx + hw, b.cz - hd, b.cz + hd);
  }

  // Interior furniture blockers (kept spacious for easy movement)
  // Café espresso counter
  cols.push({
    id: 'cafe_counter',
    minX: -22.2,
    maxX: -11.8,
    minZ: -17.3,
    maxZ: -15.8,
    maxY: 1.1,
    zone: 'cafe',
    blocksCamera: false,
  });
  // Restaurant service bar
  cols.push({
    id: 'rest_counter',
    minX: 12.2,
    maxX: 21.8,
    minZ: -17.3,
    maxZ: -15.8,
    maxY: 1.1,
    zone: 'restaurant',
    blocksCamera: false,
  });
  // Hotel interior partition with wide center hallway opening (x in [-2.2, 2.2])
  cols.push({
    id: 'hotel_part_l',
    minX: -8.5,
    maxX: -2.2,
    minZ: -28.9,
    maxZ: -28.45,
    maxY: 4.5,
    zone: 'hotel',
    blocksCamera: true,
  });
  cols.push({
    id: 'hotel_part_r',
    minX: 2.2,
    maxX: 8.5,
    minZ: -28.9,
    maxZ: -28.45,
    maxY: 4.5,
    zone: 'hotel',
    blocksCamera: true,
  });
  // Hotel reception desk (shifted right so doorway path stays unobstructed)
  cols.push({
    id: 'hotel_desk',
    minX: 3.1,
    maxX: 7.4,
    minZ: -26.4,
    maxZ: -25.4,
    maxY: 1.1,
    zone: 'hotel',
    blocksCamera: false,
  });
  // Maple Cottage stone fireplace hearth on the west wall
  cols.push({
    id: 'cabin_fireplace',
    minX: -25.85,
    maxX: -24.65,
    minZ: 12.8,
    maxZ: 15.2,
    maxY: 3.4,
    zone: 'cabin',
    blocksCamera: true,
  });
  // GF Home stone fireplace hearth on the west wall
  cols.push({
    id: 'gf_fireplace',
    minX: -14.35,
    maxX: -13.15,
    minZ: 25.3,
    maxZ: 27.7,
    maxY: 3.4,
    zone: 'gf_home',
    blocksCamera: true,
  });

  return cols;
}

export const STATIC_RECT_COLLIDERS: RectCollider[] = buildBuildingWallColliders(BUILDINGS);

export const STATIC_CIRCLE_COLLIDERS: CircleCollider[] = [
  { id: 'christmas_tree', x: 0, z: 0, radius: 1.9 },
  { id: 'campfire_pit', x: CAMPFIRE_POS.x, z: CAMPFIRE_POS.z, radius: 1.25 },
  // Streetlamps around plaza
  { id: 'lamp_1', x: -7.6, z: -7.6, radius: 0.35 },
  { id: 'lamp_2', x: 7.6, z: -7.6, radius: 0.35 },
  { id: 'lamp_3', x: -7.6, z: 7.6, radius: 0.35 },
  { id: 'lamp_4', x: 7.6, z: 7.6, radius: 0.35 },
  // Café tables
  { id: 'cafe_t1', x: -19.8, z: -12.6, radius: 0.72 },
  { id: 'cafe_t2', x: -14.2, z: -12.6, radius: 0.72 },
  // Restaurant tables
  { id: 'rest_t1', x: 13.8, z: -12.5, radius: 0.8 },
  { id: 'rest_t2', x: 20.2, z: -12.5, radius: 0.8 },
];

export const INTERACTABLES: InteractableDef[] = [
  // Plaza Christmas Tree hangout
  {
    id: 'tree_hangout',
    type: 'emote',
    label: 'Christmas Tree',
    actionLabel: 'Wish & Wave at Tree',
    zone: 'plaza',
    x: 0,
    z: 4.1,
    radius: 3.1,
    actorX: 0,
    actorZ: 4.1,
    actorY: 0,
    facingYaw: Math.PI,
    companionX: 1.15,
    companionZ: 4.1,
    companionYaw: Math.PI + 0.15,
    warmthDelta: 8,
    energyDelta: 10,
    durationSec: 2.8,
    toastText: 'Made a cozy Christmas wish beneath the star.',
    mayaTopic: 'tree',
  },
  // Plaza benches
  {
    id: 'plaza_bench_w',
    type: 'sit',
    label: 'Plaza Bench',
    actionLabel: 'Sit & Watch Snow',
    zone: 'plaza',
    x: -6.2,
    z: 2.2,
    radius: 2.5,
    actorX: -6.05,
    actorZ: 1.85,
    actorY: 0,
    facingYaw: Math.PI * 0.45,
    companionX: -6.05,
    companionZ: 2.85,
    companionYaw: Math.PI * 0.55,
    warmthDelta: 4,
    energyDelta: 16,
    durationSec: 0,
    toastText: 'Resting on the snowy plaza bench.',
    mayaTopic: 'plaza',
  },
  {
    id: 'plaza_bench_e',
    type: 'sit',
    label: 'Plaza Bench',
    actionLabel: 'Sit & Watch Snow',
    zone: 'plaza',
    x: 6.2,
    z: 2.2,
    radius: 2.5,
    actorX: 6.05,
    actorZ: 1.85,
    actorY: 0,
    facingYaw: -Math.PI * 0.45,
    companionX: 6.05,
    companionZ: 2.85,
    companionYaw: -Math.PI * 0.55,
    warmthDelta: 4,
    energyDelta: 16,
    durationSec: 0,
    toastText: 'Taking in the glowing holiday plaza.',
    mayaTopic: 'plaza',
  },
  // Cozy Café
  {
    id: 'cafe_counter',
    type: 'drink',
    label: 'Espresso Counter',
    actionLabel: 'Order Cocoa & Sit',
    zone: 'cafe',
    x: -17,
    z: -14.8,
    radius: 3.6,
    actorX: -20.8,
    actorZ: -12.6,
    actorY: 0,
    facingYaw: Math.PI / 2,
    companionX: -18.8,
    companionZ: -12.6,
    companionYaw: -Math.PI / 2,
    warmthDelta: 34,
    energyDelta: 24,
    durationSec: 0,
    toastText: 'Ordered peppermint hot cocoa & sat at the Window Table.',
    mayaTopic: 'cafe',
  },
  {
    id: 'cafe_table_w',
    type: 'drink',
    label: 'Window Table',
    actionLabel: 'Sip Latte by Window',
    zone: 'cafe',
    x: -19.8,
    z: -11.4,
    radius: 2.5,
    actorX: -20.8,
    actorZ: -12.6,
    actorY: 0,
    facingYaw: Math.PI / 2,
    companionX: -18.8,
    companionZ: -12.6,
    companionYaw: -Math.PI / 2,
    warmthDelta: 30,
    energyDelta: 26,
    durationSec: 0,
    toastText: 'Cozy café coffee with a view of falling snow.',
    mayaTopic: 'cafe',
  },
  {
    id: 'cafe_table_e',
    type: 'drink',
    label: 'Corner Table',
    actionLabel: 'Share Coffee & Chat',
    zone: 'cafe',
    x: -14.2,
    z: -11.4,
    radius: 2.5,
    actorX: -15.2,
    actorZ: -12.6,
    actorY: 0,
    facingYaw: Math.PI / 2,
    companionX: -13.2,
    companionZ: -12.6,
    companionYaw: -Math.PI / 2,
    warmthDelta: 30,
    energyDelta: 26,
    durationSec: 0,
    toastText: 'Enjoying roasted cinnamon latte at Hearth & Bean.',
    mayaTopic: 'cafe',
  },
  // Christmas Restaurant
  {
    id: 'rest_counter',
    type: 'eat',
    label: 'Holiday Feast Counter',
    actionLabel: 'Order Dinner & Sit',
    zone: 'restaurant',
    x: 17,
    z: -14.8,
    radius: 3.6,
    actorX: 12.7,
    actorZ: -12.5,
    actorY: 0,
    facingYaw: Math.PI / 2,
    companionX: 14.9,
    companionZ: -12.5,
    companionYaw: -Math.PI / 2,
    warmthDelta: 38,
    energyDelta: 42,
    durationSec: 0,
    toastText: 'Ordered Christmas dinner & sat at the Candlelit Table.',
    mayaTopic: 'restaurant',
  },
  {
    id: 'rest_table_w',
    type: 'eat',
    label: 'Candlelit Table',
    actionLabel: 'Dine Together',
    zone: 'restaurant',
    x: 13.8,
    z: -11.3,
    radius: 2.6,
    actorX: 12.7,
    actorZ: -12.5,
    actorY: 0,
    facingYaw: Math.PI / 2,
    companionX: 14.9,
    companionZ: -12.5,
    companionYaw: -Math.PI / 2,
    warmthDelta: 35,
    energyDelta: 45,
    durationSec: 0,
    toastText: 'Candlelit Christmas dinner at Noël Bistro.',
    mayaTopic: 'restaurant',
  },
  {
    id: 'rest_table_e',
    type: 'eat',
    label: 'Fireside Table',
    actionLabel: 'Enjoy Dessert & Wine',
    zone: 'restaurant',
    x: 20.2,
    z: -11.3,
    radius: 2.6,
    actorX: 19.1,
    actorZ: -12.5,
    actorY: 0,
    facingYaw: Math.PI / 2,
    companionX: 21.3,
    companionZ: -12.5,
    companionYaw: -Math.PI / 2,
    warmthDelta: 35,
    energyDelta: 45,
    durationSec: 0,
    toastText: 'Warm mulled cider and gingerbread cake!',
    mayaTopic: 'restaurant',
  },
  // Winter Lodge Hotel — Suites
  {
    id: 'hotel_bed_west',
    type: 'sleep',
    label: 'Pine Suite Bed',
    actionLabel: 'Sleep & Rest',
    zone: 'hotel',
    x: -5.6,
    z: -31.8,
    radius: 3.1,
    actorX: -6.2,
    actorZ: -32.2,
    actorY: 0.62,
    facingYaw: 0,
    companionX: -4.95,
    companionZ: -32.2,
    companionYaw: 0,
    warmthDelta: 100,
    energyDelta: 100,
    durationSec: 0,
    toastText: 'Resting under the wool duvet at Alpine Star Lodge.',
    mayaTopic: 'hotel',
  },
  {
    id: 'hotel_bed_east',
    type: 'sleep',
    label: 'Starlight Suite Bed',
    actionLabel: 'Sleep & Rest',
    zone: 'hotel',
    x: 5.6,
    z: -31.8,
    radius: 3.1,
    actorX: 5.0,
    actorZ: -32.2,
    actorY: 0.62,
    facingYaw: 0,
    companionX: 6.25,
    companionZ: -32.2,
    companionYaw: 0,
    warmthDelta: 100,
    energyDelta: 100,
    durationSec: 0,
    toastText: 'Cozy sleep beside the snowy alpine window.',
    mayaTopic: 'hotel',
  },
  // Maple Cottage Hearth
  {
    id: 'cabin_sofa',
    type: 'sit',
    label: 'Hearth Sofa',
    actionLabel: 'Relax by Fireplace',
    zone: 'cabin',
    x: -22.8,
    z: 14,
    radius: 2.8,
    actorX: -22.7,
    actorZ: 13.45,
    actorY: 0,
    facingYaw: -Math.PI / 2,
    companionX: -22.7,
    companionZ: 14.55,
    companionYaw: -Math.PI / 2,
    warmthDelta: 45,
    energyDelta: 30,
    durationSec: 0,
    toastText: 'Toasting warmly by the cottage fireplace.',
    mayaTopic: 'cabin',
  },
  // GF Home — Cozy Living, Dining & Suite
  {
    id: 'gf_sofa',
    type: 'sit',
    label: 'GF Hearth Sofa',
    actionLabel: 'Cuddle by Fireplace',
    zone: 'gf_home',
    x: -11.1,
    z: 26.5,
    radius: 2.6,
    actorX: -11.2,
    actorZ: 25.95,
    actorY: 0,
    facingYaw: -Math.PI / 2,
    companionX: -11.2,
    companionZ: 27.05,
    companionYaw: -Math.PI / 2,
    warmthDelta: 50,
    energyDelta: 35,
    durationSec: 0,
    toastText: 'Warming up together inside GF Home.',
    mayaTopic: 'gf_home',
  },
  {
    id: 'gf_table',
    type: 'eat',
    label: 'GF Tea & Meal Table',
    actionLabel: 'Sit & Eat Together',
    zone: 'gf_home',
    x: -8.2,
    z: 29.0,
    radius: 2.5,
    actorX: -9.3,
    actorZ: 29.0,
    actorY: 0,
    facingYaw: Math.PI / 2,
    companionX: -7.1,
    companionZ: 29.0,
    companionYaw: -Math.PI / 2,
    warmthDelta: 40,
    energyDelta: 45,
    durationSec: 0,
    toastText: 'Sharing a cozy home-cooked meal at GF Home.',
    mayaTopic: 'gf_home',
  },
  {
    id: 'gf_bed',
    type: 'sleep',
    label: 'GF Cozy Bed',
    actionLabel: 'Rest Together',
    zone: 'gf_home',
    x: -9.2,
    z: 23.8,
    radius: 2.8,
    actorX: -9.7,
    actorZ: 23.7,
    actorY: 0.62,
    facingYaw: 0,
    companionX: -8.6,
    companionZ: 23.7,
    companionYaw: 0,
    warmthDelta: 100,
    energyDelta: 100,
    durationSec: 0,
    toastText: 'Resting peacefully at GF Home.',
    mayaTopic: 'gf_home',
  },
  // Forest Campfire Clearing
  {
    id: 'campfire_log_w',
    type: 'fire',
    label: 'Campfire Log',
    actionLabel: 'Warm Up by Fire',
    zone: 'campfire',
    x: CAMPFIRE_POS.x - 2.3,
    z: CAMPFIRE_POS.z,
    radius: 3.2,
    actorX: CAMPFIRE_POS.x - 2.45,
    actorZ: CAMPFIRE_POS.z - 0.35,
    actorY: 0,
    facingYaw: Math.PI / 2,
    companionX: CAMPFIRE_POS.x - 2.45,
    companionZ: CAMPFIRE_POS.z + 0.65,
    companionYaw: Math.PI / 2 - 0.15,
    warmthDelta: 55,
    energyDelta: 22,
    durationSec: 0,
    toastText: 'Soaking in the crackling pinewood campfire warmth.',
    mayaTopic: 'campfire',
  },
  {
    id: 'campfire_log_n',
    type: 'fire',
    label: 'Campfire Log',
    actionLabel: 'Hang Out at Firepit',
    zone: 'campfire',
    x: CAMPFIRE_POS.x,
    z: CAMPFIRE_POS.z - 2.3,
    radius: 3.2,
    actorX: CAMPFIRE_POS.x - 0.45,
    actorZ: CAMPFIRE_POS.z - 2.45,
    actorY: 0,
    facingYaw: 0,
    companionX: CAMPFIRE_POS.x + 0.55,
    companionZ: CAMPFIRE_POS.z - 2.45,
    companionYaw: -0.15,
    warmthDelta: 55,
    energyDelta: 22,
    durationSec: 0,
    toastText: 'Quiet starry night around the forest fire.',
    mayaTopic: 'campfire',
  },
];

export function detectZone(x: number, z: number): ZoneId {
  for (const iz of INTERIOR_ZONES) {
    if (x >= iz.minX && x <= iz.maxX && z >= iz.minZ && z <= iz.maxZ) {
      return iz.id;
    }
  }
  const distPlaza = Math.hypot(x - TREE_POS.x, z - TREE_POS.z);
  if (distPlaza <= 11.5) return 'plaza';
  const distFire = Math.hypot(x - CAMPFIRE_POS.x, z - CAMPFIRE_POS.z);
  if (distFire <= 7.5) return 'campfire';
  if (x > 13 && z > 15) return 'forest';
  if (Math.hypot(x, z) > 36) return 'forest';
  if (Math.abs(x) < 4.4 || (Math.abs(z) < 5.0 && Math.abs(x) < 38)) return 'street';
  if (x < -12 && z > 6) return 'residential';
  if (x > 14 && z > 0 && z < 16) return 'residential';
  return 'street';
}

export function isInsideBuilding(x: number, z: number): InteriorZone | null {
  for (const iz of INTERIOR_ZONES) {
    if (x >= iz.minX && x <= iz.maxX && z >= iz.minZ && z <= iz.maxZ) {
      return iz;
    }
  }
  return null;
}

export function resolvePlayerCollisions(
  x: number,
  z: number,
  radius: number,
  rects: RectCollider[],
  circles: CircleCollider[],
  worldRadius = WORLD_RADIUS,
): { x: number; z: number } {
  let nx = x;
  let nz = z;

  for (let pass = 0; pass < 2; pass++) {
    for (const r of rects) {
      const closestX = Math.max(r.minX, Math.min(nx, r.maxX));
      const closestZ = Math.max(r.minZ, Math.min(nz, r.maxZ));
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        if (distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          nx += (dx / dist) * push;
          nz += (dz / dist) * push;
        } else {
          // Inside rect — push out nearest edge
          const penL = Math.abs(nx - r.minX);
          const penR = Math.abs(r.maxX - nx);
          const penT = Math.abs(nz - r.minZ);
          const penB = Math.abs(r.maxZ - nz);
          const minPen = Math.min(penL, penR, penT, penB);
          if (minPen === penL) nx = r.minX - radius;
          else if (minPen === penR) nx = r.maxX + radius;
          else if (minPen === penT) nz = r.minZ - radius;
          else nz = r.maxZ + radius;
        }
      }
    }

    for (const c of circles) {
      const dx = nx - c.x;
      const dz = nz - c.z;
      const minDist = radius + c.radius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(Math.max(distSq, 0.0001));
        const push = minDist - dist;
        nx += (dx / dist) * push;
        nz += (dz / dist) * push;
      }
    }
  }

  // Soft circular world perimeter (forest edge)
  const d = Math.hypot(nx, nz);
  if (d > worldRadius) {
    const scale = worldRadius / d;
    nx *= scale;
    nz *= scale;
  }

  return { x: nx, z: nz };
}

export function findNearestInteractable(
  x: number,
  z: number,
  list: InteractableDef[],
): InteractableDef | null {
  let best: InteractableDef | null = null;
  let bestDist = Infinity;
  for (const item of list) {
    const d = Math.hypot(x - item.x, z - item.z);
    if (d <= item.radius && d < bestDist) {
      best = item;
      bestDist = d;
    }
  }
  return best;
}

export function stepVitals(
  warmth: number,
  energy: number,
  dt: number,
  opts: {
    indoor: boolean;
    nearFire: boolean;
    running: boolean;
    sleeping: boolean;
    sitting: boolean;
    timeOfDay: TimeOfDay;
  },
): { warmth: number; energy: number } {
  let w = warmth;
  let e = energy;

  if (opts.sleeping) {
    w += 22 * dt;
    e += 26 * dt;
  } else {
    if (opts.indoor) {
      w += 9 * dt;
    } else if (opts.nearFire) {
      w += 14 * dt;
    } else {
      const chillRate = opts.timeOfDay === 'night' ? 1.05 : opts.timeOfDay === 'sunset' ? 0.65 : 0.4;
      w -= chillRate * dt;
    }

    if (opts.sitting) {
      e += 4.5 * dt;
    } else if (opts.running) {
      e -= 1.8 * dt;
    } else {
      e -= 0.18 * dt;
    }
  }

  return {
    warmth: Math.max(12, Math.min(100, w)),
    energy: Math.max(15, Math.min(100, e)),
  };
}

export function normalizeRoomCode(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 10);
  return cleaned || 'XMAS-2026';
}

export function getClockLabel(timeOfDay: TimeOfDay): string {
  if (timeOfDay === 'day') return '11:30 AM';
  if (timeOfDay === 'sunset') return '4:45 PM';
  return '9:15 PM';
}

/**
 * Scales vertical camera FOV smoothly for portrait ratios (e.g. 9:16 = 0.5625 -> 76°)
 * so horizontal framing stays comfortable instead of cropping buildings and interiors.
 */
export function getResponsiveFov(aspect: number): number {
  if (!Number.isFinite(aspect) || aspect <= 0) return 56;
  if (aspect >= 1.2) return 56;
  return Math.round(56 + Math.min(20, (1.2 - aspect) * 31.4));
}

export function clampCameraAgainstWalls(
  targetX: number,
  targetY: number,
  targetZ: number,
  camX: number,
  camY: number,
  camZ: number,
  rects: RectCollider[],
  padding = 0.45,
): { x: number; y: number; z: number } {
  const dx = camX - targetX;
  const dy = camY - targetY;
  const dz = camZ - targetZ;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 0.001) return { x: camX, y: camY, z: camZ };

  let bestT = 1.0;
  for (const r of rects) {
    if (r.blocksCamera === false) continue;
    const minY = r.minY ?? 0;
    const maxY = r.maxY ?? 5;
    if (targetY < minY && camY < minY) continue;
    if (targetY > maxY && camY > maxY) continue;

    // Slab ray intersection in 3D with padding
    const bx0 = r.minX - padding;
    const bx1 = r.maxX + padding;
    const bz0 = r.minZ - padding;
    const bz1 = r.maxZ + padding;

    let tmin = 0;
    let tmax = bestT;

    if (Math.abs(dx) < 1e-6) {
      if (targetX < bx0 || targetX > bx1) continue;
    } else {
      let tx1 = (bx0 - targetX) / dx;
      let tx2 = (bx1 - targetX) / dx;
      if (tx1 > tx2) [tx1, tx2] = [tx2, tx1];
      tmin = Math.max(tmin, tx1);
      tmax = Math.min(tmax, tx2);
      if (tmin > tmax) continue;
    }

    if (Math.abs(dz) < 1e-6) {
      if (targetZ < bz0 || targetZ > bz1) continue;
    } else {
      let tz1 = (bz0 - targetZ) / dz;
      let tz2 = (bz1 - targetZ) / dz;
      if (tz1 > tz2) [tz1, tz2] = [tz2, tz1];
      tmin = Math.max(tmin, tz1);
      tmax = Math.min(tmax, tz2);
      if (tmin > tmax) continue;
    }

    if (tmin > 0.02 && tmin < bestT) {
      bestT = tmin;
    }
  }

  const clampedT = Math.max(0.28, bestT);
  return {
    x: targetX + dx * clampedT,
    y: Math.max(0.75, targetY + dy * clampedT),
    z: targetZ + dz * clampedT,
  };
}
