import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { SITE_URL } from '@/game/link';
import { useGame } from '@/state/GameProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Avatar } from '@/ui/Avatar';
import { Icon } from '@/ui/Icon';
import { select } from '@/platform/haptics';

import { T } from './Type';

export interface ShareCardProps {
  variant: 'group' | 'couple';
  kicker: string;
  headline: string;
  clues?: { name: string; text?: string; avatar: number }[];
  answerLabel: string;
  answer: string;
  code: string;
  players: { name: string; avatar: number }[];
}

/**
 * Result card designed at 4:5 for a chat thumbnail, with the 9:16 export in
 * mind: everything critical sits inside a centre-safe band.
 */
export function ShareCard(props: ShareCardProps) {
  const { t } = useGame();
  const { palette } = useTheme();
  const [revealed, setRevealed] = useState(false);
  const group = props.variant === 'group';
  // The shared PNG needs a way back to the app; show the web address on the card.
  const site = SITE_URL.replace(/^https?:\/\//, '');

  return (
    <View style={styles.wrap} accessibilityLabel={t('share.roundCard')}>
      <LinearGradient
        colors={group ? ['#2A1230', '#5C1F2E', '#8A2E27'] : ['#1A1026', '#3A2148', '#2A1838']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        <View style={styles.cardHead}>
          <T variant="label" tone="sun">
            {`Oddly · ${props.kicker}`}
          </T>
          <T variant="label" style={{ color: '#FFF3E4', opacity: 0.65 }}>
            {props.code}
          </T>
        </View>

        <T variant="display" tone="primaryInk" style={styles.headline}>
          {props.headline}
        </T>

        <View style={styles.avatars}>
          {props.players.slice(0, 8).map((player, index) => (
            <View key={`${player.name}-${index}`} style={[styles.avatar, index > 0 ? { marginLeft: -8 } : null]}>
              <Avatar index={player.avatar} size={26} />
            </View>
          ))}
          {props.players.length > 8 ? (
            <T variant="caption" style={{ color: '#FFF3E4', marginLeft: 6, opacity: 0.8 }}>
              +{props.players.length - 8}
            </T>
          ) : null}
        </View>

        {props.clues && props.clues.length > 0 ? (
          <View style={styles.clues}>
            {props.clues.slice(0, 6).map((clue, index) => (
              <View key={`${clue.name}-${index}`} style={styles.clueChip}>
                <T variant="caption" style={{ color: '#FFF3E4', opacity: 0.7 }} numberOfLines={1}>
                  {clue.name}
                </T>
                <T variant="small" style={{ color: '#FFF3E4', fontFamily: 'Nunito_800ExtraBold' }} numberOfLines={1}>
                  {clue.text?.trim() || '—'}
                </T>
              </View>
            ))}
          </View>
        ) : null}

        {group ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? props.answer : t('share.revealAnswer')}
            onPress={() => {
              select();
              setRevealed((current) => !current);
            }}
            style={styles.answerBox}
          >
            <T variant="label" style={{ color: '#FFF3E4', opacity: 0.65 }}>
              {props.answerLabel}
            </T>
            <T variant="headline" style={{ color: revealed ? '#FFD79A' : 'rgba(255,243,228,0.35)' }}>
              {revealed ? props.answer : '▇▇▇▇ ▇▇▇▇'}
            </T>
            {!revealed ? (
              <View style={styles.revealHint}>
                <Icon name="eye" size={13} color="#FFD79A" />
                <T variant="caption" style={{ color: '#FFD79A' }}>
                  {t('share.hidden')}
                </T>
              </View>
            ) : null}
          </Pressable>
        ) : (
          <View style={styles.answerBox}>
            <T variant="label" style={{ color: '#FFF3E4', opacity: 0.65 }}>
              {props.answerLabel}
            </T>
            <T variant="headline" style={{ color: '#FFD79A' }} center>
              {props.answer}
            </T>
          </View>
        )}

        <View style={styles.cardFoot}>
          <T variant="caption" style={{ color: '#FFF3E4', opacity: 0.85, flex: 1 }}>
            {t('share.cardLink', { site })}
          </T>
          <View style={[styles.brandPill, { backgroundColor: palette.sun }]}>
            <T variant="label" style={{ color: '#2C1A05' }}>
              oddly
            </T>
          </View>
        </View>
        <View style={styles.safeBand} pointerEvents="none" />
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.xl, overflow: 'hidden' },
  card: {
    padding: space.lg,
    paddingBottom: space.lg,
    gap: space.md,
    aspectRatio: 0.8,
    justifyContent: 'space-between',
  },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between' },
  headline: { fontSize: 30, lineHeight: 32, letterSpacing: -0.6 },
  avatars: { flexDirection: 'row', alignItems: 'center' },
  avatar: { borderRadius: 999, borderWidth: 2, borderColor: 'rgba(255,243,228,0.5)', overflow: 'hidden' },
  clues: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  clueChip: {
    backgroundColor: 'rgba(255,243,228,0.12)',
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 5,
    minWidth: '30%',
    maxWidth: '48%',
  },
  answerBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,243,228,0.35)',
    borderRadius: radius.md,
    padding: space.md,
    gap: 2,
    alignItems: 'center',
  },
  revealHint: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  brandPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  safeBand: { position: 'absolute', left: 0, right: 0, bottom: '12%', height: 1, backgroundColor: 'transparent' },
});
