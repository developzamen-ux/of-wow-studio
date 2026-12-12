import { memo, useEffect, useRef, useState } from 'react';
import { Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { blockLinkUrl } from '../../../lib/blockLink';
import { useMotionAllowed } from '../../../hooks/useMotionAllowed';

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

/**
 * Home hero, server-rendered: a scroll-snap track (no slider library), dots, and a
 * timer that pauses on hover, focus, a hidden tab or reduced motion. A slide with
 * no title is a full-bleed banner image; with a title, the image is the artwork.
 */
export const HeroBanner = memo(function HeroBanner({ data }: HeroBannerProps) {
  const { t } = useTranslation();
  const slides = (data.slides ?? []).filter((s) => s.image || s.title);
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const motion = useMotionAllowed();
  const autoPlay = data.auto_play !== false && slides.length > 1 && motion;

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
          const banner = !s.title;
          const body = banner ? (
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
          const cls = `owh__slide${banner ? ' owh__slide--banner' : ''}`;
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
