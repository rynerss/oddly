import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';

import { roomUrl } from '@/game/protocol';
import { useGame } from '@/state/GameProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Avatar } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { Screen, TopBar } from '@/ui/Screen';
import { T } from '@/ui/Type';

/**
 * Online room lobby.
 *  - Host lands here after "Create a room" with a session in hand: we ask
 *    the server for a room once, show its QR + 6-letter code, live player
 *    presence/ready state, and start when everyone claimed a seat is ready.
 *  - Joiner lands here after scanning/entering a code: they see the room,
 *    tap Ready, and are taken into the synced game when the host starts.
 *  - Once status flips to `playing` both sides move to /play.
 */
export default function RoomScreen() {
  const {
    t,
    session,
    onlineAvailable,
    onlineStatus,
    room,
    roomRole,
    mySeatIndex,
    roomError,
    startOnlineRoom,
    setRoomReady,
    startOnlineGame,
    leaveOnlineRoom,
  } = useGame();
  const { palette } = useTheme();
  const attemptedCreate = useRef(false);
  const [leaving, setLeaving] = useState(false);

  const isHost = roomRole === 'host';
  const players = room?.players ?? [];
  const myPlayer = mySeatIndex !== null && mySeatIndex !== undefined ? players[mySeatIndex] : undefined;
  const myReady = Boolean(myPlayer?.ready);
  const canStart =
    Boolean(room) &&
    room!.status === 'lobby' &&
    players.every((player) => player.host || !player.accountId || player.ready);

  // Host with a locally-dealt round but no room yet -> create one (once).
  useEffect(() => {
    if (!onlineAvailable || attemptedCreate.current) return;
    if (room || !session) return;
    attemptedCreate.current = true;
    startOnlineRoom();
  }, [onlineAvailable, room, session, startOnlineRoom]);

  // Game started (host pressed Start, server flipped status) -> play.
  useEffect(() => {
    if (room?.status === 'playing') router.replace('/play');
  }, [room?.status]);

  const onLeave = () => {
    if (leaving) return;
    setLeaving(true);
    leaveOnlineRoom();
    router.replace('/');
  };

  if (!onlineAvailable) {
    return (
      <Screen>
        <TopBar title={t('online.lobbyTitle')} onBack={() => router.back()} backLabel={t('common.a11yBack')} />
        <View style={{ flex: 1, justifyContent: 'center', gap: space.md }}>
          <T variant="display" center>
            {t('online.notAvailable')}
          </T>
          <T variant="body" tone="soft" center>
            {t('online.notAvailableBody')}
          </T>
          <Button label={t('common.back')} size="lg" full onPress={() => router.replace('/')} />
        </View>
      </Screen>
    );
  }

  if (!room) {
    // Creating (host) or joining (player): the welcome snapshot is in flight.
    return (
      <Screen>
        <TopBar title={t('online.lobbyTitle')} onBack={onLeave} backLabel={t('common.a11yBack')} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.md }}>
          <ActivityIndicator size="large" color={palette.primary} />
          <T variant="title" center>
            {t('online.joining')}
          </T>
          {onlineStatus === 'closed' ? (
            <T variant="small" tone="bad" center>
              {t('online.reconnecting')}
            </T>
          ) : null}
          {roomError ? (
            <T variant="small" tone="bad" center>
              {roomError}
            </T>
          ) : null}
          <Button label={t('online.leave')} variant="ghost" onPress={onLeave} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <View style={{ gap: space.sm }}>
          {room.status === 'ended' ? (
            <>
              <T variant="small" tone="soft" center>
                {t('online.ended')}
              </T>
              <Button label={t('common.done')} size="lg" full onPress={onLeave} />
            </>
          ) : isHost ? (
            <>
              <Button
                label={t('online.hostStart')}
                size="lg"
                full
                disabled={!canStart}
                onPress={() => {
                  startOnlineGame();
                  router.replace('/play');
                }}
                icon={<Icon name="users" size={18} color={palette.primaryInk} />}
              />
              {!canStart ? (
                <T variant="caption" tone="faint" center>
                  {t('online.hostWaiting')}
                </T>
              ) : null}
              <Button label={t('online.leave')} variant="ghost" full onPress={onLeave} />
            </>
          ) : (
            <>
              <Button
                label={myReady ? t('online.ready') : t('online.ready')}
                size="lg"
                full
                variant={myReady ? 'secondary' : 'primary'}
                onPress={() => setRoomReady(!myReady)}
                icon={<Icon name="check" size={18} color={myReady ? palette.ink : palette.primaryInk} />}
              />
              <T variant="caption" tone="faint" center>
                {myReady ? t('online.waiting') : t('online.notReady')}
              </T>
              <Button label={t('online.leave')} variant="ghost" full onPress={onLeave} />
            </>
          )}
        </View>
      }
    >
      <TopBar title={t('online.lobbyTitle')} onBack={onLeave} backLabel={t('common.a11yBack')} />

      <View style={{ gap: space.xs }}>
        <T variant="display">{t('online.lobbyTitle')}</T>
        <T variant="small" tone="soft">
          {isHost ? t('online.youAreHost') : t('mode.odd-one-out.title')}
        </T>
        {onlineStatus === 'closed' ? (
          <T variant="caption" tone="bad">
            {t('online.reconnecting')}
          </T>
        ) : null}
        {roomError ? (
          <T variant="caption" tone="bad">
            {roomError}
          </T>
        ) : null}
      </View>

      <Card>
        <View style={{ gap: space.sm, alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Icon name="qr" size={20} color={palette.primary} />
            <T variant="label" tone="soft">
              {t('invite.scanToJoin')}
            </T>
          </View>
          <View style={[styles.qrWrap, { backgroundColor: '#FFFFFF', borderColor: palette.line }]}>
            <QRCode value={roomUrl(room.code)} size={208} backgroundColor="#FFFFFF" color="#150E20" ecl="M" />
          </View>
          <T variant="hero" center style={styles.code}>
            {room.code}
          </T>
          <T variant="small" tone="soft" center>
            {t('online.scanHint')}
          </T>
        </View>
      </Card>

      <Card style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <T variant="label" tone="soft" style={{ flex: 1 }}>
            {t('invite.players')}
          </T>
          <Chip label={room.code} tone="locked" icon="users" />
        </View>
        <View style={{ gap: 6 }}>
          {players.map((player, index) => {
            const isMe = mySeatIndex === index;
            const claimed = Boolean(player.accountId);
            return (
              <View key={`${player.playerId}-${index}`} style={styles.playerRow}>
                <Avatar index={player.avatar} size={38} />
                <View style={{ flex: 1, gap: 2 }}>
                  <T variant="bodyBold" numberOfLines={1}>
                    {player.name}
                    {isMe ? ' · ' : ''}
                  </T>
                  <T variant="caption" tone="faint">
                    {player.host
                      ? t('join.host')
                      : claimed
                        ? player.ready
                          ? t('online.ready')
                          : t('online.notReady')
                        : t('online.passPhone')}
                  </T>
                </View>
                {player.host ? <Chip label={t('join.host')} tone="sun" icon="phone" /> : null}
                {!player.host && claimed ? (
                  <Chip
                    label={player.ready ? t('online.ready') : t('online.offline')}
                    tone={player.ready ? 'good' : 'locked'}
                    icon={player.ready ? 'check' : 'clock'}
                  />
                ) : null}
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: player.online ? palette.good : palette.inkFaint },
                  ]}
                  accessibilityLabel={player.online ? t('online.online') : t('online.offline')}
                />
              </View>
            );
          })}
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  qrWrap: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  code: { letterSpacing: 6 },
  playerRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 4 },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
