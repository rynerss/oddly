import React, { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Redirect, router } from 'expo-router';

import { getPack } from '@/content';
import type { ChallengePayload } from '@/game/link';
import { displayCode, shareLink } from '@/game/link';
import { randomSeed } from '@/game/random';
import { normalizeWord } from '@/game/scoring';
import type { Round, Session, TeamId } from '@/game/types';
import { useGame } from '@/state/GameProvider';
import type { TKey } from '@/i18n';
import { copyText, shareText } from '@/platform/share';
import { shareViewImage } from '@/platform/shareImage';
import {
  canPromptInstall,
  dismissInstall,
  installDismissed,
  isIosSafari,
  isStandalone,
  promptInstall,
} from '@/platform/install';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Avatar } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { Card, Chip } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { IconButton } from '@/ui/IconButton';
import { Screen, TopBar } from '@/ui/Screen';
import { Sheet } from '@/ui/Sheet';
import { ShareCard } from '@/ui/ShareCard';
import { T } from '@/ui/Type';
import { ScoreRows } from '@/screens/shared';

export default function ResultScreen() {
  const { session, round, t, nextRound, endSession, prefs, stats } = useGame();
  const { palette } = useTheme();
  const [rematchOpen, setRematchOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareError, setShareError] = useState(false);
  const [imageNote, setImageNote] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const seed = useMemo(() => randomSeed(), [round?.id]);

  if (!session || !round) return <Redirect href="/" />;

  // Every mode can be challenged: the link carries the mode, pack and seed.
  const challenge: ChallengePayload = {
    version: 1,
    mode: round.mode,
    packId: round.packId,
    seed,
    players: session.players.length,
  };
  const link = shareLink(challenge);
  const group = round.mode === 'odd-one-out' || round.mode === 'same-question';
  const headline = nightHeadline(round, t);
  const packTitle = getPack(round.packId)?.title ?? '';

  const groupAnswer =
    round.mode === 'odd-one-out' ? round.word : round.mode === 'same-question' ? round.oddPrompt : '';
  const groupAnswerLabel =
    round.mode === 'odd-one-out' ? t('result.theWord') : t('result.oddQuestion');
  const coupleAnswerLabel = (() => {
    if (round.mode === 'who-said-sorry-first') return t('mode.who-said-sorry-first.tagline');
    if (round.mode === 'hot-seat') return t('result.hotSeatAnswer');
    if (round.mode === 'know-me') {
      const actor = session.players.find((player) => player.id === round.actorId);
      return t('result.knowMeAnswer', { name: actor?.name ?? '' });
    }
    if (round.mode === 'odd-one-out-two') return t('oo2.stranger');
    if (round.mode === 'deeper') return t('setup.heat');
    return t('result.total');
  })();
  const coupleAnswer = (() => {
    if (round.mode === 'who-said-sorry-first') return round.prompt;
    if (round.mode === 'hot-seat') {
      return round.answerIndex !== null ? round.options[round.answerIndex] : '—';
    }
    if (round.mode === 'know-me') {
      return round.answerIndex !== null ? round.options[round.answerIndex] : '—';
    }
    if (round.mode === 'odd-one-out-two') return round.words[round.oddIndex];
    if (round.mode === 'deeper') {
      return t(
        round.heat === 'sweet' ? 'setup.heatSweet' : round.heat === 'spicy' ? 'setup.heatSpicy' : 'setup.heatDeep',
      );
    }
    return `${session.players.reduce((sum, player) => sum + player.score, 0)}`;
  })();

  const groupClues =
    round.mode === 'odd-one-out'                ? session.players.map((player) => ({
                    name: player.name,
                    text: round.clues[player.id],
                    avatar: player.avatar,
                  }))
                : undefined;

  const onCopy = async () => {
    // Copy the web link: it opens on any phone, not only a phone with the app.
    const ok = await copyText(link);
    setCopied(ok);
    setShareError(!ok);
    if (ok) setTimeout(() => setCopied(false), 2200);
  };

  const runShare = async (message: string) => {
    const result = await shareText(message, link);
    setShareError(result === 'failed');
    setShareNote(result === 'copied' ? t('share.copied') : null);
  };

  const onShareRound = () => runShare(t('share.roundMessage', { headline }));

  const onChallenge = () =>
    runShare(
      t('share.challengeMessage', {
        mode: t(`mode.${round.mode}.title` as TKey),
        pack: packTitle,
      }),
    );

  const onShareImage = async () => {
    const result = await shareViewImage(cardRef, t('share.roundCard'));
    setImageNote(result === 'failed' ? t('share.imageFailed') : result === 'saved' ? t('share.imageSaved') : null);
  };

  return (
    <View style={{ flex: 1 }}>
    <Screen
      footer={
        <View style={{ gap: space.sm }}>
          <Button label={t('result.rematch')} size="lg" full onPress={() => setRematchOpen(true)} />
          <Button
            label={t('result.change')}
            variant="ghost"
            full
            onPress={() => {
              endSession();
              router.replace('/');
            }}
          />
        </View>
      }
    >
      <TopBar
        title={t('common.round', { count: round.roundNumber })}
        right={
          <IconButton
            name="close"
            accessibilityLabel={t('common.a11yClose')}
            onPress={() => {
              endSession();
              router.replace('/');
            }}
          />
        }
      />

      <ResultBody round={round} session={session} />

      {session.lane === 'couples' ? <ReactionCard text={reactionFor(round, t)} label={t('reaction.label')} /> : null}

      <View style={{ gap: space.md }}>
        <View style={styles.sectionHead}>
          <T variant="label" tone="soft">
            {t('result.share')}
          </T>
          <Chip label={t('share.code', { code: displayCode(seed) })} tone="locked" />
        </View>
        <View ref={cardRef} collapsable={false}>
          <ShareCard
            variant={group ? 'group' : 'couple'}
            kicker={t(`mode.${round.mode}.title` as TKey)}
            headline={headline}
            clues={groupClues?.filter((clue) => clue.text?.trim())}
            answerLabel={group ? groupAnswerLabel : coupleAnswerLabel}
            answer={group ? groupAnswer : coupleAnswer}
            code={displayCode(seed)}
            players={session.players}
          />
        </View>
        <Button
          label={t('share.shareRound')}
          size="lg"
          full
          onPress={onShareRound}
          icon={<Icon name="share" size={16} color={palette.primaryInk} />}
        />
        <View style={styles.shareRow}>
          <Button
            label={copied ? t('share.copied') : t('share.copy')}
            variant="secondary"
            onPress={onCopy}
            style={{ flex: 1 }}
            size="sm"
            icon={<Icon name="copy" size={16} color={palette.ink} />}
          />
          <Button
            label={t('share.share')}
            variant="secondary"
            onPress={() => runShare(t('share.challenge'))}
            style={{ flex: 1 }}
            size="sm"
            icon={<Icon name="share" size={16} color={palette.ink} />}
          />
        </View>
        <View style={styles.shareRow}>
          <Button
            label={t('share.challengeFriend')}
            variant="secondary"
            onPress={onChallenge}
            style={{ flex: 1 }}
            size="sm"
          />
          <Button
            label={t('share.image')}
            variant="secondary"
            onPress={onShareImage}
            style={{ flex: 1 }}
            size="sm"
          />
        </View>
        <T variant="caption" tone="faint" center>
          {imageNote ?? shareNote ?? (shareError ? t('challenge.bad') : t('share.hint'))}
        </T>
      </View>

      <SessionRecap />

      <SupportNudge />

      <InstallNudge />

    </Screen>
    <Sheet visible={rematchOpen} onClose={() => setRematchOpen(false)} closeLabel={t('common.close')}>
            <View style={styles.sheetHead}>
              <T variant="title" style={{ flex: 1 }}>
                {t('result.rematch')}
              </T>
              <Avatar index={session.players[0]?.avatar ?? 0} size={40} />
            </View>
            <T variant="small" tone="soft">
              {t('result.rematchBody')}
            </T>
            <View style={styles.rematchPlayers}>
              {session.players.slice(0, 8).map((player) => (
                <Chip key={player.id} label={player.name} tone="locked" />
              ))}
              {session.players.length > 8 ? <Chip label={`+${session.players.length - 8}`} tone="locked" /> : null}
            </View>
            <View style={{ gap: space.sm, marginTop: space.sm }}>
              <Button
                label={t('result.dealAgain')}
                size="lg"
                full
                onPress={() => {
                  setRematchOpen(false);
                  if (nextRound()) router.replace('/play');
                }}
              />
              <Button
                label={t('result.change')}
                variant="ghost"
                full
                onPress={() => {
                  setRematchOpen(false);
                  endSession();
                  router.replace('/');
                }}
              />
            </View>
    </Sheet>
    </View>
  );
}

type Translate = (key: TKey, vars?: Record<string, string | number>) => string;

/** Short headlines that name the joke, so a shared card gets a laugh first. */
function nightHeadline(round: Round, t: Translate): string {
  switch (round.mode) {
    case 'odd-one-out':
      return round.crewWon ? t('funny.oddWin') : t('funny.oddLose');
    case 'same-question':
      return round.caught ? t('funny.sameWin') : t('funny.sameLose');
    case 'hot-seat':
      return t('funny.hot', { count: round.matchedIds.length });
    case 'team-clash':
      return t('funny.team', { count: round.caughtIds.length });
    case 'know-me':
      return round.matched ? t('funny.knowMatch') : t('funny.knowMiss');
    case 'who-said-sorry-first':
      return round.matched ? t('funny.sorryMatch') : t('funny.sorryMiss');
    case 'odd-one-out-two':
      return round.matched ? t('funny.oo2Win') : t('funny.oo2Miss');
    case 'deeper':
      return t('funny.deeper');
    case 'dare-dice':
      return t('funny.dare', { count: round.completed.length });
    default:
      return 'Oddly';
  }
}

/** One animated reaction line for the couple, chosen by the round result. */
function reactionFor(round: Round, t: Translate): string {
  switch (round.mode) {
    case 'know-me':
    case 'who-said-sorry-first':
      return round.matched ? t('reaction.mindReaders') : t('reaction.chaos');
    case 'odd-one-out-two':
      return round.matched ? t('reaction.together') : t('reaction.stranger');
    case 'hot-seat':
      return round.matchedIds.length ? t('reaction.mindReaders') : t('reaction.sofa');
    case 'deeper':
      return t('reaction.deep');
    case 'dare-dice':
      return t('reaction.dice');
    default:
      return t('reaction.chaos');
  }
}

function ReactionCard({ text, label }: { text: string; label: string }) {
  const { palette } = useTheme();
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 5, tension: 80 }).start();
  }, [anim]);
  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });
  const rotate = anim.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '0deg'] });
  return (
    <Animated.View
      accessible
      accessibilityLabel={`${label}. ${text}`}
      style={{ opacity: anim, transform: [{ scale }, { rotate }] }}
    >
      <Card style={{ gap: space.xs, backgroundColor: palette.accent + '14', borderColor: palette.accent + '44' }}>
        <T variant="label" tone="accent">
          {label}
        </T>
        <T variant="headline">{text}</T>
      </Card>
    </Animated.View>
  );
}

function SessionRecap() {
  const { t, session } = useGame();
  if (!session) return null;
  const rounds = Math.max(1, session.roundNumber);
  return (
    <Card style={{ gap: space.xs }} tint="sunken">
      <T variant="label" tone="soft">
        {t('result.recapTitle')}
      </T>
      <T variant="bodyBold">{t('result.recap', { rounds, args: Math.max(0, rounds - 1) })}</T>
    </Card>
  );
}

/** Web-only: ask to install after the first finished round, never on load. */
function InstallNudge() {
  const { t, stats } = useGame();
  const [hidden, setHidden] = useState(() => installDismissed());
  if (Platform.OS !== 'web' || stats.roundsPlayed < 1 || hidden || isStandalone()) return null;
  const canPrompt = canPromptInstall();
  const ios = isIosSafari();
  if (!canPrompt && !ios) return null;
  return (
    <Card style={{ gap: space.sm }}>
      <T variant="headline">{t('install.title')}</T>
      <T variant="small" tone="soft">
        {canPrompt ? t('install.body') : t('install.ios')}
      </T>
      <View style={styles.shareRow}>
        {canPrompt ? (
          <Button
            label={t('install.cta')}
            size="sm"
            style={{ flex: 1 }}
            onPress={async () => {
              const result = await promptInstall();
              if (result === 'prompted') setHidden(true);
            }}
          />
        ) : null}
        <Button
          label={t('install.later')}
          variant="secondary"
          size="sm"
          style={{ flex: 1 }}
          onPress={() => {
            dismissInstall();
            setHidden(true);
          }}
        />
      </View>
    </Card>
  );
}

function ResultBody({ round, session }: { round: Round; session: Session }) {
  const { t } = useGame();
  const { palette } = useTheme();

  if (round.mode === 'odd-one-out') {
    const names = round.impostorIds
      .map((id) => session.players.find((player) => player.id === id)?.name)
      .filter(Boolean)
      .join(' & ');
    const guessCorrect = round.guess ? normalizeWord(round.guess) === normalizeWord(round.word) : false;
    return (
      <View style={{ gap: space.md }}>
        <View style={styles.hero}>
          <T variant="label" tone={round.crewWon ? 'good' : 'primary'}>
            {round.crewWon ? t('result.crewWins') : t('result.impostorWins')}
          </T>
          <T variant="display">
            {t(round.impostorIds.length > 1 ? 'result.impostorsMany' : 'result.impostorsOne', { names })}
          </T>
          <T variant="small" tone="soft">
            {round.crewWon ? t('result.allCaught') : t('result.someFree', { count: round.impostorIds.length - round.caughtIds.length })}
          </T>
        </View>

        <Card style={{ gap: space.sm }}>
          <T variant="label" tone="soft">
            {t('result.theWord')}
          </T>
          <T variant="display" tone="primary">
            {round.word}
          </T>
          <Chip label={round.category} tone="locked" />
          {round.guess ? (
            <View style={[styles.guessRow, { borderTopColor: palette.line }]}>
              <T variant="small" tone="soft" style={{ flex: 1 }} numberOfLines={1}>
                {t('result.theirGuess')}: {round.guess}
              </T>
              <Chip label={guessCorrect ? t('result.correct') : t('result.wrong')} tone={guessCorrect ? 'good' : 'locked'} />
            </View>
          ) : null}
        </Card>

        <Card style={{ gap: space.xs }}>
          <T variant="label" tone="soft">
            {t('result.points')}
          </T>
          <ScoreRows players={session.players} points={round.points} />
        </Card>

        <Card style={{ gap: space.xs }} tint="sunken">
          <T variant="label" tone="soft">
            {t('result.total')}
          </T>
          <ScoreRows players={session.players} />
        </Card>
      </View>
    );
  }

  if (round.mode === 'same-question') {
    const oddPlayer = session.players.find((player) => player.id === round.oddPlayerId);
    return (
      <View style={{ gap: space.md }}>
        <View style={styles.hero}>
          <T variant="label" tone={round.caught ? 'good' : 'primary'}>
            {round.caught ? t('result.crewWins') : t('result.impostorWins')}
          </T>
          <T variant="display">
            {t('result.impostorsOne', { names: oddPlayer?.name ?? '' })}
          </T>
          <T variant="small" tone="soft">
            {t('mode.same-question.step3')}
          </T>
        </View>
        <Card style={{ gap: space.sm }}>
          <Chip label={round.category} tone="locked" />
          <View style={{ gap: 4 }}>
            <T variant="label" tone="faint">
              {t('secret.yourQuestion')}
            </T>
            <T variant="body">{round.samePrompt}</T>
          </View>
          <View style={[styles.guessRow, { borderTopColor: palette.line }]}>
            <T variant="body" style={{ flex: 1 }}>
              {round.oddPrompt}
            </T>
            <Chip label={oddPlayer?.name ?? ''} tone="primary" />
          </View>
        </Card>
        <Card style={{ gap: space.xs }}>
          <T variant="label" tone="soft">
            {t('result.points')}
          </T>
          <ScoreRows players={session.players} points={round.points} />
        </Card>
        <Card style={{ gap: space.xs }} tint="sunken">
          <T variant="label" tone="soft">
            {t('result.total')}
          </T>
          <ScoreRows players={session.players} />
        </Card>
      </View>
    );
  }

    if (round.mode === 'hot-seat') {
    const sitter = session.players.find((player) => player.id === round.sitterId);
    const answer = round.answerIndex !== null ? round.options[round.answerIndex] : '—';
    return (
      <View style={{ gap: space.md }}>
        <View style={styles.hero}>
          <T variant="label" tone={round.matchedIds.length ? 'good' : 'primary'}>
            {t('mode.hot-seat.tagline')}
          </T>
          <T variant="display">{t('result.hotSeatScore', { count: round.matchedIds.length })}</T>
          <T variant="small" tone="soft">
            {round.matchedIds.length
              ? t('result.hotSeatLanded', { name: sitter?.name ?? '' })
              : t('result.hotSeatNone', { name: sitter?.name ?? '' })}
          </T>
        </View>

        <Card style={{ gap: space.sm }}>
          <T variant="label" tone="soft">
            {t('result.hotSeatQuestion')}
          </T>
          <T variant="title">{round.question}</T>
          <View style={[styles.guessRow, { borderTopColor: palette.line }]}>
            <T variant="body" style={{ flex: 1 }}>
              {answer}
            </T>
            <Chip label={sitter?.name ?? ''} tone="primary" />
          </View>
        </Card>

        <Card style={{ gap: space.sm }}>
          <T variant="label" tone="soft">
            {t('result.hotSeatGuesses')}
          </T>
          {session.players
            .filter((player) => player.id !== round.sitterId)
            .map((player) => {
              const index = round.guesses[player.id];
              const correct = index !== undefined && index === round.answerIndex;
              return (
                <View key={player.id} style={styles.pickLine}>
                  <Avatar index={player.avatar} size={30} />
                  <T variant="small" style={{ flex: 1 }} numberOfLines={1}>
                    {player.name}
                  </T>
                  <T variant="small" tone="soft">
                    {index !== undefined ? round.options[index] : '—'}
                  </T>
                  <Chip
                    label={correct ? t('result.correct') : t('result.wrong')}
                    tone={correct ? 'good' : 'locked'}
                  />
                </View>
              );
            })}
        </Card>

        <Card style={{ gap: space.xs }}>
          <T variant="label" tone="soft">
            {t('result.points')}
          </T>
          <ScoreRows players={session.players} points={round.points} />
        </Card>

        <Card style={{ gap: space.xs }} tint="sunken">
          <T variant="label" tone="soft">
            {t('result.total')}
          </T>
          <ScoreRows players={session.players} />
        </Card>
      </View>
    );
  }

  if (round.mode === 'team-clash') {
    const teamName = (team: TeamId) => t(team === 'a' ? 'teamclash.teamA' : 'teamclash.teamB');
    return (
      <View style={{ gap: space.md }}>
        <View style={styles.hero}>
          <T variant="label" tone={round.caughtIds.length ? 'good' : 'primary'}>
            {t('mode.team-clash.tagline')}
          </T>
          <T variant="display">{t('teamclash.scoreSummary', { count: round.caughtIds.length })}</T>
        </View>

        <Card style={{ gap: space.sm }}>
          <T variant="label" tone="soft">
            {t('result.theWord')}
          </T>
          <T variant="display" tone="primary">
            {round.word}
          </T>
          <Chip label={round.category} tone="locked" />
        </Card>

        {(['a', 'b'] as TeamId[]).map((team) => {
          const other: TeamId = team === 'a' ? 'b' : 'a';
          const impostorId = round.impostorIds.find((id) => round.teams[other].includes(id));
          const impostor = session.players.find((player) => player.id === impostorId);
          const accusedId = round.accusations[team];
          const accused = session.players.find((player) => player.id === accusedId);
          const caught = Boolean(accusedId && round.caughtIds.includes(accusedId));
          return (
            <Card key={team} style={{ gap: space.sm }}>
              <View style={styles.pickLine}>
                <T variant="label" tone="soft" style={{ flex: 1 }}>
                  {teamName(team)}
                </T>
                <Chip
                  label={caught ? t('teamclash.caught') : t('teamclash.missed')}
                  tone={caught ? 'good' : 'locked'}
                />
              </View>
              <AnswerRow
                label={t('teamclash.impostorLabel', { team: teamName(other) })}
                value={impostor?.name ?? '—'}
                avatar={impostor?.avatar ?? 0}
              />
              <AnswerRow
                label={t('teamclash.accusedLabel', { team: teamName(team) })}
                value={accused?.name ?? '—'}
                avatar={accused?.avatar ?? 1}
              />
            </Card>
          );
        })}

        <Card style={{ gap: space.xs }}>
          <T variant="label" tone="soft">
            {t('result.points')}
          </T>
          <ScoreRows players={session.players} points={round.points} />
        </Card>

        <Card style={{ gap: space.xs }} tint="sunken">
          <T variant="label" tone="soft">
            {t('result.total')}
          </T>
          <ScoreRows players={session.players} />
        </Card>
      </View>
    );
  }

  if (round.mode === 'who-said-sorry-first') {
    const [a, b] = session.players;
    return (
      <View style={{ gap: space.md }}>
        <View style={styles.hero}>
          <T variant="label" tone={round.matched ? 'good' : 'primary'}>
            {round.matched ? t('result.match') : t('result.noMatch')}
          </T>
          <T variant="title">{round.prompt}</T>
        </View>
        <Card style={{ gap: space.sm }}>
          {a && b ? (
            <>
              <PickLine a={a} b={b} picks={round.picks} />
              <PickLine a={b} b={a} picks={round.picks} />
            </>
          ) : null}
        </Card>
        <Card style={{ gap: space.xs }}>
          <T variant="label" tone="soft">
            {t('result.points')}
          </T>
          <ScoreRows players={session.players} points={round.points} />
        </Card>
      </View>
    );
  }

  if (round.mode === 'know-me') {
    const actor = session.players.find((player) => player.id === round.actorId);
    const partner = session.players.find((player) => player.id !== round.actorId);
    return (
      <View style={{ gap: space.md }}>
        <View style={styles.hero}>
          <T variant="label" tone={round.matched ? 'good' : 'primary'}>
            {round.matched ? t('result.match') : t('result.noMatch')}
          </T>
          <T variant="title">{round.question}</T>
        </View>
        <Card style={{ gap: space.md }}>
          <AnswerRow
            label={t('result.knowMeAnswer', { name: actor?.name ?? '' })}
            value={round.answerIndex !== null ? round.options[round.answerIndex] : '—'}
            avatar={actor?.avatar ?? 0}
          />
          <AnswerRow
            label={t('result.knowMeGuess', { name: partner?.name ?? '' })}
            value={round.guessIndex !== null ? round.options[round.guessIndex] : '—'}
            avatar={partner?.avatar ?? 1}
          />
        </Card>
        <Card style={{ gap: space.xs }}>
          <T variant="label" tone="soft">
            {t('result.points')}
          </T>
          <ScoreRows players={session.players} points={round.points} />
        </Card>
      </View>
    );
  }

  if (round.mode === 'odd-one-out-two') {
    return (
      <View style={{ gap: space.md }}>
        <View style={styles.hero}>
          <T variant="label" tone={round.matched ? 'good' : 'primary'}>
            {round.matched ? t('oo2.found') : t('oo2.missed')}
          </T>
          <T variant="display">{t('oo2.strangerWas', { word: round.words[round.oddIndex] })}</T>
          <T variant="small" tone="soft">
            {round.matched ? t('oo2.togetherBody') : t('oo2.missBody')}
          </T>
        </View>

        <Card style={{ gap: space.sm }}>
          <T variant="label" tone="soft">
            {t('oo2.fourWords')}
          </T>
          {round.words.map((word, index) => {
            const stranger = index === round.oddIndex;
            const picked = index === round.pickedIndex;
            return (
              <View key={`${word}-${index}`} style={styles.pickLine}>
                <T variant="bodyBold" style={{ flex: 1 }}>
                  {word}
                </T>
                {stranger ? <Chip label={t('oo2.stranger')} tone="accent" /> : null}
                {picked ? <Chip label={t('oo2.youPicked')} tone="locked" /> : null}
              </View>
            );
          })}
        </Card>

        <Card style={{ gap: space.xs }}>
          <T variant="label" tone="soft">
            {t('result.points')}
          </T>
          <ScoreRows players={session.players} points={round.points} />
        </Card>

        <Card style={{ gap: space.xs }} tint="sunken">
          <T variant="label" tone="soft">
            {t('result.total')}
          </T>
          <ScoreRows players={session.players} />
        </Card>
      </View>
    );
  }

  if (round.mode === 'deeper') {
    return (
      <View style={{ gap: space.md }}>
        <View style={styles.hero}>
          <T variant="label" tone="primary">
            {t('result.cards', { count: round.cardIndex + 1 })}
          </T>
          <T variant="display">{t('result.deeperTitle')}</T>
          <T variant="small" tone="soft">
            {t('result.deeperBody')}
          </T>
        </View>
        <View style={styles.heatRow}>
          <Chip
            label={t(
              round.heat === 'sweet' ? 'setup.heatSweet' : round.heat === 'spicy' ? 'setup.heatSpicy' : 'setup.heatDeep',
            )}
            tone={round.heat === 'deep' ? 'accent' : 'sun'}
          />
          <Chip label={t('mode.deeper.tagline')} tone="locked" />
        </View>
      </View>
    );
  }

  return (
    <View style={{ gap: space.md }}>
      <View style={styles.hero}>
        <T variant="label" tone="primary">
          {t('mode.dare-dice.tagline')}
        </T>
        <T variant="display">{t('result.dareDone', { count: round.completed.length })}</T>
        <T variant="small" tone="soft">
          {t('result.skipsLeft', { count: round.skipTokens })}
        </T>
      </View>
      <Card style={{ gap: space.xs }}>
        <T variant="label" tone="soft">
          {t('result.total')}
        </T>
        <ScoreRows players={session.players} points={round.points} />
      </Card>
    </View>
  );
}

function PickLine({
  a,
  b,
  picks,
}: {
  a: { id: string; name: string; avatar: number };
  b: { id: string; name: string; avatar: number };
  picks: Record<string, string>;
}) {
  const { t } = useGame();
  const pickedId = picks[a.id];
  const pickedName = pickedId === b.id ? b.name : a.name;
  return (
    <View style={styles.pickLine}>
      <Avatar index={a.avatar} size={34} />
      <T variant="small" style={{ flex: 1 }} numberOfLines={1}>
        {t('result.pickA', { a: a.name, b: pickedName })}
      </T>
    </View>
  );
}

function AnswerRow({ label, value, avatar }: { label: string; value: string; avatar: number }) {
  return (
    <View style={styles.pickLine}>
      <Avatar index={avatar} size={34} />
      <View style={{ flex: 1, gap: 2 }}>
        <T variant="caption" tone="faint">
          {label}
        </T>
        <T variant="bodyBold">{value}</T>
      </View>
    </View>
  );
}

function SupportNudge() {
  const { t } = useGame();
  const { palette } = useTheme();
  return (
    <Card style={{ gap: space.sm, backgroundColor: palette.primary + '12', borderColor: palette.primary + '33' }}>
      <View style={styles.adHead}>
        <Chip label={t('support.kicker')} tone="sun" icon="sparkle" />
      </View>
      <T variant="headline">{t('support.title')}</T>
      <T variant="small" tone="soft">
        {t('support.body')}
      </T>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('support.cta')}
        onPress={() => router.push('/support')}
        style={styles.adCta}
      >
        <T variant="bodyBold" tone="primary">
          {t('support.cta')}
        </T>
        <Icon name="chevron" size={16} color={palette.primary} />
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hero: { gap: space.xs },
  guessRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderTopWidth: 1, paddingTop: space.sm, marginTop: space.xs },
  pickLine: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 4 },
  heatRow: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  shareRow: { flexDirection: 'row', gap: space.sm },
  adHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  adCta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  rematchPlayers: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: space.sm },
});
