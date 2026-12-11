import * as Haptics from 'expo-haptics';

let enabled = true;

export function setHapticsEnabled(value: boolean) {
  enabled = value;
}

function run(work: () => Promise<void>) {
  if (!enabled) return;
  work().catch(() => {
    // Haptics are a nicety; unsupported devices must not break a round.
  });
}

export function tap() {
  run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
}

export function select() {
  run(() => Haptics.selectionAsync());
}

export function tick() {
  run(() => Haptics.selectionAsync());
}

export function reveal() {
  run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
}

export function success() {
  run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

export function warn() {
  run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
}

export function timeUp() {
  run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
}
