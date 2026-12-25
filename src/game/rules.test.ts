import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILDINGS,
  EMOTES,
  INTERACTABLES,
  STATIC_CIRCLE_COLLIDERS,
  STATIC_RECT_COLLIDERS,
  clampCameraAgainstWalls,
  detectZone,
  findNearestInteractable,
  getClockLabel,
  getResponsiveFov,
  normalizeRoomCode,
  resolvePlayerCollisions,
  stepVitals,
} from './worldData';
import { getMayaReply, getMayaTopicLine } from './mayaDialogue';
import {
  getTrackEndSec,
  getTrackStartSec,
  getTrimEnvelopeGain,
  shouldAdvanceTrimmedTrack,
} from './audioUtils';

test('all enterable buildings have unobstructed doorway passage', () => {
  for (const b of BUILDINGS.filter((x) => x.enterable)) {
    const t = b.wallThickness;
    const hw = b.width / 2;
    const hd = b.depth / 2;
    let doorX = b.cx;
    let doorZ = b.cz;
    if (b.doorSide === 'south') doorZ = b.cz + hd - t / 2;
    if (b.doorSide === 'north') doorZ = b.cz - hd + t / 2;
    if (b.doorSide === 'east') doorX = b.cx + hw - t / 2;
    if (b.doorSide === 'west') doorX = b.cx - hw + t / 2;

    const resolved = resolvePlayerCollisions(
      doorX,
      doorZ,
      0.42,
      STATIC_RECT_COLLIDERS,
      STATIC_CIRCLE_COLLIDERS,
    );
    assert.ok(
      Math.hypot(resolved.x - doorX, resolved.z - doorZ) < 0.01,
      `Doorway for ${b.id} should be unobstructed`,
    );
  }
});

test('detectZone correctly recognizes interior rooms, plaza, and campfire', () => {
  assert.equal(detectZone(0, 8), 'plaza');
  assert.equal(detectZone(-17, -13), 'cafe');
  assert.equal(detectZone(17, -13), 'restaurant');
  assert.equal(detectZone(0, -29), 'hotel');
  assert.equal(detectZone(-21, 14), 'cabin');
  assert.equal(detectZone(26, 27), 'campfire');
  assert.equal(detectZone(35, 35), 'forest');
});

test('collision solver pushes player outside the Christmas tree trunk', () => {
  const res = resolvePlayerCollisions(0.4, 0.2, 0.42, [], STATIC_CIRCLE_COLLIDERS);
  assert.ok(Math.hypot(res.x, res.z) >= 2.3);
});

test('findNearestInteractable finds cafe counter, hotel bed, and campfire log', () => {
  const cafe = findNearestInteractable(-17, -14.6, INTERACTABLES);
  assert.equal(cafe?.id, 'cafe_counter');

  const bed = findNearestInteractable(-5.6, -31.8, INTERACTABLES);
  assert.equal(bed?.type, 'sleep');

  const none = findNearestInteractable(0, 12, INTERACTABLES);
  assert.equal(none, null);
});

test('stepVitals warms indoors/sleeping and chills gently outside at night', () => {
  const outsideNight = stepVitals(80, 80, 10, {
    indoor: false,
    nearFire: false,
    running: false,
    sleeping: false,
    sitting: false,
    timeOfDay: 'night',
  });
  assert.ok(outsideNight.warmth < 80);

  const sleeping = stepVitals(50, 50, 3, {
    indoor: true,
    nearFire: false,
    running: false,
    sleeping: true,
    sitting: false,
    timeOfDay: 'night',
  });
  assert.equal(sleeping.warmth, 100);
  assert.equal(sleeping.energy, 100);
});

test('clampCameraAgainstWalls pulls camera inside when ray hits an interior wall', () => {
  const clamped = clampCameraAgainstWalls(-17, 1.6, -13, -17, 2.5, -22, STATIC_RECT_COLLIDERS, 0.4);
  assert.ok(clamped.z > -18, `Expected camera pulled inside cafe north wall, got z=${clamped.z}`);
});

test('normalizeRoomCode and clock labels behave predictably', () => {
  assert.equal(normalizeRoomCode(' co zy#2026! '), 'COZY2026');
  assert.equal(normalizeRoomCode('   '), 'XMAS-2026');
  assert.equal(getClockLabel('day'), '11:30 AM');
  assert.equal(getClockLabel('sunset'), '4:45 PM');
  assert.equal(getClockLabel('night'), '9:15 PM');
});

test('Maya dialogue replies contextually to greetings, coffee, dinner, sleep, and campfire', () => {
  assert.ok(getMayaReply('hi maya!', 'plaza', 0).length > 5);
  assert.match(getMayaReply('want hot cocoa?', 'cafe', 0).toLowerCase(), /cocoa|espresso|window|mugs|fairy/);
  assert.match(getMayaReply('let us eat dinner', 'restaurant', 0).toLowerCase(), /bistro|feast|dinner|candles|chair/);
  assert.match(getMayaReply('lets sleep at the hotel', 'hotel', 0).toLowerCase(), /lodge|duvet|rest|window|hotel|room/);
  assert.ok(getMayaTopicLine('campfire', 1).length > 10);
});

test('trimmed main-song playback helpers skip intro bumpers and trailing outros', () => {
  const track = { startSec: 12.4, endSec: 135.3 };
  assert.equal(getTrackStartSec(track), 12.4);
  assert.equal(getTrackEndSec(track, 145.7), 135.3);
  assert.equal(getTrackEndSec(track, 130.0), 130.0);
  assert.equal(getTrimEnvelopeGain(5.0, track, 145.7), 0);
  assert.equal(getTrimEnvelopeGain(12.4, track, 145.7), 0);
  assert.equal(getTrimEnvelopeGain(60.0, track, 145.7), 1);
  assert.ok(getTrimEnvelopeGain(134.9, track, 145.7) < 0.5);
  assert.equal(shouldAdvanceTrimmedTrack(134.0, track, 145.7), false);
  assert.equal(shouldAdvanceTrimmedTrack(135.25, track, 145.7), true);
});

test('getResponsiveFov widens vertical FOV for 9:16 portrait while keeping landscape at 56', () => {
  assert.equal(getResponsiveFov(16 / 9), 56);
  assert.equal(getResponsiveFov(1.2), 56);
  const portraitFov = getResponsiveFov(9 / 16);
  assert.ok(portraitFov >= 74 && portraitFov <= 78, `Expected portrait FOV near 76, got ${portraitFov}`);
});

test('cabin sofa faces west toward the stone fireplace and fireplace has a solid collider', () => {
  const sofa = INTERACTABLES.find((i) => i.id === 'cabin_sofa');
  assert.ok(sofa, 'Expected cabin_sofa interactable');
  assert.equal(sofa.facingYaw, -Math.PI / 2);
  assert.equal(sofa.companionYaw, -Math.PI / 2);
  const fp = STATIC_RECT_COLLIDERS.find((r) => r.id === 'cabin_fireplace');
  assert.ok(fp, 'Expected cabin_fireplace collider');
  assert.ok(fp.maxX < sofa.actorX, 'Fireplace collider should be west of sofa actor');
});

test('GF Home is enterable with cozy interior zone, fireplace collider, and seated meal ordering works', () => {
  const gf = BUILDINGS.find((b) => b.id === 'gf_home');
  assert.ok(gf && gf.enterable && gf.name === 'GF', 'Expected enterable GF home');
  assert.equal(detectZone(gf.cx, gf.cz), 'gf_home');
  const gfFp = STATIC_RECT_COLLIDERS.find((r) => r.id === 'gf_fireplace');
  const gfSofa = INTERACTABLES.find((i) => i.id === 'gf_sofa');
  assert.ok(gfFp && gfSofa && gfFp.maxX < gfSofa.actorX);

  const cafeOrder = INTERACTABLES.find((i) => i.id === 'cafe_counter');
  const restOrder = INTERACTABLES.find((i) => i.id === 'rest_counter');
  assert.ok(cafeOrder && cafeOrder.durationSec === 0 && cafeOrder.actorX < -19);
  assert.ok(restOrder && restOrder.durationSec === 0 && restOrder.actorX < 14);
});

test('EMOTES exposes 5 distinct emotes with unique hotkeys', () => {
  assert.equal(EMOTES.length, 5);
  assert.equal(new Set(EMOTES.map((e) => e.id)).size, 5);
  assert.equal(new Set(EMOTES.map((e) => e.hotkey)).size, 5);
});
