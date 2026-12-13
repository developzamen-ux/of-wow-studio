import { useCallback, useEffect, useState } from 'react';
import {
  cleanId,
  forgetId,
  hasSavedIds,
  readSavePref,
  readSavedIds,
  saveId,
  writeSavePref,
} from '../lib/savedIds';

export interface SavedIds {
  /** The game's saved IDs, newest first. Empty until mounted (the server can't see them). */
  ids: string[];
  /** The shopper said yes once: every ID they type from now on is kept. */
  saving: boolean;
  /** A typed ID we may offer to keep (asked once, after the field is left). */
  offer: string | undefined;
  /** The field was left with this value: keep it, or offer to. */
  remember: (value: string) => void;
  /** "Save" on the offer: keep this ID and the next ones. */
  accept: (id: string) => void;
  /** Not now: no more offers on this page. */
  dismiss: () => void;
  forget: (id: string) => void;
}

/**
 * The player IDs kept on this device for one game (see lib/savedIds.ts). Nothing is
 * kept until the shopper says yes to the one-line offer; after that it's automatic,
 * and removing the last saved ID (of every game) turns it off again.
 */
export function useSavedIds(game: string | undefined): SavedIds {
  const [ids, setIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [offer, setOffer] = useState<string>();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setIds(readSavedIds(game));
    setSaving(readSavePref());
    setOffer(undefined);
  }, [game]);

  const remember = useCallback(
    (value: string) => {
      const id = cleanId(value);
      if (!id) return;
      if (saving) setIds(saveId(game, id));
      else if (!dismissed) setOffer(id);
    },
    [game, saving, dismissed]
  );

  const accept = useCallback(
    (id: string) => {
      setSaving(true);
      writeSavePref(true);
      setIds(saveId(game, id));
      setOffer(undefined);
    },
    [game]
  );

  const dismiss = useCallback(() => {
    setDismissed(true);
    setOffer(undefined);
  }, []);

  const forget = useCallback(
    (id: string) => {
      const left = forgetId(game, id);
      setIds(left);
      // The last ID gone from every game: stop keeping new ones.
      if (!hasSavedIds()) {
        setSaving(false);
        writeSavePref(false);
      }
    },
    [game]
  );

  return { ids, saving, offer, remember, accept, dismiss, forget };
}
