import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

export type IconName =
  | 'back'
  | 'close'
  | 'sliders'
  | 'bag'
  | 'lock'
  | 'clock'
  | 'share'
  | 'copy'
  | 'check'
  | 'chevron'
  | 'flame'
  | 'sparkle'
  | 'users'
  | 'sound'
  | 'haptics'
  | 'eye'
  | 'qr'
  | 'scan'
  | 'phone'
  | 'plus'
  | 'minus'
  | 'warning';

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const { palette } = useTheme();
  const stroke = color ?? palette.ink;
  const common = { stroke, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'back' ? <Path d="M15 5 8 12l7 7" {...common} /> : null}
      {name === 'close' ? (
        <>
          <Line x1="6" y1="6" x2="18" y2="18" {...common} />
          <Line x1="18" y1="6" x2="6" y2="18" {...common} />
        </>
      ) : null}
      {name === 'sliders' ? (
        <>
          <Line x1="4" y1="8" x2="20" y2="8" {...common} />
          <Line x1="4" y1="16" x2="20" y2="16" {...common} />
          <Circle cx="9" cy="8" r="2.4" {...common} fill={palette.surface} />
          <Circle cx="15" cy="16" r="2.4" {...common} fill={palette.surface} />
        </>
      ) : null}
      {name === 'bag' ? (
        <>
          <Path d="M5 8h14l-1.2 11H6.2L5 8Z" {...common} />
          <Path d="M9 8V6a3 3 0 0 1 6 0v2" {...common} />
        </>
      ) : null}
      {name === 'lock' ? (
        <>
          <Rect x="5" y="10" width="14" height="10" rx="3" {...common} />
          <Path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" {...common} />
        </>
      ) : null}
      {name === 'clock' ? (
        <>
          <Circle cx="12" cy="12" r="8" {...common} />
          <Path d="M12 8v4.5l3 1.8" {...common} />
        </>
      ) : null}
      {name === 'share' ? (
        <>
          <Path d="M12 15V4" {...common} />
          <Path d="M8 8l4-4 4 4" {...common} />
          <Path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" {...common} />
        </>
      ) : null}
      {name === 'copy' ? (
        <>
          <Rect x="9" y="9" width="11" height="11" rx="2.5" {...common} />
          <Path d="M15 6.5V5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15h1" {...common} />
        </>
      ) : null}
      {name === 'check' ? <Path d="M5 12.5 10 17.5 19 7" {...common} /> : null}
      {name === 'chevron' ? <Path d="M9 5l7 7-7 7" {...common} /> : null}
      {name === 'flame' ? (
        <Path d="M12 3c3.5 4 6 6.2 6 10a6 6 0 0 1-12 0c0-2 1-3.4 2.4-4.6.2 2 1 3 2.2 3.4C11.5 8.6 12 6 12 3Z" {...common} />
      ) : null}
      {name === 'sparkle' ? (
        <Path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" {...common} />
      ) : null}
      {name === 'users' ? (
        <>
          <Circle cx="9" cy="9" r="3.2" {...common} />
          <Path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" {...common} />
          <Path d="M16 6.4A3 3 0 0 1 16 12" {...common} />
          <Path d="M17 14.8c2 .5 3.2 2 3.5 4.2" {...common} />
        </>
      ) : null}
      {name === 'sound' ? (
        <>
          <Path d="M5 10v4h3l4 3.5v-11L8 10H5Z" {...common} />
          <Path d="M16 9a4 4 0 0 1 0 6" {...common} />
        </>
      ) : null}
      {name === 'haptics' ? (
        <>
          <Rect x="8" y="3" width="8" height="18" rx="2.5" {...common} />
          <Path d="M4 8v8M20 8v8" {...common} />
        </>
      ) : null}
      {name === 'eye' ? (
        <>
          <Path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Z" {...common} />
          <Circle cx="12" cy="12" r="2.6" {...common} />
        </>
      ) : null}
      {name === 'qr' ? (
        <>
          <Rect x="4" y="4" width="7" height="7" rx="1.5" {...common} />
          <Rect x="13" y="4" width="7" height="7" rx="1.5" {...common} />
          <Rect x="4" y="13" width="7" height="7" rx="1.5" {...common} />
          <Path d="M13.5 13.5h3v3h-3Z" {...common} />
          <Path d="M19.5 16.5v3h-3" {...common} />
        </>
      ) : null}
      {name === 'scan' ? (
        <>
          <Path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" {...common} />
          <Line x1="4" y1="12" x2="20" y2="12" {...common} />
        </>
      ) : null}
      {name === 'phone' ? (
        <>
          <Rect x="7" y="3" width="10" height="18" rx="2.5" {...common} />
          <Line x1="10.5" y1="18" x2="13.5" y2="18" {...common} />
        </>
      ) : null}
      {name === 'plus' ? (
        <>
          <Line x1="12" y1="5" x2="12" y2="19" {...common} />
          <Line x1="5" y1="12" x2="19" y2="12" {...common} />
        </>
      ) : null}
      {name === 'minus' ? <Line x1="5" y1="12" x2="19" y2="12" {...common} /> : null}
      {name === 'warning' ? (
        <>
          <Path d="M12 4 21 20H3L12 4Z" {...common} />
          <Line x1="12" y1="10" x2="12" y2="14.5" {...common} />
          <Circle cx="12" cy="17.4" r="0.9" fill={stroke} stroke="none" />
        </>
      ) : null}
    </Svg>
  );
}
