import { Platform } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

/** A view ref, as the SDK's captureRef accepts one. */
export type ViewShotRef = RefObject<ComponentRef<typeof View> | null>;

export type ImageShareResult = 'shared' | 'saved' | 'failed';

/**
 * Turn an on-screen card into a PNG and hand it to the system share sheet.
 * Web captures come back as a data URI (the native tmpfile mode is not
 * implemented there), so the browser downloads the image instead.
 */
export async function shareViewImage(
  ref: ViewShotRef,
  dialogTitle: string,
): Promise<ImageShareResult> {
  if (!ref.current) return 'failed';
  const web = Platform.OS === 'web';
  try {
    const uri = await captureRef(ref, {
      format: 'png',
      quality: 1,
      result: web ? 'data-uri' : 'tmpfile',
    });
    if (!uri) return 'failed';
    if (!web && (await Sharing.isAvailableAsync())) {
      await Sharing.shareAsync(uri.startsWith('file://') ? uri : `file://${uri}`, {
        mimeType: 'image/png',
        dialogTitle,
      });
      return 'shared';
    }
    if (web && typeof document !== 'undefined') {
      // An anchor with `download` saves the PNG and keeps the app on screen.
      const link = document.createElement('a');
      link.href = uri;
      link.download = 'oddly-round.png';
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
      return 'saved';
    }
    return 'failed';
  } catch (error) {
    console.warn('Oddly could not make the share image', error);
    return 'failed';
  }
}
