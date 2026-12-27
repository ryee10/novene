import React, { useEffect } from 'react';
import { Download, Heart, Sparkles, X } from 'lucide-react';
import { KeepsakeSettings, LoveReason } from '../types';
import { formatDateForReason } from '../utils/midnight';
import { downloadKeepsakeCard } from '../utils/keepsakeCard';

interface KeptCloseDrawerProps {
  isOpen: boolean;
  reasons: LoveReason[];
  settings: KeepsakeSettings;
  onClose: () => void;
  onSelectReason: (id: number) => void;
  onRemoveFavorite: (id: number) => void;
}

export const KeptCloseDrawer: React.FC<KeptCloseDrawerProps> = ({
  isOpen,
  reasons,
  settings,
  onClose,
  onSelectReason,
  onRemoveFavorite,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Kept Close Letters"
      onClick={onClose}
    >
      <aside className="kept-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <span className="section-kicker">Your Keepsakes</span>
            <h2 className="drawer-title">Kept Close</h2>
            <p className="drawer-subtitle">
              {reasons.length === 0
                ? 'Letters you heart will be gathered softly here.'
                : `${reasons.length} ${reasons.length === 1 ? 'midnight letter' : 'midnight letters'} held close to your heart`}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close Kept Close drawer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {reasons.length === 0 ? (
            <div className="drawer-empty">
              <div className="drawer-empty-icon" aria-hidden="true">
                <Heart size={24} strokeWidth={1.5} />
              </div>
              <p className="drawer-empty-title">Nothing tucked away yet</p>
              <p className="drawer-empty-copy">
                Tap <strong>Keep Close</strong> on any midnight letter and it will wait for you right
                here whenever you want to read it again.
              </p>
            </div>
          ) : (
            <div className="kept-list">
              {reasons.map((reason) => {
                const dateLabel = formatDateForReason(settings.startDate, reason.id);
                return (
                  <article key={reason.id} className="kept-item">
                    <div className="kept-item-top">
                      <span className="kept-number">
                        Reason #{String(reason.id).padStart(4, '0')}
                      </span>
                      <span className="kept-date">{dateLabel}</span>
                    </div>

                    <p
                      className="kept-quote"
                      onClick={() => {
                        onSelectReason(reason.id);
                        onClose();
                      }}
                    >
                      “{reason.text}”
                    </p>

                    <div className="kept-item-foot">
                      <span className="kept-chapter">
                        Ch. {reason.chapterRoman} · {reason.chapterTitle}
                      </span>

                      <div className="kept-item-actions">
                        <button
                          type="button"
                          className="kept-mini-btn"
                          onClick={() => {
                            onSelectReason(reason.id);
                            onClose();
                          }}
                          title="Open this letter"
                        >
                          <Sparkles size={13} />
                          <span>Read</span>
                        </button>

                        <button
                          type="button"
                          className="kept-mini-btn"
                          onClick={() => downloadKeepsakeCard(reason, settings, dateLabel)}
                          title="Save keepsake card"
                          aria-label={`Save Reason #${reason.id} as keepsake card`}
                        >
                          <Download size={13} />
                        </button>

                        <button
                          type="button"
                          className="kept-mini-btn is-heart"
                          onClick={() => onRemoveFavorite(reason.id)}
                          title="Remove from Kept Close"
                          aria-label={`Remove Reason #${reason.id} from Kept Close`}
                        >
                          <Heart size={13} fill="currentColor" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
