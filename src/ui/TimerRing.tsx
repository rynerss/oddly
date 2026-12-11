import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

import { T } from './Type';
import { useCountdown } from './useCountdown';

export function TimerRing(props: { seconds: number; running: boolean; onDone?: () => void; size?: number }) {
  const { palette } = useTheme();
  const size = props.size ?? 64;
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const { remaining } = useCountdown(props.seconds, props.running, props.onDone);
  const progress = props.seconds > 0 ? remaining / props.seconds : 0;
  const color = progress > 0.5 ? palette.good : progress > 0.2 ? palette.sun : palette.bad;

  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessibilityRole="timer"
      accessibilityLabel={`${remaining} seconds left`}
    >
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={palette.line} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
        />
      </Svg>
      <T variant="bodyBold" style={{ fontSize: size * 0.3 }}>
        {remaining}
      </T>
    </View>
  );
}
