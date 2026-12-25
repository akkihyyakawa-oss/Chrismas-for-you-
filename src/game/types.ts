export type GameMode = 'title' | 'playing' | 'paused';
export type RelationshipStatus = 'single' | 'friends';
export type TimeOfDay = 'night' | 'sunset' | 'day';
export type ZoneId =
  | 'plaza'
  | 'street'
  | 'cafe'
  | 'restaurant'
  | 'hotel'
  | 'cabin'
  | 'gf_home'
  | 'residential'
  | 'forest'
  | 'campfire';

export type EmoteId = 'wave' | 'cheer' | 'dance' | 'heart' | 'spin';

export type PoseState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sit'
  | 'eat'
  | 'drink'
  | 'sleep'
  | EmoteId;

export interface EmoteDef {
  id: EmoteId;
  label: string;
  hotkey: string;
  durationSec: number;
  toastText: string;
}

export type InteractionType = 'drink' | 'eat' | 'sleep' | 'sit' | 'fire' | 'emote';

export interface CoatPreset {
  id: string;
  label: string;
  coat: string;
  scarf: string;
  hat: string;
  pants: string;
}

export interface PlayerProfile {
  name: string;
  status: RelationshipStatus;
  roomCode: string;
  coatId: string;
}

export interface RectCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
  zone?: ZoneId;
  blocksCamera?: boolean;
}

export interface CircleCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export interface InteriorZone {
  id: ZoneId;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  ceilingY: number;
  warmthRegen: number;
}

export interface BuildingDef {
  id: string;
  name: string;
  zone: ZoneId;
  cx: number;
  cz: number;
  width: number;
  depth: number;
  height: number;
  wallThickness: number;
  doorSide: 'north' | 'south' | 'east' | 'west';
  doorOffset: number;
  doorWidth: number;
  doorHeight: number;
  enterable: boolean;
  style: 'cafe' | 'restaurant' | 'hotel' | 'cabin' | 'villa' | 'city';
}

export interface InteractableDef {
  id: string;
  type: InteractionType;
  label: string;
  actionLabel: string;
  zone: ZoneId;
  x: number;
  z: number;
  radius: number;
  actorX: number;
  actorZ: number;
  actorY: number;
  facingYaw: number;
  companionX?: number;
  companionZ?: number;
  companionYaw?: number;
  warmthDelta: number;
  energyDelta: number;
  durationSec: number;
  toastText: string;
  mayaTopic?: string;
}

export interface WaypointDef {
  id: string;
  label: string;
  zone: ZoneId;
  x: number;
  z: number;
  yaw: number;
}

export interface ChatMessage {
  id: string;
  sender: string;
  role: 'player' | 'maya' | 'friend' | 'system';
  text: string;
  timestamp: string;
  accentColor?: string;
}

export interface PeerSnapshot {
  id: string;
  name: string;
  coatColor: string;
  scarfColor: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pose: PoseState;
  zone: ZoneId;
  isCompanion?: boolean;
}

export interface SongTrack {
  id: string;
  title: string;
  source: 'procedural' | 'public' | 'upload';
  src?: string;
  proceduralIndex?: number;
  startSec?: number;
  endSec?: number;
}

export interface HudSnapshot {
  zone: ZoneId;
  zoneLabel: string;
  warmth: number;
  energy: number;
  timeOfDay: TimeOfDay;
  clockText: string;
  pose: PoseState;
  isInteracting: boolean;
  activeActionLabel: string | null;
  nearestInteractable: InteractableDef | null;
  playerX: number;
  playerZ: number;
  roomCode: string;
  peerCount: number;
  isIndoor: boolean;
  showTimeSkipModal: boolean;
  toast: string | null;
  fpsTier: 'smooth' | 'balanced';
}
