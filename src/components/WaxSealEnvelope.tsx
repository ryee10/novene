import React, { useState } from 'react';
import { Heart, Sparkles } from 'lucide-react';
import { LoveReason } from '../types';

interface WaxSealEnvelopeProps {
  reason: LoveReason;
  recipientName: string;
  dateLabel: string;
  onUnseal: () => void;
}

export const WaxSealEnvelope: React.FC<WaxSealEnvelopeProps> = ({
  reason,
  recipientName,
  dateLabel,
  onUnseal,
}) => {
  const [opening, setOpening] = useState(false);

  const handleOpen = () => {
    if (opening) return;
    setOpening(true);
    window.setTimeout(() => {
      onUnseal();
    }, 520);
  };

  return (
    <div className={`sealed-letter-card ${opening ? 'is-opening' : ''}`}>
      <div className="envelope-flap" aria-hidden="true" />
      <div className="sealed-content">
        <div className="sealed-eyebrow">
          <Sparkles size={14} />
          <span>Midnight Letter · Reason #{String(reason.id).padStart(4, '0')} of 1,000</span>
        </div>

        <h2 className="sealed-recipient">For {recipientName}</h2>
        <p className="sealed-date">{dateLabel} · Unlocked at 12:00 AM</p>

        <p className="sealed-chapter">
          Chapter {reason.chapterRoman} — {reason.chapterTitle}
        </p>

        <button
          type="button"
          className="wax-seal-button"
          onClick={handleOpen}
          aria-label={`Unseal Reason #${reason.id}`}
        >
          <span className="wax-seal-ring" />
          <span className="wax-seal-core">
            <Heart size={24} fill="currentColor" strokeWidth={1.6} />
            <span className="wax-seal-time">12:00</span>
          </span>
        </button>

        <p className="sealed-hint">Tap the wax seal to open tonight’s letter</p>
      </div>
    </div>
  );
};
