import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { cleanId } from '../../lib/savedIds';
import type { SavedIds } from '../../hooks/useSavedIds';

interface SavedIdsBarProps {
  memory: SavedIds;
  /** What the ID field holds now. */
  value: string;
  /** Put a saved ID in the field. */
  onPick: (id: string) => void;
}

const Cross = () => (
  <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

/**
 * Quiet by default, under the player ID field:
 * - nothing on a first visit;
 * - once the shopper leaves the field with an ID, one line offers to keep it;
 * - on later visits, the kept IDs as small chips: one tap fills the field.
 * Nothing leaves the device (lib/savedIds.ts).
 */
export function SavedIdsBar({ memory, value, onPick }: SavedIdsBarProps) {
  const { t } = useTranslation();
  const typed = cleanId(value);
  const { ids, offer } = memory;
  const offering = !!offer && offer === typed && !ids.includes(offer);

  if (!ids.length && !offering) return null;

  return (
    <div className="owq-ids" aria-live="polite">
      {ids.length > 0 && (
        <div className="owq-ids__list" role="group" aria-label={t('games.ids_saved', 'آيدياتك المحفوظة')}>
          {ids.map((id) => (
            <span key={id} className={`owq-ids__chip${id === typed ? ' is-on' : ''}`}>
              <button
                type="button"
                className="owq-ids__use"
                aria-pressed={id === typed}
                aria-label={`${t('games.ids_use', 'استخدم الآيدي')} ${id}`}
                onClick={() => onPick(id)}
              >
                <bdi dir="ltr">{id}</bdi>
              </button>
              <button
                type="button"
                className="owq-ids__forget"
                aria-label={`${t('games.ids_forget', 'احذف الآيدي')} ${id}`}
                onClick={() => memory.forget(id)}
              >
                <Cross />
              </button>
            </span>
          ))}
        </div>
      )}
      {offering && (
        <p className="owq-ids__offer">
          <span>{t('games.ids_offer', 'نحفظ الآيدي للمرة الجاية؟')}</span>
          <button type="button" className="owq-ids__yes" onClick={() => memory.accept(offer)}>
            {t('games.ids_save', 'احفظ')}
          </button>
          <button
            type="button"
            className="owq-ids__no"
            aria-label={t('games.ids_not_now', 'مو الحين')}
            onClick={memory.dismiss}
          >
            <Cross />
          </button>
        </p>
      )}
    </div>
  );
}
