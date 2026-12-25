import type { ChatMessage, PeerSnapshot, PoseState, ZoneId } from './types';

/**
 * Clean multiplayer room adapter interface.
 * Swap LocalSimulatedRoomAdapter with FirebaseRoomAdapter (Firebase Realtime DB / Firestore)
 * or SocketIORoomAdapter (WebSocket server) for live cross-device multiplayer.
 */
export interface RoomAdapter {
  roomCode: string;
  connect(localPlayerName: string): void;
  disconnect(): void;
  tick(dt: number): PeerSnapshot[];
  broadcastState(state: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pose: PoseState;
    zone: ZoneId;
  }): void;
  sendChat(text: string): void;
  onMessage(cb: (msg: ChatMessage) => void): () => void;
}

interface SimulatedFriend {
  id: string;
  name: string;
  coatColor: string;
  scarfColor: string;
  waypoints: Array<{ x: number; z: number; pause: number; pose: PoseState; zone: ZoneId }>;
  wpIndex: number;
  x: number;
  z: number;
  yaw: number;
  pauseTimer: number;
  pose: PoseState;
  zone: ZoneId;
  speed: number;
}

const FRIEND_LINES = [
  'The lights around the Christmas tree look incredible tonight!',
  'Grabbing a cinnamon latte inside Hearth & Bean — come warm up!',
  'Anyone heading out to the pine forest campfire?',
  'Happy holidays everyone! This snow is so calming.',
  'Noël Bistro has the best candlelit dinner tables.',
];

export class LocalSimulatedRoomAdapter implements RoomAdapter {
  roomCode: string;
  private friends: SimulatedFriend[] = [];
  private listeners = new Set<(msg: ChatMessage) => void>();
  private chatTimer = 18;
  private chatIndex = 0;
  private timeouts: number[] = [];
  private disconnected = false;

  constructor(roomCode: string) {
    this.roomCode = roomCode;
    this.friends = [
      {
        id: 'peer_aarav',
        name: 'Aarav',
        coatColor: '#1e304c',
        scarfColor: '#e0c097',
        x: -4.2,
        z: 5.5,
        yaw: 0.4,
        wpIndex: 0,
        pauseTimer: 2,
        pose: 'idle',
        zone: 'plaza',
        speed: 1.9,
        waypoints: [
          { x: -4.2, z: 5.5, pause: 4.5, pose: 'wave', zone: 'plaza' },
          { x: -4.2, z: -5.8, pause: 1.0, pose: 'walk', zone: 'street' },
          { x: -17, z: -6.8, pause: 1.2, pose: 'walk', zone: 'street' },
          { x: -17, z: -10.8, pause: 6.0, pose: 'drink', zone: 'cafe' },
          { x: -17, z: -6.8, pause: 1.2, pose: 'walk', zone: 'street' },
          { x: -4.2, z: -5.8, pause: 1.0, pose: 'walk', zone: 'street' },
        ],
      },
      {
        id: 'peer_priya',
        name: 'Priya',
        coatColor: '#7d2431',
        scarfColor: '#f0e2cd',
        x: 16.5,
        z: -6.8,
        yaw: Math.PI,
        wpIndex: 0,
        pauseTimer: 1.5,
        pose: 'walk',
        zone: 'street',
        speed: 1.75,
        waypoints: [
          { x: 17, z: -11.4, pause: 6.5, pose: 'eat', zone: 'restaurant' },
          { x: 17, z: -6.5, pause: 2.0, pose: 'walk', zone: 'street' },
          { x: 4.8, z: 4.6, pause: 5.0, pose: 'idle', zone: 'plaza' },
          { x: 3.5, z: 12.0, pause: 2.5, pose: 'walk', zone: 'street' },
          { x: 22.8, z: 24.5, pause: 7.0, pose: 'idle', zone: 'campfire' },
        ],
      },
      {
        id: 'peer_daniel',
        name: 'Daniel',
        coatColor: '#204538',
        scarfColor: '#c84b44',
        x: 24.4,
        z: 29.0,
        yaw: -0.6,
        wpIndex: 0,
        pauseTimer: 5.5,
        pose: 'idle',
        zone: 'campfire',
        speed: 1.6,
        waypoints: [
          { x: 23.6, z: 28.4, pause: 9.0, pose: 'idle', zone: 'campfire' },
          { x: 25.0, z: 29.6, pause: 8.0, pose: 'wave', zone: 'campfire' },
        ],
      },
    ];
  }

  connect(_localPlayerName: string) {
    this.disconnected = false;
    this.chatTimer = 18;
  }

  disconnect() {
    this.disconnected = true;
    for (const id of this.timeouts) {
      window.clearTimeout(id);
    }
    this.timeouts = [];
    this.listeners.clear();
  }

  broadcastState() {
    // Ready hook for live Firebase RTDB / Socket.io presence push.
  }

  sendChat(text: string) {
    const trimmed = text.trim();
    if (!trimmed || this.disconnected) return;
    if (Math.random() < 0.85 && this.friends.length > 0) {
      const friend = this.friends[this.chatIndex % this.friends.length];
      this.chatIndex++;
      const timerId = window.setTimeout(() => {
        this.timeouts = this.timeouts.filter((t) => t !== timerId);
        if (this.disconnected) return;
        this.emit({
          id: `fr_${Date.now()}_${Math.random()}`,
          sender: friend.name,
          role: 'friend',
          text:
            /hi|hey|hello/i.test(trimmed)
              ? `Hey! Good to see you in room ${this.roomCode}!`
              : /fire|forest/i.test(trimmed)
                ? 'On my way to the campfire clearing soon!'
                : /cafe|coffee|cocoa/i.test(trimmed)
                  ? 'Grabbing hot cocoa at Hearth & Bean right now.'
                  : 'Merry Christmas! Meet by the big tree plaza in a bit.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          accentColor: friend.coatColor,
        });
      }, 900);
      this.timeouts.push(timerId);
    }
  }

  onMessage(cb: (msg: ChatMessage) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private emit(msg: ChatMessage) {
    for (const cb of this.listeners) cb(msg);
  }

  tick(dt: number): PeerSnapshot[] {
    this.chatTimer -= dt;
    if (this.chatTimer <= 0) {
      this.chatTimer = 26 + Math.random() * 14;
      const friend = this.friends[this.chatIndex % this.friends.length];
      const text = FRIEND_LINES[this.chatIndex % FRIEND_LINES.length];
      this.chatIndex++;
      this.emit({
        id: `amb_${Date.now()}_${this.chatIndex}`,
        sender: friend.name,
        role: 'friend',
        text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        accentColor: friend.coatColor,
      });
    }

    return this.friends.map((f) => {
      const target = f.waypoints[f.wpIndex];
      const dx = target.x - f.x;
      const dz = target.z - f.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.35) {
        f.pose = target.pose;
        f.zone = target.zone;
        f.pauseTimer -= dt;
        if (f.pauseTimer <= 0) {
          f.wpIndex = (f.wpIndex + 1) % f.waypoints.length;
          f.pauseTimer = f.waypoints[f.wpIndex].pause;
        }
      } else {
        const step = Math.min(dist, f.speed * dt);
        f.x += (dx / dist) * step;
        f.z += (dz / dist) * step;
        f.yaw = Math.atan2(dx, dz);
        f.pose = 'walk';
      }

      return {
        id: f.id,
        name: f.name,
        coatColor: f.coatColor,
        scarfColor: f.scarfColor,
        x: f.x,
        y: 0,
        z: f.z,
        yaw: f.yaw,
        pose: f.pose,
        zone: f.zone,
      };
    });
  }
}
