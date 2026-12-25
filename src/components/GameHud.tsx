import React, { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Flame,
  Hand,
  Heart,
  MessageSquare,
  Moon,
  Music2,
  PartyPopper,
  Pause,
  Play,
  Repeat,
  RotateCw,
  Send,
  SkipBack,
  SkipForward,
  Smile,
  Sparkles,
  Sun,
  Sunrise,
  Upload,
  Volume2,
  Zap,
  X,
} from 'lucide-react';
import { EMOTES, WAYPOINTS } from '../game/worldData';
import type { ChatMessage, EmoteId, HudSnapshot, SongTrack, TimeOfDay } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  isSingleMode: boolean;
  messages: ChatMessage[];
  audioState: {
    tracks: SongTrack[];
    currentTrack: SongTrack;
    isPlaying: boolean;
    loopPlaylist: boolean;
    volume: number;
  };
  chatOpen: boolean;
  setChatOpen: (v: boolean) => void;
  onSendChat: (text: string) => void;
  onInteract: () => void;
  onEmote: (emote: EmoteId) => void;
  onTeleport: (waypointId: string) => void;
  onTimeChange: (t: TimeOfDay) => void;
  onWakeSkip: (t: TimeOfDay) => void;
  onPause: () => void;
  onTogglePlay: () => void;
  onNextTrack: () => void;
  onPrevTrack: () => void;
  onToggleLoop: () => void;
  onVolumeChange: (v: number) => void;
  onUploadSongs: (files: FileList) => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  isSingleMode,
  messages,
  audioState,
  chatOpen,
  setChatOpen,
  onSendChat,
  onInteract,
  onEmote,
  onTeleport,
  onTimeChange,
  onWakeSkip,
  onPause,
  onTogglePlay,
  onNextTrack,
  onPrevTrack,
  onToggleLoop,
  onVolumeChange,
  onUploadSongs,
}) => {
  const [mapOpen, setMapOpen] = useState(false);
  const [musicOpen, setMusicOpen] = useState(false);
  const [emotesOpen, setEmotesOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (chatOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = window.setTimeout(() => chatInputRef.current?.focus(), 60);
      return () => window.clearTimeout(timer);
    }
  }, [chatOpen, messages.length]);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    onSendChat(text);
    setChatInput('');
  };

  const cycleTime = () => {
    const order: TimeOfDay[] = ['night', 'sunset', 'day'];
    const idx = order.indexOf(hud.timeOfDay);
    onTimeChange(order[(idx + 1) % order.length]);
  };

  const TimeIcon = hud.timeOfDay === 'day' ? Sun : hud.timeOfDay === 'sunset' ? Sunrise : Moon;

  return (
    <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5">
      {/* Top Row: Left Zone/Vitals + Right Utility Icons (sized natively for 9:16 portrait) */}
      <div className="flex items-start justify-between gap-1.5">
        {/* Top-left compact status cluster */}
        <div
          className="rounded-lg px-2 py-1.5 border pointer-events-auto min-w-0 flex-1 max-w-[216px]"
          style={{
            backgroundColor: 'rgba(11, 18, 32, 0.84)',
            borderColor: 'rgba(233, 185, 110, 0.24)',
          }}
        >
          <div className="font-display text-[13px] leading-tight text-[#f7f1e7] truncate">
            {hud.zoneLabel}
          </div>
          <div className="text-[10px] text-[#c3baa9] flex items-center gap-1 mt-0.5 tabular-nums truncate">
            <span>{hud.clockText}</span>
            <span aria-hidden="true">·</span>
            <span>{hud.peerCount} {isSingleMode ? 'here' : 'online'}</span>
          </div>

          {/* Warmth & Energy slim bars */}
          <div className="grid grid-cols-2 gap-2 mt-1.5">
            <div>
              <div className="flex items-center justify-between text-[9px] text-[#e7be82] mb-0.5 tabular-nums">
                <span className="inline-flex items-center gap-0.5">
                  <Flame className="w-2.5 h-2.5" /> Warmth
                </span>
                <span>{hud.warmth}</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-[#e9a04e] transition-transform duration-300 origin-left"
                  style={{ transform: `scaleX(${Math.max(0.05, hud.warmth / 100)})` }}
                />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between text-[9px] text-[#a7d5c3] mb-0.5 tabular-nums">
                <span className="inline-flex items-center gap-0.5">
                  <Zap className="w-2.5 h-2.5" /> Energy
                </span>
                <span>{hud.energy}</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-[#6cc09c] transition-transform duration-300 origin-left"
                  style={{ transform: `scaleX(${Math.max(0.05, hud.energy / 100)})` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Top-right compact utility square icon buttons */}
        <div className="flex items-center gap-1 pointer-events-auto shrink-0">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Explore Places"
            aria-expanded={mapOpen}
            onClick={(e) => {
              e.currentTarget.blur();
              setMusicOpen(false);
              setMapOpen((v) => !v);
            }}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors ${
              mapOpen
                ? 'bg-[#e9b96e] text-[#141c2c] border-[#e9b96e]'
                : 'text-[#f4efe6] border-[#e9b96e]/25 hover:border-[#e9b96e]/60'
            }`}
            style={mapOpen ? undefined : { backgroundColor: 'rgba(11, 18, 32, 0.84)' }}
          >
            <Compass className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={isSingleMode ? 'Chat with Maya' : 'Room Chat'}
            aria-expanded={chatOpen}
            onClick={(e) => {
              e.currentTarget.blur();
              setMapOpen(false);
              setMusicOpen(false);
              setChatOpen(!chatOpen);
            }}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors ${
              chatOpen
                ? 'bg-[#e9b96e] text-[#141c2c] border-[#e9b96e]'
                : 'text-[#f4efe6] border-[#e9b96e]/25 hover:border-[#e9b96e]/60'
            }`}
            style={chatOpen ? undefined : { backgroundColor: 'rgba(11, 18, 32, 0.84)' }}
          >
            <MessageSquare className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Music Playlist"
            aria-expanded={musicOpen}
            onClick={(e) => {
              e.currentTarget.blur();
              setMapOpen(false);
              setChatOpen(false);
              setMusicOpen((v) => !v);
            }}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors ${
              musicOpen
                ? 'bg-[#e9b96e] text-[#141c2c] border-[#e9b96e]'
                : 'text-[#f4efe6] border-[#e9b96e]/25 hover:border-[#e9b96e]/60'
            }`}
            style={musicOpen ? undefined : { backgroundColor: 'rgba(11, 18, 32, 0.84)' }}
          >
            <Music2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Switch Time of Day"
            onClick={(e) => {
              e.currentTarget.blur();
              cycleTime();
            }}
            className="w-8 h-8 rounded-lg border flex items-center justify-center text-[#f4efe6] border-[#e9b96e]/25 hover:border-[#e9b96e]/60 transition-colors"
            style={{ backgroundColor: 'rgba(11, 18, 32, 0.84)' }}
          >
            <TimeIcon className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause Menu"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-8 h-8 rounded-lg border flex items-center justify-center text-[#f4efe6] border-[#e9b96e]/25 hover:border-[#e9b96e]/60 transition-colors"
            style={{ backgroundColor: 'rgba(11, 18, 32, 0.84)' }}
          >
            <Pause className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Compact floating Emotes toggle tucked below top-right utility row */}
      {!chatOpen && !hud.showTimeSkipModal && !mapOpen && (
        <div className="absolute top-[52px] right-2.5 flex flex-col items-end gap-1.5 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Emotes"
            aria-expanded={emotesOpen}
            onClick={(e) => {
              e.currentTarget.blur();
              setMusicOpen(false);
              setEmotesOpen((v) => !v);
            }}
            className={`px-2 py-1 rounded-lg border text-[10px] font-semibold flex items-center gap-1 transition-colors ${
              emotesOpen
                ? 'bg-[#e9b96e] text-[#141c2c] border-[#e9b96e]'
                : 'text-[#f4efe6] border-[#e9b96e]/25 hover:border-[#e9b96e]/60'
            }`}
            style={emotesOpen ? undefined : { backgroundColor: 'rgba(11, 18, 32, 0.84)' }}
          >
            <Smile className="w-3 h-3" /> Emotes
          </button>

          {emotesOpen && (
            <div
              className="rounded-xl border p-1.5 grid grid-cols-1 gap-1 w-[108px] z-20"
              style={{
                backgroundColor: 'rgba(11, 18, 32, 0.94)',
                borderColor: 'rgba(233, 185, 110, 0.28)',
              }}
            >
              {EMOTES.map((em) => {
                const Icon =
                  em.id === 'wave'
                    ? Hand
                    : em.id === 'cheer'
                      ? PartyPopper
                      : em.id === 'dance'
                        ? Sparkles
                        : em.id === 'heart'
                          ? Heart
                          : RotateCw;
                const active = hud.pose === em.id;
                return (
                  <button
                    key={em.id}
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onEmote(em.id);
                      setEmotesOpen(false);
                    }}
                    className={`flex items-center justify-between px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-[#e9b96e] text-[#141c2c]'
                        : 'text-[#f4efe6] hover:bg-white/10'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5" />
                      {em.label}
                    </span>
                    <span className="text-[9px] opacity-60">{em.hotkey}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Collapsible Quick Visit Panel (top-right below buttons) */}
      {mapOpen && (
        <div
          className="absolute top-[86px] right-2.5 w-56 max-w-[calc(100%-20px)] rounded-xl border p-3 pointer-events-auto z-20"
          style={{
            backgroundColor: 'rgba(11, 18, 32, 0.94)',
            borderColor: 'rgba(233, 185, 110, 0.28)',
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#f4efe6]">Quick Visit</span>
            <button
              type="button"
              aria-label="Close Quick Visit"
              onClick={() => setMapOpen(false)}
              className="text-[#b8afa0] hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-1">
            {WAYPOINTS.map((wp) => (
              <button
                key={wp.id}
                type="button"
                onClick={() => {
                  onTeleport(wp.id);
                  setMapOpen(false);
                }}
                className={`text-left px-2.5 py-2 rounded-md text-xs transition-colors flex items-center justify-between ${
                  hud.zone === wp.zone
                    ? 'bg-[#e9b96e]/20 text-[#f7d89c] font-semibold'
                    : 'text-[#ddd5c7] hover:bg-white/10'
                }`}
              >
                <span>{wp.label}</span>
                {hud.zone === wp.zone && <span className="text-[10px]">Here</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible Music Player Panel */}
      {musicOpen && (
        <div
          className="absolute bottom-[92px] left-2.5 right-2.5 mx-auto max-w-[360px] rounded-xl border p-3.5 pointer-events-auto z-20"
          style={{
            backgroundColor: 'rgba(11, 18, 32, 0.94)',
            borderColor: 'rgba(233, 185, 110, 0.28)',
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#f7f1e7] truncate">
                {audioState.currentTrack.title}
              </div>
              <div className="text-[10px] text-[#b8afa0]">
                {audioState.currentTrack.source === 'procedural'
                  ? 'Ambient Christmas Synth'
                  : audioState.currentTrack.source === 'upload'
                    ? 'Custom Local Track'
                    : 'Main Song · Looping Playlist'}
              </div>
            </div>
            <button
              type="button"
              aria-label="Close Music Player"
              onClick={() => setMusicOpen(false)}
              className="text-[#b8afa0] hover:text-white ml-2"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 my-2.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous Track"
                onClick={onPrevTrack}
                className="w-8 h-8 rounded-md hover:bg-white/10 flex items-center justify-center text-[#f4efe6]"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label={audioState.isPlaying ? 'Pause Music' : 'Play Music'}
                onClick={onTogglePlay}
                className="w-9 h-9 rounded-full bg-[#e9b96e] text-[#141c2c] flex items-center justify-center hover:bg-[#f2ca86]"
              >
                {audioState.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              <button
                type="button"
                aria-label="Next Track"
                onClick={onNextTrack}
                className="w-8 h-8 rounded-md hover:bg-white/10 flex items-center justify-center text-[#f4efe6]"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              aria-label="Toggle Loop Playlist"
              aria-pressed={audioState.loopPlaylist}
              onClick={onToggleLoop}
              className={`px-2 py-1.5 rounded-md text-[11px] flex items-center gap-1 border ${
                audioState.loopPlaylist
                  ? 'border-[#e9b96e]/70 text-[#f5d599]'
                  : 'border-white/15 text-[#9ca5b5]'
              }`}
            >
              <Repeat className="w-3 h-3" /> Loop
            </button>
          </div>

          <div className="flex items-center gap-2 mb-2.5">
            <Volume2 className="w-3.5 h-3.5 text-[#c8bfae] shrink-0" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              aria-label="Music Volume"
              value={audioState.volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              className="winter-slider flex-1"
            />
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="audio/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) {
                onUploadSongs(e.target.files);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full py-1.5 px-3 rounded-md text-[11px] font-medium border border-[#e9b96e]/30 text-[#f4efe6] hover:bg-white/10 flex items-center justify-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" /> Add Custom MP3s
          </button>
        </div>
      )}

      {/* Collapsible Chat Drawer (Maya / Room Friends) */}
      {chatOpen && (
        <div
          className="absolute bottom-3 left-2.5 right-2.5 mx-auto max-w-[390px] rounded-xl border flex flex-col max-h-[56%] pointer-events-auto z-20"
          style={{
            backgroundColor: 'rgba(11, 18, 32, 0.94)',
            borderColor: 'rgba(233, 185, 110, 0.28)',
          }}
        >
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-white/10">
            <span className="text-xs font-semibold text-[#f7f1e7]">
              {isSingleMode ? 'Maya · Companion Chat' : `Room ${hud.roomCode} · Chat`}
            </span>
            <button
              type="button"
              aria-label="Close Chat"
              onClick={() => setChatOpen(false)}
              className="text-[#b8afa0] hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2 winter-scroll text-xs min-h-[120px]">
            {messages.map((m) => (
              <div key={m.id} className={m.role === 'player' ? 'text-right' : 'text-left'}>
                <div className="text-[10px] text-[#9ea6b5] mb-0.5">
                  <span className="font-semibold text-[#e9c88a]">{m.sender}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">{m.timestamp}</span>
                </div>
                <div
                  className={`inline-block rounded-lg px-2.5 py-1.5 text-left max-w-[92%] leading-relaxed ${
                    m.role === 'player'
                      ? 'bg-[#e9b96e]/25 text-[#fff6e6]'
                      : m.role === 'maya'
                        ? 'bg-[#6f2330]/55 text-[#f7f0e6]'
                        : 'bg-white/10 text-[#e8e3d9]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Quick conversation starter chips */}
          <div className="px-2.5 pb-1.5 flex items-center gap-1 overflow-x-auto">
            {['Hi Maya!', 'Hot cocoa?', 'Campfire?', 'Merry Christmas!'].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => onSendChat(prompt)}
                className="shrink-0 px-2 py-1 rounded text-[10px] bg-white/8 hover:bg-white/15 text-[#ddd3c3] whitespace-nowrap"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={handleChatSubmit} className="p-2 border-t border-white/10 flex gap-1.5">
            <input
              ref={chatInputRef}
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Write a message..."
              maxLength={140}
              className="flex-1 min-w-0 rounded-md px-2.5 py-1.5 text-xs bg-white/10 text-[#f7f1e7] placeholder-[#8e97a8] outline-none focus-visible:ring-1 focus-visible:ring-[#e9b96e]"
            />
            <button
              type="submit"
              aria-label="Send Message"
              className="px-2.5 py-1.5 rounded-md bg-[#e9b96e] text-[#141c2c] hover:bg-[#f2ca86]"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Subtle notification toast tucked cleanly below top bar for 9:16 */}
      {hud.toast && !hud.showTimeSkipModal && !mapOpen && !emotesOpen && (
        <div className="absolute top-[90px] left-1/2 -translate-x-1/2 pointer-events-none max-w-[92%]">
          <div
            className="px-3 py-1.5 rounded-lg text-[11px] text-[#f7f1e7] border whitespace-nowrap truncate"
            style={{
              backgroundColor: 'rgba(11, 18, 32, 0.86)',
              borderColor: 'rgba(233, 185, 110, 0.28)',
            }}
          >
            {hud.toast}
          </div>
        </div>
      )}

      {/* Hotel Bed Time-Skip Modal */}
      {hud.showTimeSkipModal && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 pointer-events-auto" style={{ backgroundColor: 'rgba(5, 10, 20, 0.55)' }}>
          <div
            className="w-full max-w-sm rounded-xl border p-5 text-center"
            style={{
              backgroundColor: 'rgba(12, 20, 35, 0.96)',
              borderColor: 'rgba(233, 185, 110, 0.36)',
            }}
          >
            <h2 className="font-display text-xl text-[#f7f1e7]">Resting at Alpine Star Lodge</h2>
            <p className="text-xs text-[#c7beae] mt-1.5 mb-4">
              Warmth & Energy restored to 100%. Choose when you would like to wake up.
            </p>
            <div className="grid grid-cols-3 gap-2 mb-3">
              <button
                type="button"
                onClick={() => onWakeSkip('day')}
                className="py-2.5 px-2 rounded-lg border border-white/15 hover:border-[#e9b96e] text-xs font-medium text-[#f7f1e7] flex flex-col items-center gap-1"
              >
                <Sun className="w-4 h-4 text-[#f5d27b]" /> Morning
              </button>
              <button
                type="button"
                onClick={() => onWakeSkip('sunset')}
                className="py-2.5 px-2 rounded-lg border border-white/15 hover:border-[#e9b96e] text-xs font-medium text-[#f7f1e7] flex flex-col items-center gap-1"
              >
                <Sunrise className="w-4 h-4 text-[#f0a26c]" /> Sunset
              </button>
              <button
                type="button"
                onClick={() => onWakeSkip('night')}
                className="py-2.5 px-2 rounded-lg border border-white/15 hover:border-[#e9b96e] text-xs font-medium text-[#f7f1e7] flex flex-col items-center gap-1"
              >
                <Moon className="w-4 h-4 text-[#a8c5f0]" /> Night
              </button>
            </div>
            <button
              type="button"
              onClick={onInteract}
              className="w-full py-2 rounded-lg bg-[#e9b96e] text-[#141c2c] text-xs font-semibold hover:bg-[#f2c882]"
            >
              Get Up Now
            </button>
          </div>
        </div>
      )}

      {/* Bottom Area: Contextual [E] Prompt + Compact Now-Playing Bar for 9:16 */}
      <div className="flex flex-col items-center gap-2 pb-1">
        {/* Contextual Interaction Button (prominently centered above bottom margin) */}
        {(hud.nearestInteractable || hud.isInteracting) && !hud.showTimeSkipModal && !chatOpen && (
          <button
            type="button"
            onClick={onInteract}
            className="pointer-events-auto px-4 py-2 rounded-lg bg-[#e9b96e] text-[#141c2c] text-xs font-semibold hover:bg-[#f3cb85] transition-colors flex items-center gap-2 shadow-lg whitespace-nowrap"
          >
            <span className="px-1.5 py-0.5 rounded bg-[#141c2c]/15 font-mono text-[10px]">E</span>
            <span>
              {hud.isInteracting
                ? 'Stand Up'
                : hud.nearestInteractable?.actionLabel}
            </span>
          </button>
        )}

        {/* Slim single-row footer: Music pill + key hint (hidden on coarse touch screens where MobileControls sit) */}
        {!chatOpen && (
          <div className="w-full hidden [@media(pointer:fine)]:flex items-center justify-between gap-2">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setMapOpen(false);
                setMusicOpen((v) => !v);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] text-[#f4efe6] pointer-events-auto hover:border-[#e9b96e]/60 transition-colors min-w-0 max-w-[215px]"
              style={{
                backgroundColor: 'rgba(11, 18, 32, 0.84)',
                borderColor: 'rgba(233, 185, 110, 0.24)',
              }}
            >
              <Music2 className="w-3 h-3 text-[#e9b96e] shrink-0" />
              <span className="truncate">{audioState.currentTrack.title}</span>
              <span className="text-[9px] text-[#b8afa0] shrink-0">
                {audioState.isPlaying ? '▶' : '❚❚'}
              </span>
            </button>

            <div
              className="text-[10px] text-[#f0e9dc] px-2 py-1.5 rounded-lg whitespace-nowrap shrink-0"
              style={{ backgroundColor: 'rgba(11, 18, 32, 0.72)' }}
            >
              E Interact · F Wave · Enter Chat
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
