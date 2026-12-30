'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import type { PointerEvent } from 'react';
import { prepareLogoAnalytics, trackLogoClick } from '@/lib/logoAnalytics';

type CompanyLogo = {
  id: string;
  name: string;
  image?: string;
  url: string;
};

// ロゴを変更する場合は public/logos に画像を置き、こちらの一覧を更新してください。
const companyLogos: CompanyLogo[] = [
  { id: 'kampo', name: 'かんぽ生命', image: '/logos/かんぽ生命ロゴ.jpg', url: 'https://www.jp-life.japanpost.jp/' },
  { id: 'japan_post', name: '郵便局', image: '/logos/郵便局ロゴ.jpg', url: 'https://www.post.japanpost.jp/' },
  { id: 'yucho', name: 'ゆうちょ銀行', image: '/logos/ゆうちょ銀行ロゴ.jpg', url: 'https://www.jp-bank.japanpost.jp/' },
  { id: 'shinko', name: 'タタミショップ新幸', image: '/logos/畳ロゴ.jpg', url: 'https://herinashitatami.com' },
];
export default function LogoMarquee() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const mousePointerRef = useRef<number | null>(null);
  const lastXRef = useRef(0);
  const startXRef = useRef(0);
  const movedRef = useRef(false);
  const pauseUntilRef = useRef(0);

  useEffect(() => {
    void prepareLogoAnalytics();
    const viewport = viewportRef.current;
    const group = groupRef.current;
    if (!viewport || !group) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const canHover = window.matchMedia('(hover: hover)');
    let frame = 0;
    let previousTime = 0;
    let pendingDistance = 0;
    viewport.scrollLeft = group.offsetWidth;

    const animate = (time: number) => {
      if (previousTime && !reducedMotion.matches && !draggingRef.current && time > pauseUntilRef.current && !(canHover.matches && viewport.matches(':hover')) && !viewport.matches(':focus-visible') && !viewport.querySelector(':focus-visible')) {
        // iOS SafariはscrollLeftの小数を切り捨てるため、1px以上たまってから進める
        pendingDistance += Math.min(time - previousTime, 50) * 0.035;
        const step = Math.floor(pendingDistance);
        if (step > 0) {
          viewport.scrollLeft += step;
          pendingDistance -= step;
        }
      }
      previousTime = time;
      frame = requestAnimationFrame(animate);
    };

    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  const keepLooping = () => {
    const viewport = viewportRef.current;
    const width = groupRef.current?.offsetWidth ?? 0;
    if (!viewport || !width) return;

    // iPhoneの慣性スクロールでは一度に複数グループ分だけ飛ぶことがある。
    // 位置を必ず 1グループ〜2グループの範囲に正規化し、空表示を防ぐ。
    const normalized = width + ((viewport.scrollLeft - width) % width + width) % width;
    if (Math.abs(viewport.scrollLeft - normalized) > 0.5) {
      viewport.scrollLeft = normalized;
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    draggingRef.current = true;
    mousePointerRef.current = event.pointerId;
    lastXRef.current = event.clientX;
    startXRef.current = event.clientX;
    movedRef.current = false;
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || !draggingRef.current || mousePointerRef.current !== event.pointerId) return;
    const distance = Math.abs(event.clientX - startXRef.current);
    if (!movedRef.current && distance > 5) {
      movedRef.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (!movedRef.current) return;

    event.preventDefault();
    event.currentTarget.scrollLeft += lastXRef.current - event.clientX;
    lastXRef.current = event.clientX;
    keepLooping();
  };

  const handleInteractionEnd = () => {
    draggingRef.current = false;
    pauseUntilRef.current = performance.now() + 1500;
  };

  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (mousePointerRef.current !== event.pointerId) return;
    mousePointerRef.current = null;
    handleInteractionEnd();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  if (companyLogos.length === 0) return null;

  return (
    <section aria-label="企業ロゴ">
      <div className="flex items-center">
        <div
          ref={viewportRef}
          className="logo-marquee-viewport min-w-0 flex-1"
          tabIndex={0}
          role="region"
          aria-label="企業ロゴ一覧。横にスクロールできます"
          onScroll={keepLooping}
          onDragStart={(event) => event.preventDefault()}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onLostPointerCapture={handlePointerEnd}
          onTouchStart={() => { draggingRef.current = true; movedRef.current = false; }}
          onTouchEnd={(event) => { if (event.touches.length === 0) handleInteractionEnd(); }}
          onTouchCancel={(event) => { if (event.touches.length === 0) handleInteractionEnd(); }}
          onClickCapture={(event) => {
            if (movedRef.current && event.detail !== 0) {
              event.preventDefault();
              event.stopPropagation();
              movedRef.current = false;
            }
          }}
        >
          <div className="logo-marquee-track">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((copy) => (
              <div key={copy} ref={copy === 0 ? groupRef : undefined} className="logo-marquee-group" aria-hidden={copy !== 1 ? true : undefined}>
                {companyLogos.map((logo, index) => (
                  <a key={`${logo.name}-${index}`} href={logo.url} target="_blank" rel="noopener noreferrer" tabIndex={copy === 1 ? 0 : -1} aria-label={`${logo.name}のホームページ（別タブで開きます）`} onClick={() => { void trackLogoClick(logo.id); }} onAuxClick={(event) => { if (event.button === 1) void trackLogoClick(logo.id); }} className="flex h-14 w-36 shrink-0 items-center justify-center rounded px-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600 sm:w-44">
                    {logo.image ? (
                      <Image src={logo.image} alt={logo.name} width={160} height={48} loading="eager" draggable={false} className="max-h-12 w-auto max-w-full object-contain" />
                    ) : (
                      <span className="text-center text-sm font-bold text-slate-500">{logo.name}</span>
                    )}
                  </a>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}