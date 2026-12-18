import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { packsForMode } from '@/content';
import type { Heat, ModeId } from '@/content/types';
import { MODE_MAP, laneMeta } from '@/game/modes';
import { defaultSettings, makePlayer } from '@/game/session';
import type { GameSettings, Lane, Player } from '@/game/types';
import { useGame } from '@/state/GameProvider';
import type { TKey } from '@/i18n';
import { Avatar, AVATAR_SPECS } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { Segmented, Stepper, SwitchRow } from '@/ui/Controls';
import { Icon } from '@/ui/Icon';
import { IconButton } from '@/ui/IconButton';
import { Screen, TopBar } from '@/ui/Screen';
import { T } from '@/ui/Type';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

const TIMERS = [
  { value: 0, label: 'Off' },
  { value: 60, label: '1:00' },
  { value: 90, label: '1:30' },
  { value: 120, label: '2:00' },
];

export default function SetupScreen() {
  const params = useLocalSearchParams<{ lane?: string; mode?: string; pack?: string }>();
  const lane: Lane = params.lane === 'couples' || params.lane === 'gatherings' ? params.lane : 'friends';
  const mode = (params.mode && MODE_MAP[params.mode as ModeId] ? params.mode : 'odd-one-out') as ModeId;
  const meta = laneMeta(lane);
  const modeMeta = MODE_MAP[mode];
  const { t, seatLimit, startGame, roundError } = useGame();
  const { palette } = useTheme();

  const seatMax = Math.min(modeMeta.maxPlayers, seatLimit(lane));
  const seatMin = Math.min(modeMeta.minPlayers, seatMax);

  const [players, setPlayers] = useState<Player[]>(() => {
    const count = Math.max(seatMin, Math.min(meta.defaultPlayers, seatMax));
    return Array.from({ length: count }, (_, index) => makePlayer(index));
  });
  const [settings, setSettings] = useState<GameSettings>(() => {
    const requested =
      params.pack && packsForMode(mode, lane).some((pack) => pack.id === params.pack) ? params.pack : undefined;
    return defaultSettings(lane, mode, requested, 'sweet');
  });
  const [editingAvatar, setEditingAvatar] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(
    lane !== 'couples' || mode === 'deeper' || mode === 'dare-dice',
  );
  const [error, setError] = useState<string | null>(null);

  const packs = useMemo(() => packsForMode(mode, lane), [mode, lane]);

  const patchSettings = (patch: Partial<GameSettings>) => setSettings((current) => ({ ...current, ...patch }));

  const updateName = (id: string, name: string) => {
    setPlayers((current) => current.map((player) => (player.id === id ? { ...player, name } : player)));
    setError(null);
  };

  const setAvatar = (id: string, avatar: number) => {
    setPlayers((current) => current.map((player) => (player.id === id ? { ...player, avatar } : player)));
  };

  const addGuest = () => {
    if (players.length >= seatMax) return;
    setPlayers((current) => [...current, makePlayer(current.length)]);
  };

  const removePlayer = (id: string) => {
    if (players.length <= seatMin) return;
    setPlayers((current) =>
      current
        .filter((player) => player.id !== id)
        .map((player, index) => ({ ...player, id: `p${index + 1}` })),
    );
  };

  const begin = () => {
    const names = players.map((player) => player.name.trim());
    if (names.some((name) => name.length === 0)) {
      setError(t('setup.duplicateName'));
      return;
    }
    if (new Set(names.map((name) => name.toLowerCase())).size !== names.length) {
      setError(t('setup.duplicateName'));
      return;
    }
    const cleanPlayers = players.map((player) => ({ ...player, name: player.name.trim(), score: 0 }));
    const ok = startGame({ lane, mode, players: cleanPlayers, settings });
    if (!ok) return;
    router.replace('/play');
  };

  return (
    <Screen
      footer={
        <View style={{ gap: space.sm }}>
          {error ? (
            <T variant="caption" tone="bad" center>
              {error}
            </T>
          ) : null}
          <Button
            label={t('setup.start')}
            size="lg"
            full
            onPress={begin}
            accessibilityHint={t('modes.start')}
            disabled={players.length < seatMin}
          />
          <T variant="caption" tone="faint" center>
            {t('lanes.howBody')}
          </T>
        </View>
      }
    >
      <TopBar title={t(`mode.${mode}.title` as TKey)} onBack={() => router.back()} backLabel={t('common.a11yBack')} />

      <View style={{ gap: space.xs }}>
        <T variant="display">{t('setup.title')}</T>
        <T variant="small" tone="soft">
          {t('setup.subtitle')}
        </T>
      </View>

      <Card padded={false}>
        {players.map((player, index) => (
          <View key={player.id}>
            <View style={[styles.playerRow, index > 0 ? { borderTopWidth: 1, borderTopColor: palette.line } : null]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('setup.avatarFor', { name: player.name })}
                onPress={() => setEditingAvatar(editingAvatar === player.id ? null : player.id)}
                style={styles.avatarButton}
              >
                <Avatar index={player.avatar} size={44} ring />
              </Pressable>
              <TextInput
                value={player.name}
                onChangeText={(value) => updateName(player.id, value)}
                placeholder={t('setup.namePlaceholder', { count: index + 1 })}
                placeholderTextColor={palette.inkFaint}
                accessibilityLabel={t('setup.editName', { count: index + 1 })}
                maxLength={16}
                returnKeyType="done"
                style={[styles.nameInput, { color: palette.ink, borderBottomColor: palette.line }]}
              />
              {players.length > seatMin ? (
                <IconButton
                  name="close"
                  accessibilityLabel={t('setup.removePlayer', { name: player.name })}
                  onPress={() => removePlayer(player.id)}
                />
              ) : null}
            </View>
            {editingAvatar === player.id ? (
              <View style={[styles.avatarPicker, { backgroundColor: palette.surfaceAlt }]}>
                {AVATAR_SPECS.map((_, avatarIndex) => (
                  <Pressable
                    key={avatarIndex}
                    accessibilityRole="button"
                    accessibilityLabel={`${t('setup.avatarFor', { name: player.name })} ${avatarIndex + 1}`}
                    accessibilityState={{ selected: player.avatar === avatarIndex }}
                    onPress={() => setAvatar(player.id, avatarIndex)}
                    style={[
                      styles.avatarChoice,
                      player.avatar === avatarIndex ? { borderColor: palette.primary, borderWidth: 2 } : null,
                    ]}
                  >
                    <Avatar index={avatarIndex} size={38} />
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        ))}
        {lane !== 'couples' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('setup.addGuest')}
          onPress={addGuest}
          style={[styles.addRow, { borderTopColor: palette.line }]}
        >
          <View style={[styles.addIcon, { backgroundColor: palette.surfaceAlt, borderColor: palette.line }]}>
            <Icon name="plus" size={18} color={palette.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <T variant="bodyBold" tone="primary">
              {t('setup.addGuest')}
            </T>
            {players.length >= seatMax ? (
              <T variant="caption" tone="faint">
                {t('setup.playersFull')}
              </T>
            ) : (
              <T variant="caption" tone="faint">
                {t('modes.players', { min: seatMin, max: seatMax })}
              </T>
            )}
          </View>
          <Chip label={`${players.length}/${seatMax}`} tone="locked" />
        </Pressable>
        ) : null}
      </Card>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: showSettings }}
        onPress={() => setShowSettings((current) => !current)}
        style={styles.settingsToggle}
      >
        <T variant="bodyBold" style={{ flex: 1 }}>
          {t('setup.settings')}
        </T>
        <Icon name={showSettings ? 'minus' : 'sliders'} size={20} color={palette.inkSoft} />
      </Pressable>

      {showSettings ? (
        <Card style={{ gap: space.lg }}>
          {mode === 'odd-one-out' ? (
            <>
              <Stepper
                label={t('setup.impostors')}
                value={settings.impostors}
                min={1}
                max={Math.min(3, Math.max(1, players.length - 2))}
                onChange={(value) => patchSettings({ impostors: value })}
              />
              <SwitchRow
                label={t('setup.blind')}
                body={t('setup.blindBody')}
                value={settings.blindImpostor}
                onValueChange={(value) => patchSettings({ blindImpostor: value })}
              />
            </>
          ) : null}

          <SwitchRow
            label={t('setup.quickGame')}
            body={t('setup.quickGameBody')}
            value={settings.quickGame}
            onValueChange={(value) =>
              setSettings((current) => ({
                ...current,
                quickGame: value,
                quickDeal: value ? true : current.quickDeal,
                timerSeconds: value ? 60 : current.timerSeconds,
              }))
            }
          />

          {lane !== 'couples' ? (
            <Segmented
              label={t('setup.timer')}
              options={TIMERS.map((timer) => ({
                value: timer.value,
                label: timer.value === 0 ? t('setup.timerOff') : timer.label,
              }))}
              value={settings.timerSeconds}
              onChange={(value) => patchSettings({ timerSeconds: value })}
            />
          ) : null}

          {lane === 'couples' ? (
            <Segmented
              label={t('setup.heat')}
              options={[
                { value: 'sweet' as Heat, label: t('setup.heatSweet') },
                { value: 'spicy' as Heat, label: t('setup.heatSpicy') },
                { value: 'deep' as Heat, label: t('setup.heatDeep') },
              ]}
              value={settings.heat}
              onChange={(value) => patchSettings({ heat: value })}
            />
          ) : null}

          {lane === 'gatherings' ? (
            <SwitchRow
              label={t('setup.quickDeal')}
              body={t('setup.quickDealBody')}
              value={settings.quickDeal}
              onValueChange={(value) => patchSettings({ quickDeal: value })}
            />
          ) : null}



          <SwitchRow
            label={t('setup.family')}
            body={lane === 'gatherings' ? t('setup.familyLocked') : undefined}
            value={settings.familyFriendly}
            onValueChange={(value) => patchSettings({ familyFriendly: value })}
            disabled={lane === 'gatherings'}
          />
        </Card>
      ) : null}

      <View style={{ gap: space.sm }}>
        <T variant="label" tone="soft">
          {t('setup.pack')}
        </T>
        <View style={{ gap: space.sm }}>
          {packs.map((pack) => {
            const active = settings.packId === pack.id;
            return (
              <Pressable
                key={pack.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${pack.title}. ${t('store.items', { count: pack.items.length })}`}
                onPress={() => patchSettings({ packId: pack.id })}
                style={[
                  styles.packRow,
                  {
                    borderColor: active ? palette.primary : palette.line,
                    backgroundColor: active ? palette.surfaceAlt : 'transparent',
                  },
                ]}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <T variant="bodyBold">{pack.title}</T>
                  <T variant="caption" tone="faint">
                    {t('store.items', { count: pack.items.length })} · {pack.language.toUpperCase()}
                  </T>
                </View>
                {active ? <Icon name="check" size={20} color={palette.primary} /> : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      {roundError ? (
        <T variant="caption" tone="bad">
          {t('errors.roundBody')}
        </T>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  playerRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, paddingVertical: space.sm },
  avatarButton: { borderRadius: 999 },
  nameInput: {
    flex: 1,
    fontSize: 17,
    fontFamily: 'Nunito_600SemiBold',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  avatarPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    padding: space.md,
  },
  avatarChoice: { borderRadius: 999, borderColor: 'transparent', borderWidth: 2, padding: 1 },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderTopWidth: 1,
  },
  addIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  settingsToggle: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm },
  packRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderWidth: 1, borderRadius: radius.md, padding: space.md },
});
