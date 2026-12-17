import { memo, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import type { Category } from '@salla.sa/twilight-theme-engine/types';
import { Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { blockLinkUrl } from '../../../lib/blockLink';
import { useMotionAllowed } from '../../../hooks/useMotionAllowed';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { StoreLogo } from '../../common/StoreLogo';
import { storeLook } from '../../../lib/storeLook';
import { FLAME } from '../../common/flame';

interface HeroSlide {
  image?: string;
  title?: string;
  description?: string;
  button_text?: string;
  url?: string;
  url__type?: string;
}

export interface HeroBannerProps {
  data: { slides?: HeroSlide[]; auto_play?: boolean; position?: number; [key: string]: unknown };
}

const INTERVAL = 5500;
/** Cards in the art a titled slide shows when the merchant gave it no picture. */
const STACK = 9;

/** A placeholder from Salla's default theme: no real picture. */
const isPlaceholder = (url?: string | null) => !url || /\/themes\/default\//.test(url);

/**
 * The store's own category pictures, one per picture (sections of one game often share
 * the same art): the cards a titled slide without a picture fans out as its artwork.
 */
export function storeArt(categories: readonly Category[]): string[] {
  const seen = new Set<string>();
  const walk = (list: readonly Category[]): void => {
    for (const c of list) {
      const url = (c as { image?: string | null }).image;
      if (url && !isPlaceholder(url)) seen.add(url);
      walk((c.sub_categories ?? c.items ?? []) as Category[]);
    }
  };
  walk(categories);
  return [...seen];
}

/** Which of the store's pictures slide `index` lays out as its wall: a different set per slide. */
export function stackFor(art: readonly string[], index: number): string[] {
  if (!art.length) return [];
  const count = Math.min(STACK, art.length);
  return Array.from({ length: count }, (_, k) => art[(index * count + k) % art.length]);
}

/**
 * Home hero, server-rendered: a scroll-snap track (no slider library), dots, and a
 * timer that pauses on hover, focus, a hidden tab or reduced motion. A slide with
 * no title is a full-bleed banner image; with a title, the image is the artwork.
 */
export const HeroBanner = memo(function HeroBanner({ data }: HeroBannerProps) {
  const { t } = useTranslation();
  const signature = storeLook(useTwilight().theme?.settings) === 'signature';
  // The signature look shows its design's three banners; the merchant's slides otherwise.
  const slides = signature
    ? SIGNATURE_SLIDES.map((key) => ({ title: key, url: '/quick-buy' }) as HeroSlide)
    : (data.slides ?? []).filter((s) => s.image || s.title);
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const motion = useMotionAllowed();
  const autoPlay = data.auto_play !== false && slides.length > 1 && motion;
  // Only fetched when a titled slide has no picture of its own.
  const needsArt = signature || slides.some((s) => s.title && !s.image);
  const categories = useQuery({ ...categoryApi.queries.list(), enabled: needsArt });
  const art = needsArt ? storeArt(categories.data ?? []) : [];
  const hasLogo = Boolean(useTwilight().store?.logo?.trim());

  // The visible slide follows the track's scroll, whatever moved it (swipe, dots, timer).
  useEffect(() => {
    const el = track.current;
    if (!el || slides.length < 2) return;
    const onScroll = () => {
      const i = Math.round(Math.abs(el.scrollLeft) / el.clientWidth);
      setActive(Math.min(slides.length - 1, i));
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [slides.length]);

  useEffect(() => {
    if (!autoPlay || paused) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      go((active + 1) % slides.length);
    }, INTERVAL);
    return () => window.clearInterval(id);
  });

  function go(i: number) {
    const el = track.current;
    const slide = el?.children[i] as HTMLElement | undefined;
    if (!el || !slide) return;
    el.scrollTo({ left: slide.offsetLeft - el.offsetLeft, behavior: motion ? 'smooth' : 'auto' });
  }

  if (!slides.length) return null;

  return (
    <div
      className="owh container"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="owh__track" ref={track} aria-roledescription="carousel" aria-label={t('games.hero_label', 'العروض')}>
        {slides.map((s, i) => {
          const href = blockLinkUrl(s);
          const banner = !signature && !s.title;
          const body = signature ? (
            <SignatureSlide kind={i} art={art} />
          ) : banner ? (
            <Image
              src={s.image}
              alt={s.description || ''}
              className="owh__banner-img"
              aspectRatio="12/5"
              sizes="(min-width: 1280px) 1240px, 100vw"
              srcSetWidths={[640, 960, 1280, 1920]}
              priority={i === 0}
            />
          ) : (
            <>
              <div className="owh__copy">
                <h2 className="owh__title">{s.title}</h2>
                {s.description && <p className="owh__desc">{s.description}</p>}
                {href && (
                  <span className="owh__cta">
                    {s.button_text || t('games.hero_cta', 'تسوّق الآن')}
                    <span className="ow-arrow" aria-hidden="true">
                      ←
                    </span>
                  </span>
                )}
              </div>
              {!s.image && stackFor(art, i).length > 0 && (
                <div className="owh__stack" aria-hidden="true">
                  <div className="owh__wall">
                    {stackFor(art, i).map((src, k) => (
                      <span key={src + k} className="owh__tile">
                        <Image src={src} alt="" width={96} height={96} objectFit="cover" sizes="96px" srcSetWidths={[96, 192]} />
                      </span>
                    ))}
                  </div>
                  <span className="owh__badge">
                    {hasLogo ? (
                      <StoreLogo alt="" width={160} height={160} objectFit="contain" sizes="160px" />
                    ) : (
                      <Image src={stackFor(art, i)[0]} alt="" width={160} height={160} objectFit="cover" sizes="160px" />
                    )}
                  </span>
                </div>
              )}
              {s.image && (
                <div className="owh__art" aria-hidden="true">
                  <Image
                    src={s.image}
                    alt=""
                    width={420}
                    height={300}
                    objectFit="contain"
                    sizes="(min-width: 768px) 420px, 45vw"
                    srcSetWidths={[320, 480, 840]}
                    priority={i === 0}
                  />
                </div>
              )}
              <span className="owh__glow" aria-hidden="true" />
            </>
          );
          const cls = `owh__slide${banner ? ' owh__slide--banner' : ''}${signature ? ` owh__slide--sig owh__slide--sig${i + 1}` : ''}`;
          return (
            <div
              key={i}
              className="owh__cell"
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${slides.length}`}
            >
              {href ? (
                <Link to={href} className={cls}>
                  {body}
                </Link>
              ) : (
                <div className={cls}>{body}</div>
              )}
            </div>
          );
        })}
      </div>
      {slides.length > 1 && (
        <div className="owh__dots">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`${t('games.slide', 'الشريحة')} ${i + 1}`}
              aria-current={i === active}
              onClick={() => go(i)}
            />
          ))}
        </div>
      )}
    </div>
  );
});

/** The signature design's three banners, in order. */
const SIGNATURE_SLIDES = ['charge', 'compare', 'cards'] as const;

/**
 * One of the design's banners. Its art is drawn from the store's own category pictures
 * (the design's placeholders stood for them); the compare card shows no figures, so it
 * never states a price the store does not have.
 */
function SignatureSlide({ kind, art }: { kind: number; art: readonly string[] }) {
  const { t } = useTranslation();
  const copy = [
    [t('games.sig_hero1_title', 'اشحن ألعابك بلمسة وحدة'), t('games.sig_hero1_desc', 'اختر لعبتك وباقتك، اكتب الآيدي، وادفع.'), t('games.sig_hero1_cta', 'ابدأ الشحن')],
    [t('games.sig_hero2_title', 'قارن الباقات وخذ الأوفر'), t('games.sig_hero2_desc', 'كل سعر واضح قبل الدفع.'), t('games.sig_hero2_cta', 'قارن الباقات')],
    [t('games.sig_hero3_title', 'بطاقاتك الرقمية بكودها'), t('games.sig_hero3_desc', 'الكود يوصلك في طلباتي بعد الدفع.'), t('games.sig_hero3_cta', 'تصفّح البطاقات')],
  ][kind] ?? [];
  // Each banner shows different store pictures: one card, then two, then three.
  const count = kind + 1;
  const start = [0, 1, 3][kind] ?? 0;
  const cards = art.length ? Array.from({ length: count }, (_, k) => art[(start + k) % art.length]) : [];
  return (
    <>
      <span className={`owb__art owb__art--${count}`} aria-hidden="true">
        <span className="owb__spot" />
        {[1, 2, 3, 4, 5].map((k) => (
          <i key={k} className={`owb__spark owb__spark--${k}`} />
        ))}
        {cards.map((src, k) => (
          <span key={src + k} className={`owb__card owb__card--${k + 1}`}>
            <Image src={src} alt="" width={160} height={160} objectFit="cover" sizes="160px" srcSetWidths={[160, 320]} />
          </span>
        ))}
        <span className="owb__coin">
          <svg viewBox="14 3 35 59" width="22" height="22" fill="currentColor">
            {FLAME.map((d) => <path key={d} d={d} />)}
          </svg>
        </span>
      </span>
      <div className="owb__copy">
        <h2 className="owb__title">{copy[0]}</h2>
        <p className="owb__desc">{copy[1]}</p>
        <span className="owb__cta">
          {copy[2]}
          <svg className="owb__arrow" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 8H2M6 4 2 8l4 4" />
          </svg>
        </span>
      </div>
    </>
  );
}
