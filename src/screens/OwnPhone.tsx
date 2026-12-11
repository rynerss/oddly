import React from 'react';
import { View } from 'react-native';

import type { Player } from '@/game/types';
import { useGame } from '@/state/GameProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { Avatar } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { T } from '@/ui/Type';

/** Index of the player this device is playing as, or -1 for host/watch mode. */
export function mySeatIndexOf(session: { mySeatIndex?: number | null }): number {
  return typeof session.mySeatIndex === 'number' && session.mySeatIndex >= 0 ? session.mySeatIndex : -1;
}

export function isOwnPhoneSeat(session: { mySeatIndex?: number | null; ownPlayerIds?: string[]; players: Player[] }, index: number): boolean {
  const player = session.players[index];
  if (!player) return false;
  if (session.ownPlayerIds?.includes(player.id)) return true;
  return Boolean(player.ownPhone);
}

export function hasOwnPhoneMode(session: { ownPlayerIds?: string[]; players: Player[] }): boolean {
  if (session.ownPlayerIds && session.ownPlayerIds.length > 0) return true;
  return session.players.some((player) => Boolean(player.ownPhone));
}

/**
 * Secret stage on a JOINER phone whose turn is not yet showing (or on a host
 * phone watching an own-phone seat). Never renders another player's secret:
 * it only offers the local skip that jumps this device to its own seat (or to
 * the clues stage when there is no seat). No sync — the host drives the real
 * game out loud.
 */
export function OwnPhoneWaiting(props: {
  player: Player;
  myIndex: number;
  total: number;
  onSkipToMine?: () => void;
  onSkipToClues?: () => void;
  doneStageLabel: string;
}) {
  const { t } = useGame();
  const { palette } = useTheme();
  return (
    <View style={{ flex: 1, gap: space.lg, alignItems: 'center', justifyContent: 'center', paddingVertical: space.xl }}>
      <View style={{ alignItems: 'center', gap: space.sm }}>
        <Avatar index={props.player.avatar} size={72} ring />
        <T variant="title" center>
          {t('own.waitingSecret')}
        </T>
        <T variant="small" tone="soft" center>
          {t('own.waitingSecretBody', { name: props.player.name })}
        </T>
      </View>
      <Chip label={t('invite.seatOwn')} tone="sun" icon="phone" />
      <Card style={{ gap: space.sm, alignSelf: 'stretch' }}>
        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
          <Icon name="lock" size={18} color={palette.primary} />
          <T variant="small" tone="soft" style={{ flex: 1 }}>
            {t('own.notYours')}
          </T>
        </View>
      </Card>
      <View style={{ gap: space.sm, alignSelf: 'stretch' }}>
        {props.onSkipToMine ? (
          <Button label={t('own.skipToMine')} size="lg" full onPress={props.onSkipToMine} />
        ) : null}
        {props.onSkipToClues ? (
          <Button label={props.doneStageLabel} variant="secondary" full onPress={props.onSkipToClues} />
        ) : null}
      </View>
    </View>
  );
}

/** Non-secret waiting screen (discuss / vote / guess) for joiner phones. */
export function OwnPhoneWaitingStage(props: {
  title: string;
  body: string;
  icon?: 'users' | 'eye' | 'check';
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { t } = useGame();
  return (
    <View style={{ flex: 1, gap: space.lg, alignItems: 'center', justifyContent: 'center', paddingVertical: space.xl }}>
      <Chip label={t('invite.seatOwn')} tone="sun" icon="phone" />
      <T variant="display" center>
        {props.title}
      </T>
      <T variant="body" tone="soft" center>
        {props.body}
      </T>
      <T variant="caption" tone="faint" center>
        {t('own.gotItJoin')}
      </T>
      {props.actionLabel && props.onAction ? (
        <View style={{ alignSelf: 'stretch' }}>
          <Button label={props.actionLabel} variant="secondary" full onPress={props.onAction} />
        </View>
      ) : null}
    </View>
  );
}
