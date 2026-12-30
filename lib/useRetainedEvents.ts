'use client';

import { useEffect, useState } from 'react';
import { Event } from '@/types';
import { getEventExpiration } from '@/lib/eventRetention';

export function useRetainedEvents(events: Event[]) {
  const [checkedAt, setCheckedAt] = useState(() => Date.now());

  useEffect(() => {
    const expirations = events.map(event => getEventExpiration(event.start).getTime())
      .filter(expiration => expiration > checkedAt);
    if (expirations.length === 0) return;

    // setTimeoutの最大値を超える場合も、後で期限を再確認する。
    const delay = Math.min(Math.max(0, Math.min(...expirations) - Date.now()), 2_147_483_647);
    const timer = setTimeout(() => setCheckedAt(Date.now()), delay);
    return () => clearTimeout(timer);
  }, [events, checkedAt]);

  return events.filter(event => getEventExpiration(event.start).getTime() > checkedAt);
}