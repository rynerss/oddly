import React, { createContext, useCallback, useContext, useEffect } from 'react';
import { useAudioPlayer, type AudioPlayer } from 'expo-audio';

const SOURCES = {
  tap: require('../../assets/sounds/tap.wav'),
  reveal: require('../../assets/sounds/reveal.wav'),
  win: require('../../assets/sounds/win.wav'),
  lose: require('../../assets/sounds/lose.wav'),
  tick: require('../../assets/sounds/tick.wav'),
} as const;

export type SoundName = keyof typeof SOURCES;

type PlaySound = (name: SoundName) => void;

const SoundContext = createContext<PlaySound>(() => {});

export function SoundProvider({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  const tapPlayer = useAudioPlayer(SOURCES.tap);
  const revealPlayer = useAudioPlayer(SOURCES.reveal);
  const winPlayer = useAudioPlayer(SOURCES.win);
  const losePlayer = useAudioPlayer(SOURCES.lose);
  const tickPlayer = useAudioPlayer(SOURCES.tick);

  useEffect(() => {
    const players: AudioPlayer[] = [tapPlayer, revealPlayer, winPlayer, losePlayer, tickPlayer];
    for (const player of players) {
      try {
        player.volume = 0.7;
      } catch {
        // Volume is a nicety; ignore platforms that reject it before load.
      }
    }
  }, [tapPlayer, revealPlayer, winPlayer, losePlayer, tickPlayer]);

  const play = useCallback<PlaySound>(
    (name) => {
      if (!enabled) return;
      const player = { tap: tapPlayer, reveal: revealPlayer, win: winPlayer, lose: losePlayer, tick: tickPlayer }[name];
      try {
        player.seekTo(0);
        player.play();
      } catch {
        // Sound must never interrupt a round.
      }
    },
    [enabled, tapPlayer, revealPlayer, winPlayer, losePlayer, tickPlayer],
  );

  return <SoundContext.Provider value={play}>{children}</SoundContext.Provider>;
}

export function useSound(): PlaySound {
  return useContext(SoundContext);
}
