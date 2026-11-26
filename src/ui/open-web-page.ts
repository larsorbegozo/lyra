import * as WebBrowser from 'expo-web-browser';

/** Opens a page in the phone's in-app browser. A failure is logged, never thrown at the screen. */
export function openWebPage(url: string): void {
  WebBrowser.openBrowserAsync(url).catch((error: unknown) => console.warn(`Could not open ${url}.`, error));
}
