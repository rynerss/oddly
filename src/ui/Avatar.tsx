import React from 'react';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';

export const AVATAR_SPECS = [
  { bg: '#FFE2C6', skin: '#F0C49C', hair: '#2C1B16', shirt: '#FF5A3C', style: 'short', glasses: false, earrings: false },
  { bg: '#D9EFE9', skin: '#C98A5C', hair: '#1F1A2C', shirt: '#0FAE9D', style: 'curls', glasses: true, earrings: true },
  { bg: '#F5DAE4', skin: '#F7D9BB', hair: '#8E3B5E', shirt: '#7C5CFF', style: 'bob', glasses: false, earrings: true },
  { bg: '#E4DEFB', skin: '#8B5A3C', hair: '#15121C', shirt: '#FFC64A', style: 'braids', glasses: false, earrings: false },
  { bg: '#FCEDC8', skin: '#E6B183', hair: '#C9A05C', shirt: '#3E7CB1', style: 'bun', glasses: true, earrings: false },
  { bg: '#D7E7F7', skin: '#6E4326', hair: '#241713', shirt: '#FF8FA3', style: 'cap', glasses: false, earrings: false },
  { bg: '#FFE8D9', skin: '#F2C9A1', hair: '#7A4A2A', shirt: '#8FBF6A', style: 'bob', glasses: false, earrings: true },
  { bg: '#E7F0DC', skin: '#A66C43', hair: '#2B1B16', shirt: '#FF5A3C', style: 'curls', glasses: true, earrings: false },
  { bg: '#F1E4F5', skin: '#F7D9BB', hair: '#3B6E5E', shirt: '#0FAE9D', style: 'braids', glasses: false, earrings: true },
  { bg: '#FFE4E4', skin: '#D79A6B', hair: '#4A2A1D', shirt: '#7C5CFF', style: 'short', glasses: false, earrings: false },
  { bg: '#E3EEF7', skin: '#9C6540', hair: '#1F1A2C', shirt: '#FFC64A', style: 'bun', glasses: true, earrings: false },
  { bg: '#FBE9D5', skin: '#F0C49C', hair: '#C9A05C', shirt: '#3E7CB1', style: 'cap', glasses: false, earrings: true },
] as const;

const INK = '#2B1B2E';

export function Avatar({ index, size = 56, ring = false }: { index: number; size?: number; ring?: boolean }) {
  const spec = AVATAR_SPECS[Math.abs(index) % AVATAR_SPECS.length];
  const r = 50;

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx="50" cy="50" r={r} fill={spec.bg} />
      {ring ? <Circle cx="50" cy="50" r={47} fill="none" stroke={INK} strokeWidth="2.5" opacity={0.25} /> : null}

      {/* hair volume behind the head */}
      {spec.style === 'bob' ? <Rect x="26" y="26" width="48" height="40" rx="21" fill={spec.hair} /> : null}
      {spec.style === 'braids' ? (
        <>
          <Circle cx="29" cy="62" r="7.5" fill={spec.hair} />
          <Circle cx="71" cy="62" r="7.5" fill={spec.hair} />
        </>
      ) : null}
      {spec.style === 'bun' ? <Circle cx="50" cy="22" r="9" fill={spec.hair} /> : null}

      {/* shoulders + neck */}
      <Ellipse cx="50" cy="104" rx="34" ry="30" fill={spec.shirt} />
      <Rect x="44" y="56" width="12" height="16" rx="5" fill={spec.skin} />

      {/* head */}
      <Circle cx="50" cy="47" r="21" fill={spec.skin} />
      <Circle cx="28" cy="48" r="4" fill={spec.skin} />
      <Circle cx="72" cy="48" r="4" fill={spec.skin} />

      {/* hair on top */}
      {spec.style === 'cap' ? (
        <>
          <Path d="M28 42a22 22 0 0 1 44 0Z" fill={spec.shirt} />
          <Rect x="24" y="40" width="30" height="5" rx="2.5" fill={spec.shirt} />
        </>
      ) : (
        <>
          <Ellipse cx="50" cy={spec.style === 'curls' ? 33 : 36} rx="22" ry={spec.style === 'curls' ? 13 : 15} fill={spec.hair} />
          {spec.style === 'curls' ? (
            <>
              <Circle cx="33" cy="34" r="8" fill={spec.hair} />
              <Circle cx="67" cy="34" r="8" fill={spec.hair} />
              <Circle cx="50" cy="27" r="9" fill={spec.hair} />
            </>
          ) : null}
          <Path d="M31 39q5-13 19-13t19 13q-8-5-19-5t-19 5Z" fill={spec.hair} />
        </>
      )}

      {/* face */}
      <Circle cx="42" cy="48" r="2.7" fill={INK} />
      <Circle cx="58" cy="48" r="2.7" fill={INK} />
      <Circle cx="36.5" cy="54" r="3.2" fill="#F08A93" opacity={0.35} />
      <Circle cx="63.5" cy="54" r="3.2" fill="#F08A93" opacity={0.35} />
      <Path d="M44 55.5q6 5 12 0" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      {spec.glasses ? (
        <>
          <Circle cx="42" cy="48" r="7" fill="none" stroke={INK} strokeWidth="1.8" />
          <Circle cx="58" cy="48" r="7" fill="none" stroke={INK} strokeWidth="1.8" />
          <Line x1="49" y1="48" x2="51" y2="48" stroke={INK} strokeWidth="1.8" />
        </>
      ) : null}
      {spec.earrings ? (
        <>
          <Circle cx="28" cy="57" r="2.2" fill="#FFC64A" />
          <Circle cx="72" cy="57" r="2.2" fill="#FFC64A" />
        </>
      ) : null}

      {/* collar detail */}
      <Path d="M40 90q10 6 20 0" fill="none" stroke="#FFFFFF" strokeWidth="3" opacity={0.35} strokeLinecap="round" />
    </Svg>
  );
}
