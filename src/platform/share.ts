import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';

export async function copyText(text: string): Promise<boolean> {
  try {
    await Clipboard.setStringAsync(text);
    return true;
  } catch {
    return false;
  }
}

export async function shareText(message: string, url: string): Promise<'shared' | 'copied' | 'failed'> {
  if (Platform.OS === 'web') {
    return (await copyText(`${message} ${url}`)) ? 'copied' : 'failed';
  }
  try {
    await Share.share({ message: `${message} ${url}`, url });
    return 'shared';
  } catch {
    return (await copyText(`${message} ${url}`)) ? 'copied' : 'failed';
  }
}
