import React, { useState } from 'react';
import { COAT_PRESETS, normalizeRoomCode } from '../game/worldData';
import type { PlayerProfile, RelationshipStatus } from '../game/types';

interface TitleScreenProps {
  initialProfile: PlayerProfile;
  onStart: (profile: PlayerProfile) => void;
  onPreviewCoat: (coatId: string) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  initialProfile,
  onStart,
  onPreviewCoat,
}) => {
  const [name, setName] = useState(initialProfile.name);
  const [status, setStatus] = useState<RelationshipStatus>(initialProfile.status);
  const [roomCode, setRoomCode] = useState(initialProfile.roomCode);
  const [coatId, setCoatId] = useState(initialProfile.coatId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeName = name.trim().slice(0, 18) || 'Guest';
    onStart({
      name: safeName,
      status,
      roomCode: normalizeRoomCode(roomCode),
      coatId,
    });
  };

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between p-3.5 pointer-events-none">
      {/* Open upper sky/plaza zone lets the glowing Christmas Tree breathe in 9:16 */}
      <div className="flex flex-col items-center text-center pt-5 pb-2 select-none">
        <div className="flex items-center gap-2.5 drop-shadow-[0_4px_18px_rgba(0,0,0,0.8)]">
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <path d="M18 3L21.5 11.5H14.5L18 3Z" fill="#e9b96e" />
            <path d="M18 8L25 18H11L18 8Z" fill="#2c6348" stroke="#e9b96e" strokeWidth="1" />
            <path d="M18 14L27.5 25.5H8.5L18 14Z" fill="#1e4b36" stroke="#e9b96e" strokeWidth="1" />
            <rect x="15.8" y="25.5" width="4.4" height="6" rx="1" fill="#704a2e" />
          </svg>
          <h1 className="font-display text-[2rem] leading-none tracking-tight text-[#f7f1e7]">
            Winterhaven
          </h1>
        </div>
        <p className="text-[11px] text-[#e7dfd0] mt-1.5 tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
          Christmas Open World · Café · Lodge · Campfire
        </p>
      </div>

      {/* Compact portrait login card pinned toward lower safe area */}
      <div className="w-full max-w-[356px] mx-auto max-h-[68%] overflow-y-auto winter-scroll pointer-events-auto">
        <div
          className="rounded-xl p-4 border"
          style={{
            backgroundColor: 'rgba(11, 18, 32, 0.86)',
            borderColor: 'rgba(233, 185, 110, 0.28)',
            boxShadow: '0 18px 48px rgba(0, 0, 0, 0.56)',
          }}
        >
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor="guest-name" className="block text-[11px] font-medium text-[#d8cdb8] mb-1">
                Guest Name
              </label>
              <input
                id="guest-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                maxLength={18}
                className="w-full rounded-lg px-3 py-2 text-sm text-[#f7f1e7] placeholder-[#828c9c] border outline-none focus-visible:ring-2 focus-visible:ring-[#e9b96e]"
                style={{
                  backgroundColor: 'rgba(20, 31, 52, 0.92)',
                  borderColor: 'rgba(244, 239, 230, 0.16)',
                }}
              />
            </div>

            <div>
              <span className="block text-[11px] font-medium text-[#d8cdb8] mb-1">
                Company Mode
              </span>
              <div
                className="grid grid-cols-2 gap-1 p-1 rounded-lg border"
                style={{
                  backgroundColor: 'rgba(20, 31, 52, 0.85)',
                  borderColor: 'rgba(244, 239, 230, 0.12)',
                }}
                role="group"
                aria-label="Company Mode"
              >
                <button
                  type="button"
                  onClick={() => setStatus('single')}
                  aria-pressed={status === 'single'}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    status === 'single'
                      ? 'bg-[#e9b96e] text-[#141c2c]'
                      : 'text-[#c8bfae] hover:text-[#f7f1e7]'
                  }`}
                >
                  Single · Maya
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('friends')}
                  aria-pressed={status === 'friends'}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    status === 'friends'
                      ? 'bg-[#e9b96e] text-[#141c2c]'
                      : 'text-[#c8bfae] hover:text-[#f7f1e7]'
                  }`}
                >
                  Couple / Friends
                </button>
              </div>
              <p className="mt-1 text-[10px] text-[#9fa8b8] leading-snug">
                {status === 'single'
                  ? 'Maya accompanies you into every café, lodge & forest trail.'
                  : 'Hang out in a shared room lobby with active winter friends.'}
              </p>
            </div>

            <div className="grid grid-cols-[1fr_auto] gap-2.5 items-end">
              <div>
                <label htmlFor="room-code" className="block text-[11px] font-medium text-[#d8cdb8] mb-1">
                  Room Code
                </label>
                <input
                  id="room-code"
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="XMAS-2026"
                  maxLength={10}
                  className="w-full rounded-lg px-2.5 py-2 text-xs font-semibold tracking-wider text-[#f7f1e7] border outline-none focus-visible:ring-2 focus-visible:ring-[#e9b96e] tabular-nums"
                  style={{
                    backgroundColor: 'rgba(20, 31, 52, 0.92)',
                    borderColor: 'rgba(244, 239, 230, 0.16)',
                  }}
                />
              </div>

              <div>
                <span className="block text-[11px] font-medium text-[#d8cdb8] mb-1">
                  Winter Coat
                </span>
                <div className="flex items-center gap-1.5 py-1.5">
                  {COAT_PRESETS.map((c) => {
                    const selected = coatId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-label={`Select ${c.label} coat`}
                        aria-pressed={selected}
                        onClick={() => {
                          setCoatId(c.id);
                          onPreviewCoat(c.id);
                        }}
                        className={`w-6 h-6 rounded-full border-2 transition-transform focus-visible:ring-2 focus-visible:ring-[#e9b96e] ${
                          selected ? 'scale-110 border-[#f4d18e]' : 'border-white/25 hover:scale-105'
                        }`}
                        style={{ backgroundColor: c.coat }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="submit"
              data-start="true"
              className="w-full mt-1 py-2.5 px-5 rounded-lg text-sm font-semibold text-[#141923] bg-[#e9b96e] hover:bg-[#f2c882] transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e9b96e] focus-visible:ring-offset-[#0b1220]"
            >
              Enter Winterhaven
            </button>
          </form>
        </div>

        <div className="text-center mt-2">
          <span
            className="inline-block px-2.5 py-1 rounded-md text-[10px] text-[#f2ece1] tracking-wide"
            style={{ backgroundColor: 'rgba(8, 14, 26, 0.72)' }}
          >
            WASD Move · Shift Sprint · Drag Orbit · E Interact · Enter Chat
          </span>
        </div>
      </div>
    </div>
  );
};
