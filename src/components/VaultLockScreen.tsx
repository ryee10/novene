import React, { useState } from 'react';
import { Eye, EyeOff, Heart, Lock, Sparkles } from 'lucide-react';

interface VaultLockScreenProps {
  hint: string;
  onUnlock: (passphrase: string, remember: boolean) => Promise<boolean>;
}

export const VaultLockScreen: React.FC<VaultLockScreenProps> = ({ hint, onUnlock }) => {
  const [passphrase, setPassphrase] = useState('');
  const [showPhrase, setShowPhrase] = useState(false);
  const [remember, setRemember] = useState(true);
  const [unlocking, setUnlocking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shakeCount, setShakeCount] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passphrase.trim() || unlocking) return;

    setUnlocking(true);
    setErrorMessage(null);

    const ok = await onUnlock(passphrase, remember);
    setUnlocking(false);

    if (!ok) {
      setErrorMessage('That phrase didn’t open this letter — try again, softly.');
      setShakeCount((c) => c + 1);
    }
  };

  return (
    <section className="vault-stage" aria-label="Private Letter Lock Screen">
      <div className={`vault-card ${shakeCount > 0 ? 'has-shaken' : ''}`} key={`shake-${shakeCount}`}>
        <div className="letter-corner tl" aria-hidden="true" />
        <div className="letter-corner tr" aria-hidden="true" />
        <div className="letter-corner bl" aria-hidden="true" />
        <div className="letter-corner br" aria-hidden="true" />

        <div className="vault-medallion" aria-hidden="true">
          <span className="vault-medallion-ring" />
          <span className="vault-medallion-core">
            <Heart size={22} fill="currentColor" strokeWidth={1.6} />
          </span>
        </div>

        <span className="vault-kicker">
          <Lock size={12} />
          <span>Sealed For One Heart Alone</span>
        </span>

        <h1 className="vault-title">
          A Private Letter <em>Awaits</em>
        </h1>

        <p className="vault-hint">{hint}</p>

        <form className="vault-form" onSubmit={handleSubmit}>
          <div className="vault-input-wrap">
            <input
              type={showPhrase ? 'text' : 'password'}
              value={passphrase}
              onChange={(e) => {
                setPassphrase(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Enter our secret phrase…"
              autoComplete="current-password"
              autoFocus
              disabled={unlocking}
            />
            <button
              type="button"
              className="vault-eye-btn"
              onClick={() => setShowPhrase((v) => !v)}
              aria-label={showPhrase ? 'Hide secret phrase' : 'Show secret phrase'}
            >
              {showPhrase ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          <label className="vault-remember">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <span>Remember me on this device so every midnight opens effortlessly</span>
          </label>

          {errorMessage && (
            <p className="vault-error" role="alert">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            className="primary-btn vault-submit"
            disabled={unlocking || !passphrase.trim()}
          >
            <Sparkles size={16} />
            <span>{unlocking ? 'Unsealing…' : 'Open Tonight’s Letter'}</span>
          </button>
        </form>
      </div>
    </section>
  );
};
