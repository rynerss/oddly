import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';

import { buildInvitePayload, inviteShareLink, inviteUrl } from '@/game/link';
import { useGame } from '@/state/GameProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { copyText, shareText } from '@/platform/share';
import { Avatar } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { Screen, TopBar } from '@/ui/Screen';
import { T } from '@/ui/Type';

export default function InviteScreen() {
  const params = useLocalSearchParams<Record<string, string>>();
  const { t, session, round, onlineAvailable, startOnlineRoom } = useGame();
  const { palette } = useTheme();
  const [copied, setCopied] = useState(false);
  // Host screen: QR is shown immediately for display so others can scan to join.
  const [showQr, setShowQr] = useState(true);
  const payload = useMemo(() => {
    if (!session) return null;
    const seed = session.seed ?? session.createdAt;
    return buildInvitePayload(session, seed);
  }, [session]);

  // Deep link oddly://invite?... is a JOINER link, not the host screen.
  if (params.m) {
    return <Redirect href={{ pathname: '/join', params }} />;
  }
  // Online room deep link: oddly://room?code=XXXXXX — join via the Join screen.
  if (params.code) {
    return <Redirect href={{ pathname: '/join', params }} />;
  }

  const url = payload ? inviteUrl(payload) : '';
  const shareLink = payload ? inviteShareLink(payload) : '';
  const hostName = session?.players[0]?.name ?? '';
  const joiners = session ? session.players.slice(1) : [];

  if (!session || !payload) {
    return (
      <Screen>
        <TopBar title={t('invite.title')} onBack={() => router.back()} backLabel={t('common.a11yBack')} />
        <View style={{ flex: 1, justifyContent: 'center', gap: space.md }}>
          <T variant="display" center>
            {t('invite.noGame')}
          </T>
          <T variant="body" tone="soft" center>
            {t('invite.noGameBody')}
          </T>
          <Button label={t('invite.start')} size="lg" full onPress={() => router.replace('/')} />
        </View>
      </Screen>
    );
  }

  const onCopy = async () => {
    const ok = await copyText(shareLink);
    if (ok) setCopied(true);
  };

  return (
    <Screen
      footer={
        <View style={{ gap: space.sm }}>
          {onlineAvailable ? (
            <Button
              label={t('online.create')}
              size="lg"
              full
              variant="accent"
              onPress={() => {
                startOnlineRoom();
                router.replace('/room');
              }}
              icon={<Icon name="qr" size={18} color={palette.accentInk} />}
            />
          ) : null}
          <Button
            label={t('invite.start')}
            size="lg"
            full
            onPress={() => router.replace('/play')}
            icon={<Icon name="users" size={18} color={palette.primaryInk} />}
          />
          <T variant="caption" tone="faint" center>
            {t('invite.howBody')}
          </T>
        </View>
      }
    >
      <TopBar title={t('invite.title')} onBack={() => router.back()} backLabel={t('common.a11yBack')} />

      <View style={{ gap: space.xs }}>
        <T variant="display">{t('invite.title')}</T>
        <T variant="small" tone="soft">
          {t('invite.body', { name: hostName })}
        </T>
        <T variant="caption" tone="faint">
          {t('invite.youAreHost')}
        </T>
      </View>

      {showQr ? (
        <Card>
          <View style={{ gap: space.sm, alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Icon name="qr" size={20} color={palette.primary} />
              <T variant="label" tone="soft">
                {t('invite.scanToJoin')}
              </T>
            </View>
            <View style={[styles.qrWrap, { backgroundColor: '#FFFFFF', borderColor: palette.line }]}>
              <QRCode value={url} size={232} backgroundColor="#FFFFFF" color="#150E20" ecl="M" />
            </View>
            <T variant="small" tone="soft" center>
              {t('invite.scanHint')}
            </T>
            <Button
              label={t('invite.hideQr')}
              variant="ghost"
              onPress={() => setShowQr(false)}
              icon={<Icon name="qr" size={18} color={palette.ink} />}
            />
          </View>
        </Card>
      ) : (
        <Card style={{ alignItems: 'center', gap: space.sm }}>
          <Icon name="qr" size={36} color={palette.primary} />
          <T variant="small" tone="soft" center>
            {t('invite.qrHiddenHint')}
          </T>
          <Button
            label={t('invite.showQr')}
            size="lg"
            full
            onPress={() => setShowQr(true)}
            icon={<Icon name="qr" size={18} color={palette.primaryInk} />}
          />
        </Card>
      )}

      {joiners.length > 0 ? (
        <Card style={{ gap: space.sm }}>
          <T variant="label" tone="soft">
            {t('invite.players')}
          </T>
          <View style={{ gap: 6 }}>
            <View style={styles.playerRow}>
              <Avatar index={session.players[0]?.avatar ?? 0} size={34} />
              <T variant="bodyBold" style={{ flex: 1 }} numberOfLines={1}>
                {hostName}
              </T>
              <Chip label={t('invite.seatOnThisPhone')} tone="locked" icon="phone" />
            </View>
            {joiners.map((player, joinerIndex) => {
              const index = joinerIndex + 1;
              const canScan = Boolean(player.ownPhone);
              return (
                <View key={player.id} style={styles.playerRow}>
                  <Avatar index={player.avatar} size={34} />
                  <T variant="bodyBold" style={{ flex: 1 }} numberOfLines={1}>
                    {player.name}
                  </T>
                  <Chip
                    label={canScan ? t('invite.seatOwn') : t('invite.seatPass')}
                    tone={canScan ? 'sun' : 'locked'}
                    icon="phone"
                  />
                  {canScan ? (
                    <T variant="caption" tone="faint">
                      {index === 1 ? t('invite.scanToJoin') : ''}
                    </T>
                  ) : null}
                </View>
              );
            })}
          </View>
        </Card>
      ) : null}

      <View style={{ gap: space.sm }}>
        <Button
          label={copied ? t('invite.copied') : t('invite.copyLink')}
          variant="secondary"
          full
          onPress={onCopy}
          icon={<Icon name="copy" size={18} color={palette.ink} />}
        />
        <Button
          label={t('invite.shareLink')}
          variant="secondary"
          full
          onPress={() => shareText(t('share.challenge'), shareLink)}
          icon={<Icon name="share" size={18} color={palette.ink} />}
        />
      </View>

      {round && !round.finished ? (
        <T variant="caption" tone="faint" center>
          {t('invite.waitingForJoiners', { name: session.players[1]?.name ?? hostName })}
        </T>
      ) : null}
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
  playerRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 4 },
});
