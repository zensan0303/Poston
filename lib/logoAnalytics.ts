import type { Analytics } from 'firebase/analytics';
import getApp from '@/lib/firebase';

let analyticsPromise: Promise<Analytics | null> | null = null;

// 対応していないブラウザーや測定ID未設定時は、リンク遷移だけを行う。
export function prepareLogoAnalytics(): Promise<Analytics | null> {
  if (typeof window === 'undefined' || !process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID) {
    return Promise.resolve(null);
  }

  if (!analyticsPromise) {
    analyticsPromise = import('firebase/analytics')
      .then(async ({ getAnalytics, isSupported }) => {
        if (!(await isSupported())) return null;
        return getAnalytics(getApp());
      })
      .catch((error) => {
        console.error('ロゴクリック集計の初期化に失敗しました:', error);
        analyticsPromise = null;
        return null;
      });
  }
  return analyticsPromise;
}

export async function trackLogoClick(logoId: string): Promise<void> {
  try {
    const analytics = await prepareLogoAnalytics();
    if (!analytics) return;
    const { logEvent } = await import('firebase/analytics');
    logEvent(analytics, 'logo_click', { logo_id: logoId });
  } catch (error) {
    console.error('ロゴクリックの記録に失敗しました:', error);
  }
}