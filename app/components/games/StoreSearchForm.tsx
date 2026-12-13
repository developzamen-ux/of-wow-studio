import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useNavigate } from '@salla.sa/twilight-theme-engine/providers';
import { CloseIcon, SearchIcon } from '../icons';

/** An editable, shareable storefront search, without making shoppers reopen the global modal. */
export function StoreSearchForm({ query }: { query: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [draft, setDraft] = useState(query);
  const input = useRef<HTMLInputElement>(null);

  const refocusOnClear = useRef(false);
  useEffect(() => {
    setDraft(query);
    if (!query && refocusOnClear.current) {
      refocusOnClear.current = false;
      input.current?.focus({ preventScroll: true });
    }
  }, [query]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = draft.trim();
    setDraft(next);
    if (next !== query) navigate(`/search?${new URLSearchParams({ q: next })}`);
  }

  function clear() {
    setDraft('');
    if (query) {
      refocusOnClear.current = true;
      navigate('/search?q=');
    }
    input.current?.focus({ preventScroll: true });
  }

  const label = t('games.search_store', 'Search the store');
  return (
    <form className="store-search-form" role="search" aria-label={label} onSubmit={submit}>
      <input ref={input} name="q" type="text" inputMode="search" enterKeyHint="search"
        role="searchbox" autoComplete="off" aria-label={label}
        placeholder={t('games.search_placeholder', 'Find a game or digital card')}
        value={draft} onChange={(event) => setDraft(event.target.value)} />
      {draft && (
        <button type="button" aria-label={t('games.search_clear', 'Clear search')} onClick={clear}>
          <CloseIcon aria-hidden="true" />
        </button>
      )}
      <button type="submit" className="store-search-form__submit" aria-label={t('blocks.header.search', 'Search')}>
        <SearchIcon aria-hidden="true" />
      </button>
    </form>
  );
}
