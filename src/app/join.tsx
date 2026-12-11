import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';

import { parseInviteInput, type InvitePayload } from '@/game/link';
import { parseRoomInput } from '@/game/protocol';
import { useGame } from '@/state/GameProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { Avatar } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { useSound } from '@/platform/SoundProvider';
import { Screen, TopBar } from '@/ui/Screen';
import { T } from '@/ui/Type';

type Step = 'offer' | 'scan' | 'paste' | 'seat';

export default function JoinScreen() {
  const params = useLocalSearchParams<Record<string, string>>();
  const { t, joinInvite, onlineAvailable, joinOnlineRoom, roomError } = useGame();
  const { palette } = useTheme();
  const sound = useSound();
  // Deep link: oddly://invite?... or https://oddly.game/invite?... lands here
  // with the invite params in the route params. Deriving directly avoids
  // setState-in-effect; the joiner can still scan/paste manually if empty.
  const initialPayload = useMemo(() => {
    const keys = Object.keys(params).filter((key) => key !== 'join');
    if (!keys.length) return null;
    const query = keys
      .map((key) => `${key}=${encodeURIComponent(String(params[key] ?? ''))}`)
      .join('&');
    return query ? parseInviteInput(`oddly://invite?${query}`) : null;
    // Runs once for the landing params.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const initialRoomCode = useMemo(() => {
    if (!params.code) return null;
    return parseRoomInput(`oddly://room?code=${String(params.code)}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [roomCode, setRoomCode] = useState(initialRoomCode ?? '');
  const [roomName, setRoomName] = useState('');
  const [joiningRoom, setJoiningRoom] = useState(false);
  const handledScan = useRef(false);
  useEffect(() => {
    if (!initialRoomCode || !onlineAvailable) return;
    handledScan.current = true;
    void joinOnlineRoom(initialRoomCode).then((ok) => {
      if (ok) router.replace('/room');
    });
    // Deep-link room join runs once on landing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRoomCode, onlineAvailable]);
  const [step, setStep] = useState<Step>(initialPayload ? 'seat' : 'offer');
  const [payload, setPayload] = useState<InvitePayload | null>(initialPayload);
  const [pasteText, setPasteText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [permission, requestPermission] = useCameraPermissions();

  const acceptRaw = (raw: string) => {
    // Online room QR / deep link first: oddly://room?code=XXXXXX or a bare code.
    const roomCodeParsed = parseRoomInput(raw);
    if (roomCodeParsed) {
      handledScan.current = true;
      setError(null);
      setJoiningRoom(true);
      sound('tap');
      void joinOnlineRoom(roomCodeParsed, roomName.trim() || undefined).then((ok) => {
        setJoiningRoom(false);
        if (ok) router.replace('/room');
      });
      return true;
    }
    const parsed = parseInviteInput(raw);
    if (!parsed) {
      setError(t('join.badLink'));
      return false;
    }
    setError(null);
    handledScan.current = true;
    setPayload(parsed);
    setStep('seat');
    sound('tap');
    return true;
  };

  const onBarCodeScanned = ({ data }: { data: string }) => {
    if (handledScan.current) return;
    acceptRaw(data);
  };

  const openScanner = async () => {
    setError(null);
    if (Platform.OS === 'web') {
      // Web camera needs getUserMedia via expo-camera web build; the paste
      // path is the reliable fallback there.
      setStep('paste');
      return;
    }
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        setError(t('join.cameraDenied'));
        setStep('paste');
        return;
      }
    }
    handledScan.current = false;
    setStep('scan');
  };

  const enterAs = (seatIndex: number | null) => {
    if (!payload) return;
    const ok = joinInvite(payload, seatIndex);
    if (ok) router.replace('/play');
  };

  return (
    <Screen
      footer={
        <T variant="caption" tone="faint" center>
          {t('join.footerHint')}
        </T>
      }
    >
      <TopBar title={t('join.title')} onBack={() => router.back()} backLabel={t('common.a11yBack')} />

      <View style={{ gap: space.xs }}>
        <T variant="display">{t('join.title')}</T>
        <T variant="small" tone="soft">
          {t('join.body')}
        </T>
      </View>

      {error ? (
        <T variant="caption" tone="bad" center>
          {error}
        </T>
      ) : null}

      {step === 'offer' ? (
        <View style={{ gap: space.sm }}>
          {onlineAvailable ? (
            <Card style={{ gap: space.sm }}>
              <T variant="label" tone="soft">
                {t('online.title')}
              </T>
              <T variant="small" tone="soft">
                {t('online.body')}
              </T>
              <TextInput
                value={roomName}
                onChangeText={setRoomName}
                placeholder={t('online.namePlaceholder')}
                placeholderTextColor={palette.inkFaint}
                accessibilityLabel={t('online.yourName')}
                autoCapitalize="words"
                autoCorrect={false}
                maxLength={16}
                style={[styles.codeInput, { color: palette.ink, borderColor: palette.line }]}
              />
              <TextInput
                value={roomCode}
                onChangeText={(value) => {
                  setRoomCode(value.toUpperCase());
                  setError(null);
                }}
                placeholder={t('online.codePlaceholder')}
                placeholderTextColor={palette.inkFaint}
                accessibilityLabel={t('online.codeLabel')}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={8}
                style={[styles.codeInput, { color: palette.ink, borderColor: palette.line, letterSpacing: 4, textAlign: 'center' }]}
              />
              <Button
                label={joiningRoom ? t('online.joining') : t('online.joinByCode')}
                size="lg"
                full
                disabled={joiningRoom || parseRoomInput(roomCode) === null}
                onPress={() => acceptRaw(roomCode)}
                icon={<Icon name="users" size={18} color={palette.primaryInk} />}
              />
              {roomCode.trim() && parseRoomInput(roomCode) === null ? (
                <T variant="caption" tone="bad" center>
                  {t('online.badCode')}
                </T>
              ) : null}
              {roomError ? (
                <T variant="caption" tone="bad" center>
                  {roomError}
                </T>
              ) : null}
            </Card>
          ) : null}
          <Button
            label={t('join.scan')}
            size="lg"
            full
            onPress={openScanner}
            icon={<Icon name="scan" size={18} color={palette.primaryInk} />}
          />
          <Button
            label={t('join.paste')}
            variant="secondary"
            full
            onPress={() => {
              setError(null);
              setStep('paste');
            }}
            icon={<Icon name="copy" size={18} color={palette.ink} />}
          />
        </View>
      ) : null}

      {step === 'scan' ? (
        <View style={{ gap: space.md }}>
          <Card padded={false} style={{ overflow: 'hidden' }}>
            <CameraView
              style={styles.camera}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={onBarCodeScanned}
            />
          </Card>
          <T variant="small" tone="soft" center>
            {t('join.pointAtCode')}
          </T>
          <Button label={t('join.paste')} variant="ghost" full onPress={() => setStep('paste')} />
        </View>
      ) : null}

      {step === 'paste' ? (
        <View style={{ gap: space.md }}>
          <Card style={{ gap: space.sm }}>
            <T variant="label" tone="soft">
              {t('join.paste')}
            </T>
            <TextInput
              value={pasteText}
              onChangeText={(value) => {
                setPasteText(value);
                setError(null);
              }}
              placeholder={t('join.pasteHint')}
              placeholderTextColor={palette.inkFaint}
              accessibilityLabel={t('join.paste')}
              autoCapitalize="none"
              autoCorrect={false}
              multiline
              style={[styles.pasteInput, { color: palette.ink, borderColor: palette.line }]}
            />
          </Card>
          <Button
            label={t('join.use')}
            size="lg"
            full
            disabled={!pasteText.trim()}
            onPress={() => acceptRaw(pasteText)}
          />
          <Button label={t('join.scan')} variant="ghost" full onPress={openScanner} />
        </View>
      ) : null}

      {step === 'seat' && payload ? (
        <View style={{ gap: space.md }}>
          <Chip label={t('join.scanned')} tone="good" icon="check" />
          <View style={{ gap: space.xs }}>
            <T variant="title">{t('join.pickSeat')}</T>
            <T variant="small" tone="soft">
              {t('join.pickSeatBody')}
            </T>
          </View>
          <Card padded={false}>
            {payload.players.map((player, index) => {
              const watchOnly = !player.ownPhone;
              return (
                <View
                  key={`${player.name}-${index}`}
                  style={[styles.seatRow, index > 0 ? { borderTopWidth: 1, borderTopColor: palette.line } : null]}
                >
                  <Avatar index={player.avatar} size={44} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <T variant="bodyBold" numberOfLines={1}>
                      {player.name}
                    </T>
                    <T variant="caption" tone="faint">
                      {index === 0 ? t('join.host') : player.ownPhone ? t('invite.seatOwn') : t('invite.seatPass')}
                    </T>
                    {watchOnly ? (
                      <T variant="caption" tone="faint">
                        {t('join.seatTaken')}
                      </T>
                    ) : null}
                  </View>
                  <Button
                    label={watchOnly ? t('join.watchOnly') : t('join.use')}
                    size="sm"
                    variant={watchOnly ? 'ghost' : 'primary'}
                    onPress={() => enterAs(watchOnly ? null : index)}
                  />
                </View>
              );
            })}
          </Card>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  camera: { width: '100%', height: 320 },
  pasteInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    minHeight: 96,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  seatRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, paddingVertical: space.sm },
  codeInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    minHeight: 48,
    fontSize: 16,
  },
});
