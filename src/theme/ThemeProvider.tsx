import React, { createContext, useContext, useMemo } from 'react';

import type { ThemeName } from './tokens';
import { gradients, palettes, type Palette } from './tokens';

interface ThemeValue {
  name: ThemeName;
  palette: Palette;
  gradient: [string, string, string];
  /** Accessibility: user-selected text scale, applied to the type ramp. */
  scale: number;
  /** True for the Couples night theme, used by a few illustration details. */
  dark: boolean;
}

const ThemeContext = createContext<ThemeValue>({
  name: 'party',
  palette: palettes.party,
  gradient: gradients.party,
  scale: 1,
  dark: false,
});

export function ThemeProvider(props: { name: ThemeName; scale?: number; children: React.ReactNode }) {
  const value = useMemo<ThemeValue>(
    () => ({
      name: props.name,
      palette: palettes[props.name],
      gradient: gradients[props.name],
      scale: props.scale ?? 1,
      dark: props.name === 'night',
    }),
    [props.name, props.scale],
  );
  return <ThemeContext.Provider value={value}>{props.children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  return useContext(ThemeContext);
}
