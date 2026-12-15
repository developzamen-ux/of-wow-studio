import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouterState } from '@tanstack/react-router';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { buildQuickBuyGroups, gameSections, pickedCategoryIds, quickBuyGroup } from '../../lib/quickBuyGroups';
import { useStorePath } from '../../hooks/useStorePath';

export interface GameDestination {
  /** Its parts' buttons («شدات · شعبية · براين روت»): how many. */
  sections: number;
  /** Whether it has buy ways to choose («نشحنها لك / أكواد»). */
  ways: boolean;
}

/**
 * Whether the page being opened is a game's page (a category the buy ways sell), read
 * from its address (`…/c123`) and the store's categories, already in the cache from the
 * page the shopper comes from.
 */
export function useGameDestination(): GameDestination | undefined {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const id = /\/c(\d+)\/?$/.exec(pathname)?.[1] ?? '';
  const { theme } = useTwilight();
  const { locale } = useTranslation();
  const storePath = useStorePath();
  const categories = useQuery({ ...categoryApi.queries.list(), enabled: !!id });
  const settings = theme?.settings as
    | { quick_buy?: unknown; buy_ways?: unknown; quick_buy_exclude?: unknown }
    | undefined;
  return useMemo(() => {
    if (!id || !categories.data || settings?.quick_buy === false) return undefined;
    if (pickedCategoryIds(settings?.quick_buy_exclude).includes(id)) return undefined;
    const groups = buildQuickBuyGroups(categories.data, settings?.buy_ways, storePath, locale);
    const group = quickBuyGroup(groups, id);
    if (!group) return undefined;
    const sections = gameSections(categories.data, id, storePath).sections.length;
    return { sections: sections > 1 ? sections : 0, ways: group.tabs.length > 1 };
  }, [id, categories.data, settings, storePath, locale]);
}

/**
 * A game's page while it loads: its navy bar, its hero and empty pack tiles where the
 * real ones come. On a phone it takes the store header away at once, as the game page
 * does, so the page does not open under the header and then jump up when the game shows.
 */
export function GamePageSkeleton({ sections = 0, ways = false }: Partial<GameDestination>) {
  const { t } = useTranslation();
  return (
    <div className="owq container owq--pending" aria-busy="true" aria-label={t('games.qb_loading', 'جاري تحميل الفئات')}>
      <div className="owq-topbar" aria-hidden="true">
        <span className="owq-topbar__btn" />
        <span className="owq-topbar__btn owq-topbar__btn--end" />
        <span className="owq-topbar__btn" />
      </div>
      <header className="owq-hero" aria-hidden="true">
        <span className="owq-hero__img owq-hero__img--icon" />
        <div className="owq-hero__copy">
          <p className="owq-hero__title">
            <span className="owq-hero__wait" />
          </p>
          <p className="owq-hero__desc">
            <span className="owq-hero__wait" />
          </p>
          <p className="owq-hero__tag">&nbsp;</p>
        </div>
      </header>
      <div className="owq-layout" aria-hidden="true">
        {sections > 0 && (
          <div className="owq-sections">
            {Array.from({ length: sections }, (_, i) => (
              <span key={i} className="owq-sections__item owq-ghost">
                &nbsp;
              </span>
            ))}
          </div>
        )}
        {ways && (
          <div className="owq-tabs">
            {[0, 1].map((i) => (
              <span key={i} className="owq-tabs__item owq-ghost">
                <span className="owq-tabs__icon" />
                <span className="owq-tabs__text">
                  <b>&nbsp;</b>
                  <small>&nbsp;</small>
                </span>
              </span>
            ))}
          </div>
        )}
        <section className="owq-card">
          <ul className="owp owp--loading">
            {Array.from({ length: 16 }, (_, i) => (
              <li key={i}>
                <span className="owp__ghost" />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
