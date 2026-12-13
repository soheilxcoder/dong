/**
 * Ads policy (owner's decision): exactly ONE full-screen ad per app launch, shown right after
 * login / when the home screen first appears. No banners, nothing during expense entry or settlements.
 * Tapsell decides the creative's own skip timing, but android/.../AdSkipGuard.java overlays a
 * «رد تبلیغ ✕» button after 15 s so no ad can hold the user longer than that.
 *
 * Monetisation: Tapsell Mediation (Iranian ad network) via our tiny native bridge
 * (android/app/src/main/java/ir/dong/app/TapsellPlugin.java). Native Android only — never on web.
 *
 * User-friendly defaults:
 *  - one 320×50 banner anchored at the bottom; the UI shifts up via --safe-bottom so nothing is covered
 *  - a rare interstitial after "natural break" actions (save expense / confirm settlement),
 *    max 1 per 3 minutes and never during the first minute after launch
 *  - Real Tapsell zones from the owner's dashboard are baked in (REAL_ZONES); VITE_TAPSELL_*_ZONE
 *    env vars can override them at build time.
 */
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';

interface TapsellPlugin {
  showBanner(o: { zoneId: string }): Promise<void>;
  hideBanner(): Promise<void>;
  prepareInterstitial(o: { zoneId: string }): Promise<void>;
  showInterstitial(): Promise<{ shown: boolean }>;
  addListener(event: 'bannerHeight', cb: (e: { height: number }) => void): Promise<PluginListenerHandle>;
  addListener(event: 'interstitialClosed', cb: () => void): Promise<PluginListenerHandle>;
}
const Tapsell = registerPlugin<TapsellPlugin>('Tapsell');

/** Real zones from the owner's Tapsell dashboard (بنر استاندارد + آنی ویدئو). Env vars can still override. */
const REAL_ZONES = {
  banner: '6b1e5f9edebe0923f29b8ea5',
  interstitial: '6b1e5fcd7f32831103c8a6e6',
};
const env = import.meta.env as Record<string, string | undefined>;
export const ADS = {
  enabled: Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android' && env.VITE_ADS_ENABLED !== 'false',
  usingTestZones: false,
  banner: env.VITE_TAPSELL_BANNER_ZONE || REAL_ZONES.banner,
  interstitial: env.VITE_TAPSELL_INTERSTITIAL_ZONE || REAL_ZONES.interstitial,
};

let ready = false;
let interstitialReady = false;
let shownThisLaunch = false;

export async function initAds() {
  if (!ADS.enabled || ready) return;
  ready = true;
  try {
    await Tapsell.addListener('interstitialClosed', () => { interstitialReady = false; });
    await prepareInterstitial();
  } catch (e) {
    console.warn('[ads] init failed', e);
  }
}

async function prepareInterstitial() {
  if (!ready || interstitialReady || shownThisLaunch) return;
  try { await Tapsell.prepareInterstitial({ zoneId: ADS.interstitial }); interstitialReady = true; }
  catch { /* no fill / offline — we simply skip the ad this launch */ }
}

/** The single startup ad: called when the home screen appears after login. Waits up to ~12s for the ad to load, shows once per launch. */
export async function showStartupAd() {
  if (!ADS.enabled || shownThisLaunch) return;
  shownThisLaunch = true;
  if (!ready) await initAds();
  for (let i = 0; i < 24 && !interstitialReady; i++) { // ad may still be loading
    if (i % 6 === 5) void prepareInterstitial();
    await new Promise((r) => setTimeout(r, 500));
  }
  if (!interstitialReady) return;
  try { await Tapsell.showInterstitial(); } catch { /* ignore */ }
  interstitialReady = false;
}

/** Kept for API compatibility — no longer shows anything (one ad per launch only). */
export async function maybeShowInterstitial() { /* intentionally empty */ }
export async function showBanner() { /* banners removed */ }
export async function hideBanner() { /* banners removed */ }
