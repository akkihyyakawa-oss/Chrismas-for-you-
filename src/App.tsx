import { useCallback, useEffect, useRef, useState } from 'react';
import { WinterAudioManager, DEFAULT_PROCEDURAL_TRACKS } from './game/audio';
import { WinterWorldEngine } from './game/engine';
import { getMayaReply } from './game/mayaDialogue';
import { COAT_PRESETS, ZONE_LABELS, getClockLabel } from './game/worldData';
import type { ChatMessage, GameMode, HudSnapshot, PlayerProfile, TimeOfDay } from './game/types';
import { TitleScreen } from './components/TitleScreen';
import { GameHud } from './components/GameHud';
import { MobileControls } from './components/MobileControls';

const INITIAL_HUD: HudSnapshot = {
  zone: 'plaza',
  zoneLabel: ZONE_LABELS.plaza,
  warmth: 88,
  energy: 92,
  timeOfDay: 'night',
  clockText: getClockLabel('night'),
  pose: 'idle',
  isInteracting: false,
  activeActionLabel: null,
  nearestInteractable: null,
  playerX: 0,
  playerZ: 10.4,
  roomCode: 'XMAS-2026',
  peerCount: 4,
  isIndoor: false,
  showTimeSkipModal: false,
  toast: null,
  fpsTier: 'smooth',
};

const STORAGE_KEY = 'winterhaven_profile_v1';

function loadSavedProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
      return {
        name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : 'Alex',
        status: parsed.status === 'friends' ? 'friends' : 'single',
        roomCode: typeof parsed.roomCode === 'string' && parsed.roomCode ? parsed.roomCode : 'XMAS-2026',
        coatId:
          typeof parsed.coatId === 'string' && COAT_PRESETS.some((c) => c.id === parsed.coatId)
            ? parsed.coatId
            : COAT_PRESETS[0].id,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    name: 'Alex',
    status: 'single',
    roomCode: 'XMAS-2026',
    coatId: COAT_PRESETS[0].id,
  };
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<WinterWorldEngine | null>(null);
  const audioRef = useRef<WinterAudioManager | null>(null);
  const mayaTurnRef = useRef(0);
  const mayaReplyTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const [profile, setProfile] = useState<PlayerProfile>(() => loadSavedProfile());
  const [mode, setMode] = useState<GameMode>('title');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome_maya',
      sender: 'Maya',
      role: 'maya',
      text: 'Welcome to Winterhaven! Walk into Hearth & Bean Café, Noël Bistro, Alpine Star Lodge, or follow the lanterns to the forest campfire.',
      timestamp: '9:15 PM',
      accentColor: '#9c2d3c',
    },
  ]);

  const [audioState, setAudioState] = useState({
    tracks: DEFAULT_PROCEDURAL_TRACKS,
    currentTrack: DEFAULT_PROCEDURAL_TRACKS[0],
    isPlaying: false,
    loopPlaylist: true,
    volume: 0.45,
  });

  // Sync body dataset state for accessibility & automated verification
  useEffect(() => {
    document.body.dataset.state = mode;
  }, [mode]);

  const appendMessage = useCallback((msg: ChatMessage) => {
    setMessages((prev) => [...prev.slice(-39), msg]);
  }, []);

  const handleStart = useCallback(
    (nextProfile: PlayerProfile) => {
      setProfile(nextProfile);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextProfile));
      } catch {
        // ignore storage quota
      }
      setMode('playing');
      engineRef.current?.startSession(nextProfile);
    },
    [],
  );

  // Mount Three.js engine & audio manager once
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const audio = new WinterAudioManager();
    audioRef.current = audio;
    const unsubAudio = audio.subscribe(() => setAudioState(audio.getState()));
    void audio.loadPublicManifest();

    const engine = new WinterWorldEngine(mount, audio, {
      onHudUpdate: (snap) => setHud(snap),
      onChatMessage: (msg) => appendMessage(msg),
    });
    engineRef.current = engine;

    // Optional ?autostart=1 support to skip straight into gameplay
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const saved = loadSavedProfile();
      setMode('playing');
      engine.startSession(saved, false);
    }

    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (mayaReplyTimerRef.current !== null) {
        window.clearTimeout(mayaReplyTimerRef.current);
        mayaReplyTimerRef.current = null;
      }
      unsubAudio();
      engine.dispose();
      engineRef.current = null;
      audio.dispose();
      audioRef.current = null;
    };
  }, [appendMessage]);

  // Global Pause & Chat shortcut keys
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (e.code === 'Escape') {
        if (chatOpen) {
          setChatOpen(false);
          return;
        }
        if (mode === 'playing') {
          setMode('paused');
          engineRef.current?.setMode('paused');
        } else if (mode === 'paused') {
          setMode('playing');
          engineRef.current?.setMode('playing');
        }
        return;
      }

      if (isTyping) return;

      if (mode === 'playing' && e.code === 'KeyP') {
        setMode('paused');
        engineRef.current?.setMode('paused');
      } else if (mode === 'paused' && e.code === 'KeyP') {
        setMode('playing');
        engineRef.current?.setMode('playing');
      } else if (mode === 'playing' && e.code === 'Enter') {
        e.preventDefault();
        setChatOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, chatOpen]);

  const handleSendChat = useCallback(
    (text: string) => {
      const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      appendMessage({
        id: `p_${Date.now()}`,
        sender: profile.name,
        role: 'player',
        text,
        timestamp: nowStr,
      });

      engineRef.current?.sendPlayerChat(text);

      if (profile.status === 'single') {
        const zone = engineRef.current?.getCurrentZone() ?? hud.zone;
        const reply = getMayaReply(text, zone, mayaTurnRef.current++);
        if (mayaReplyTimerRef.current !== null) {
          window.clearTimeout(mayaReplyTimerRef.current);
        }
        mayaReplyTimerRef.current = window.setTimeout(() => {
          mayaReplyTimerRef.current = null;
          if (!mountedRef.current) return;
          appendMessage({
            id: `maya_${Date.now()}`,
            sender: 'Maya',
            role: 'maya',
            text: reply,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            accentColor: '#9c2d3c',
          });
        }, 480);
      }
    },
    [appendMessage, hud.zone, profile.name, profile.status],
  );

  const handleResume = () => {
    setMode('playing');
    engineRef.current?.setMode('playing');
  };

  const handleReturnTitle = () => {
    if (mayaReplyTimerRef.current !== null) {
      window.clearTimeout(mayaReplyTimerRef.current);
      mayaReplyTimerRef.current = null;
    }
    setChatOpen(false);
    setMode('title');
    engineRef.current?.setMode('title');
  };

  const handleTimeChange = (t: TimeOfDay) => {
    engineRef.current?.applyTimeOfDay(t);
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-[#060b14] overflow-hidden">
      {/* Locked responsive 9:16 portrait game stage */}
      <div
        data-game-stage="9:16"
        className="relative aspect-[9/16] w-full h-full max-w-[calc(100vh*9/16)] max-h-[calc(100vw*16/9)] overflow-hidden bg-[#0b1322] shadow-[0_0_80px_rgba(0,0,0,0.85)] ring-1 ring-[#e9b96e]/15"
      >
        {/* Isolated WebGL canvas container — never re-mounted on React HUD updates */}
        <div ref={mountRef} className="w-full h-full" />

        {mode === 'title' && (
          <TitleScreen
            initialProfile={profile}
            onStart={handleStart}
            onPreviewCoat={(id) => engineRef.current?.previewCoat(id)}
          />
        )}

        {mode === 'playing' && (
          <>
            <GameHud
              hud={hud}
              isSingleMode={profile.status === 'single'}
              messages={messages}
              audioState={audioState}
              chatOpen={chatOpen}
              setChatOpen={setChatOpen}
              onSendChat={handleSendChat}
              onInteract={() => engineRef.current?.triggerInteract()}
              onEmote={(id) => engineRef.current?.triggerEmote(id)}
              onTeleport={(id) => engineRef.current?.teleportTo(id)}
              onTimeChange={handleTimeChange}
              onWakeSkip={(t) => engineRef.current?.wakeAndSkipTime(t)}
              onPause={() => {
                setMode('paused');
                engineRef.current?.setMode('paused');
              }}
              onTogglePlay={() => audioRef.current?.togglePlay()}
              onNextTrack={() => audioRef.current?.next()}
              onPrevTrack={() => audioRef.current?.prev()}
              onToggleLoop={() => audioRef.current?.toggleLoop()}
              onVolumeChange={(v) => audioRef.current?.setVolume(v)}
              onUploadSongs={(files) => audioRef.current?.addLocalFiles(files)}
            />
            {!chatOpen && !hud.showTimeSkipModal && (
              <MobileControls
                canInteract={Boolean(hud.nearestInteractable || hud.isInteracting)}
                onJoystick={(x, y) => engineRef.current?.setJoystick(x, y)}
                onSprint={(s) => engineRef.current?.setMobileSprint(s)}
                onInteract={() => engineRef.current?.triggerInteract()}
                onWave={() => engineRef.current?.triggerWave()}
              />
            )}
          </>
        )}

        {mode === 'paused' && (
          <div
            className="absolute inset-0 z-30 flex items-center justify-center p-4"
            style={{ backgroundColor: 'rgba(6, 11, 22, 0.62)' }}
          >
            <div
              className="w-full max-w-xs rounded-xl border p-6 text-center"
              style={{
                backgroundColor: 'rgba(12, 20, 35, 0.96)',
                borderColor: 'rgba(233, 185, 110, 0.32)',
              }}
            >
              <h2 className="font-display text-2xl text-[#f7f1e7]">Paused</h2>
              <p className="text-xs text-[#c5bca9] mt-1 mb-5">
                {hud.zoneLabel} · {hud.clockText}
              </p>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleResume}
                  className="w-full py-2.5 rounded-lg bg-[#e9b96e] text-[#141c2c] text-sm font-semibold hover:bg-[#f3cb85]"
                >
                  Resume
                </button>
                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.teleportTo('plaza');
                    handleResume();
                  }}
                  className="w-full py-2.5 rounded-lg border border-white/15 text-[#f7f1e7] text-sm hover:bg-white/10"
                >
                  Return to Tree Plaza
                </button>
                <button
                  type="button"
                  onClick={handleReturnTitle}
                  className="w-full py-2.5 rounded-lg border border-white/15 text-[#c8bfae] text-sm hover:text-white hover:bg-white/5"
                >
                  Guest Login Screen
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
