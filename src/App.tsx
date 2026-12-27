import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Heart,
  Lock,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  DecryptedVault,
  EncryptedVaultFile,
  KeepsakeSettings,
  LoveReason,
} from './types';
import {
  computeMidnightState,
  formatDateForReason,
  formatReadableDate,
} from './utils/midnight';
import {
  loadFavorites,
  loadSavedTheme,
  loadUnsealedReasons,
  saveFavorites,
  saveTheme,
  saveUnsealedReasons,
} from './utils/storage';
import {
  clearRememberedDeviceKey,
  tryAutoUnlockVault,
  unlockVaultWithPassphrase,
} from './utils/crypto';
import { downloadKeepsakeCard } from './utils/keepsakeCard';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { WaxSealEnvelope } from './components/WaxSealEnvelope';
import { VaultLockScreen } from './components/VaultLockScreen';
import { KeptCloseDrawer } from './components/KeptCloseDrawer';

export const App: React.FC = () => {
  const [theme, setTheme] = useState<'midnight' | 'parchment'>(() => loadSavedTheme('midnight'));
  const [encryptedVault, setEncryptedVault] = useState<EncryptedVaultFile | null>(null);
  const [vault, setVault] = useState<DecryptedVault | null>(null);
  const [loadingVault, setLoadingVault] = useState(true);
  const [vaultLoadError, setVaultLoadError] = useState<string | null>(null);

  const [favorites, setFavorites] = useState<number[]>(() => loadFavorites());
  const [unsealed, setUnsealed] = useState<number[]>(() => loadUnsealedReasons());

  const [now, setNow] = useState<Date>(() => new Date());
  const [burstSignal, setBurstSignal] = useState<number>(0);
  const [midnightBanner, setMidnightBanner] = useState<string | null>(null);
  const [copiedNote, setCopiedNote] = useState(false);

  const [viewedReasonId, setViewedReasonId] = useState<number | null>(null);
  const [keptDrawerOpen, setKeptDrawerOpen] = useState(false);

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveFavorites(favorites);
  }, [favorites]);

  useEffect(() => {
    saveUnsealedReasons(unsealed);
  }, [unsealed]);

  // Fetch encrypted vault & try silent unlock on remembered device
  useEffect(() => {
    let active = true;

    async function loadVault() {
      try {
        const res = await fetch('./vault.enc.json', { cache: 'no-store' });
        if (!res.ok) {
          throw new Error('Could not find the sealed letter vault.');
        }
        const file = (await res.json()) as EncryptedVaultFile;
        if (!active) return;
        setEncryptedVault(file);

        const autoUnlocked = await tryAutoUnlockVault(file);
        if (!active) return;
        if (autoUnlocked) {
          setVault(autoUnlocked);
          setTheme((prev) => loadSavedTheme(autoUnlocked.config.defaultTheme ?? prev));
        }
      } catch {
        if (!active) return;
        setVaultLoadError('Unable to load tonight’s sealed letter. Please refresh and try again.');
      } finally {
        if (active) setLoadingVault(false);
      }
    }

    loadVault();
    return () => {
      active = false;
    };
  }, []);

  // Clock tick
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 500);
    return () => window.clearInterval(timer);
  }, []);

  const settings: KeepsakeSettings | null = useMemo(() => {
    if (!vault) return null;
    return {
      recipientName: vault.config.recipientName,
      senderName: vault.config.senderName,
      startDate: vault.config.startDate,
      dedication: vault.config.dedication,
      theme,
      waxSealEnabled: vault.config.waxSealEnabled,
    };
  }, [vault, theme]);

  const midnight = useMemo(
    () => computeMidnightState(settings?.startDate ?? '2026-12-24', now, 0),
    [settings?.startDate, now]
  );

  const prevDateKeyRef = useRef<string>(midnight.todayKey);

  // Automatic local 12:00 AM rollover
  useEffect(() => {
    if (midnight.todayKey !== prevDateKeyRef.current) {
      prevDateKeyRef.current = midnight.todayKey;
      setViewedReasonId(null);
      if (vault) {
        setBurstSignal((b) => b + 1);
        setMidnightBanner(
          `The clock struck 12:00 AM — Reason #${midnight.activeReasonNumber} of 1,000 has awakened.`
        );
        const timeout = window.setTimeout(() => setMidnightBanner(null), 9000);
        return () => window.clearTimeout(timeout);
      }
    }
  }, [midnight.todayKey, midnight.activeReasonNumber, vault]);

  const handleUnlock = async (passphrase: string, remember: boolean): Promise<boolean> => {
    if (!encryptedVault) return false;
    try {
      const decrypted = await unlockVaultWithPassphrase(encryptedVault, passphrase, remember);
      setVault(decrypted);
      setBurstSignal((b) => b + 1);
      return true;
    } catch {
      return false;
    }
  };

  const handleLockDevice = () => {
    clearRememberedDeviceKey();
    setKeptDrawerOpen(false);
    setVault(null);
    setViewedReasonId(null);
  };

  const displayedReasonId = useMemo(() => {
    if (viewedReasonId !== null) {
      return Math.max(1, Math.min(midnight.unlockedCount || 1, viewedReasonId));
    }
    return midnight.activeReasonNumber;
  }, [viewedReasonId, midnight.unlockedCount, midnight.activeReasonNumber]);

  const currentReason: LoveReason | null = useMemo(() => {
    if (!vault || vault.reasons.length === 0) return null;
    const clamped = Math.max(1, Math.min(vault.reasons.length, displayedReasonId));
    return vault.reasons[clamped - 1];
  }, [vault, displayedReasonId]);

  const currentChapter = useMemo(() => {
    if (!vault || !currentReason) return null;
    return vault.chapters.find((c) => c.id === currentReason.chapterId) ?? vault.chapters[0];
  }, [vault, currentReason]);

  const isViewingTonight =
    viewedReasonId === null || viewedReasonId === midnight.activeReasonNumber;

  const isSealedRightNow = Boolean(
    settings &&
      currentReason &&
      settings.waxSealEnabled &&
      !midnight.isBeforeStart &&
      isViewingTonight &&
      !unsealed.includes(currentReason.id)
  );

  const isFavorited = currentReason ? favorites.includes(currentReason.id) : false;

  const keptReasons: LoveReason[] = useMemo(() => {
    if (!vault || midnight.unlockedCount <= 0) return [];
    const allowedSet = new Set(
      favorites.filter((id) => id >= 1 && id <= Math.min(vault.reasons.length, midnight.unlockedCount))
    );
    return vault.reasons
      .filter((r) => allowedSet.has(r.id))
      .sort((a, b) => b.id - a.id);
  }, [vault, favorites, midnight.unlockedCount]);
  const totalReasons = vault?.reasons.length ?? 1000;
  const progressPercent = (Math.max(1, midnight.unlockedCount) / totalReasons) * 100;

  const handleToggleFavorite = (id: number) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleUnseal = () => {
    if (!currentReason) return;
    setUnsealed((prev) => (prev.includes(currentReason.id) ? prev : [...prev, currentReason.id]));
    setBurstSignal((b) => b + 1);
  };

  const handleCopyReason = async () => {
    if (!currentReason || !settings) return;
    const dateLabel = formatDateForReason(settings.startDate, currentReason.id);
    const payload = `Reason #${currentReason.id} of 1,000 — For ${settings.recipientName} (${dateLabel})\n\n“${currentReason.text}”\n\n— ${settings.senderName}`;
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedNote(true);
      window.setTimeout(() => setCopiedNote(false), 2200);
    } catch {
      window.prompt('Copy this love note:', payload);
    }
  };

  const handleSaveCard = () => {
    if (!currentReason || !settings) return;
    const dateLabel = formatDateForReason(settings.startDate, currentReason.id);
    downloadKeepsakeCard(currentReason, settings, dateLabel);
  };

  const canStepPrev = displayedReasonId > 1 && midnight.unlockedCount > 1;
  const canStepNext = displayedReasonId < midnight.unlockedCount;
  const reasonDateLabel =
    settings && currentReason ? formatDateForReason(settings.startDate, currentReason.id) : '';

  return (
    <div className="novene-shell">
      <StarfieldCanvas theme={theme} burstSignal={burstSignal} />
      <div className="ambient-glow glow-one" aria-hidden="true" />
      <div className="ambient-glow glow-two" aria-hidden="true" />

      <header className="top-nav">
        <button
          type="button"
          className="brand-mark"
          onClick={() => setViewedReasonId(null)}
        >
          <span className="brand-seal">
            <Heart size={15} fill="currentColor" strokeWidth={1.6} />
          </span>
          <span className="brand-text">
            <strong>Novene</strong>
            <small>1,000 Midnights</small>
          </span>
        </button>

        <div className="nav-utilities">
          {vault && (
            <button
              type="button"
              className={`icon-btn kept-nav-btn ${keptReasons.length > 0 ? 'has-kept' : ''}`}
              onClick={() => setKeptDrawerOpen(true)}
              aria-label={`Open Kept Close letters (${keptReasons.length})`}
              title="Kept Close"
            >
              <Heart
                size={16}
                fill={keptReasons.length > 0 ? 'currentColor' : 'none'}
              />
              {keptReasons.length > 0 && (
                <span className="kept-badge">{keptReasons.length}</span>
              )}
            </button>
          )}

          <button
            type="button"
            className="icon-btn"
            onClick={() => setTheme((t) => (t === 'midnight' ? 'parchment' : 'midnight'))}
            aria-label="Toggle atmosphere theme"
            title={theme === 'midnight' ? 'Switch to Dawn Parchment' : 'Switch to Midnight Velvet'}
          >
            {theme === 'midnight' ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          {vault && (
            <button
              type="button"
              className="icon-btn"
              onClick={handleLockDevice}
              aria-label="Lock letter on this device"
              title="Lock Letter"
            >
              <Lock size={16} />
            </button>
          )}
        </div>
      </header>

      {midnightBanner && vault && (
        <div className="midnight-toast" role="status">
          <Sparkles size={16} />
          <span>{midnightBanner}</span>
        </div>
      )}

      <main className="main-stage">
        {loadingVault ? (
          <section className="vault-stage" aria-label="Loading sealed letter">
            <div className="vault-loading">
              <Heart size={20} className="pulse-heart" />
              <p>Gathering starlight…</p>
            </div>
          </section>
        ) : vaultLoadError ? (
          <section className="vault-stage" aria-label="Vault load error">
            <div className="vault-card">
              <p className="vault-error">{vaultLoadError}</p>
            </div>
          </section>
        ) : !vault || !settings || !currentReason || !currentChapter ? (
          <VaultLockScreen
            hint={encryptedVault?.hint ?? 'Whisper the quiet phrase only the two of us know'}
            onUnlock={handleUnlock}
          />
        ) : (
          <section className="hero-stage" aria-label="Daily Midnight Love Letter">
            <div className="dedication-header">
              <p className="today-calendar">{formatReadableDate(now)}</p>
              <h1 className="hero-title">
                For <em>{settings.recipientName}</em>
              </h1>
              <p className="hero-dedication">{settings.dedication}</p>
            </div>

            {midnight.isBeforeStart ? (
              <div className="letter-card waiting-card">
                <span className="section-kicker">Anticipation</span>
                <h2 className="waiting-heading">
                  Midnight #1 awakens in {midnight.daysUntilStart}{' '}
                  {midnight.daysUntilStart === 1 ? 'day' : 'days'}
                </h2>
                <p className="waiting-copy">
                  Your first love letter is sealed and waiting for{' '}
                  <strong>{formatDateForReason(settings.startDate, 1)} at 12:00 AM</strong>.
                </p>
                <div className="countdown-inline">
                  <Clock size={15} />
                  <span>
                    Next midnight in {midnight.countdown.hours}:{midnight.countdown.minutes}:
                    {midnight.countdown.seconds}
                  </span>
                </div>
              </div>
            ) : isSealedRightNow ? (
              <WaxSealEnvelope
                reason={currentReason}
                recipientName={settings.recipientName}
                dateLabel={reasonDateLabel}
                onUnseal={handleUnseal}
              />
            ) : (
              <article className="letter-card is-revealed" key={currentReason.id}>
                <div className="letter-corner tl" aria-hidden="true" />
                <div className="letter-corner tr" aria-hidden="true" />
                <div className="letter-corner bl" aria-hidden="true" />
                <div className="letter-corner br" aria-hidden="true" />

                <div className="letter-meta-top">
                  <div className="reason-pill">
                    <span className="reason-index">
                      Reason #{String(currentReason.id).padStart(4, '0')}
                    </span>
                    <span className="reason-divider">/</span>
                    <span className="reason-total">1,000</span>
                  </div>

                  <span className="letter-date-label">
                    {isViewingTonight ? 'Tonight’s Midnight · ' : 'Unlocked '}
                    {reasonDateLabel}
                  </span>
                </div>

                <div className="chapter-banner">
                  <span className="chapter-roman">Chapter {currentReason.chapterRoman}</span>
                  <span className="chapter-dot">·</span>
                  <span className="chapter-name">{currentReason.chapterTitle}</span>
                </div>

                <blockquote className="reason-quote">
                  <span className="quote-mark" aria-hidden="true">
                    “
                  </span>
                  {currentReason.text}
                  <span className="quote-mark closing" aria-hidden="true">
                    ”
                  </span>
                </blockquote>

                <div className="ornament-line" aria-hidden="true">
                  <span />
                  <span className="ornament-glyph">❦</span>
                  <span />
                </div>

                <div className="letter-signature-row">
                  <p className="letter-signature">— {settings.senderName}</p>
                </div>

                <div className="letter-actions">
                  <button
                    type="button"
                    className={`action-btn ${isFavorited ? 'is-favorited' : ''}`}
                    onClick={() => handleToggleFavorite(currentReason.id)}
                  >
                    <Heart size={16} fill={isFavorited ? 'currentColor' : 'none'} />
                    <span>{isFavorited ? 'Kept Close' : 'Keep Close'}</span>
                  </button>

                  <button type="button" className="action-btn" onClick={handleCopyReason}>
                    {copiedNote ? <Check size={16} /> : <Copy size={16} />}
                    <span>{copiedNote ? 'Copied Note' : 'Copy Letter'}</span>
                  </button>

                  <button type="button" className="action-btn" onClick={handleSaveCard}>
                    <Download size={16} />
                    <span>Save Keepsake Card</span>
                  </button>
                </div>

                {(midnight.unlockedCount > 1 || !isViewingTonight) && (
                  <div className="letter-pager">
                    <button
                      type="button"
                      className="pager-btn"
                      disabled={!canStepPrev}
                      onClick={() => setViewedReasonId(displayedReasonId - 1)}
                    >
                      <ChevronLeft size={16} />
                      <span>Previous Night</span>
                    </button>

                    {!isViewingTonight ? (
                      <button
                        type="button"
                        className="pager-today-btn"
                        onClick={() => setViewedReasonId(null)}
                      >
                        Return to Tonight (#{midnight.activeReasonNumber})
                      </button>
                    ) : (
                      <span className="pager-caption">{currentChapter.subtitle}</span>
                    )}

                    <button
                      type="button"
                      className="pager-btn"
                      disabled={!canStepNext}
                      onClick={() => setViewedReasonId(displayedReasonId + 1)}
                    >
                      <span>Next Night</span>
                      <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </article>
            )}

            <div className="midnight-hud">
              <div className="countdown-card">
                <div className="countdown-label">
                  <Clock size={15} />
                  <span>
                    Next love letter (#
                    {midnight.activeReasonNumber === 1000 ? 1 : midnight.activeReasonNumber + 1})
                    awakens at <strong>12:00 AM</strong>
                  </span>
                </div>

                <div className="countdown-digits" aria-live="off">
                  <div className="digit-block">
                    <span>{midnight.countdown.hours}</span>
                    <small>Hours</small>
                  </div>
                  <span className="digit-sep">:</span>
                  <div className="digit-block">
                    <span>{midnight.countdown.minutes}</span>
                    <small>Minutes</small>
                  </div>
                  <span className="digit-sep">:</span>
                  <div className="digit-block">
                    <span>{midnight.countdown.seconds}</span>
                    <small>Seconds</small>
                  </div>
                </div>
              </div>

              <div className="journey-card">
                <div className="journey-top">
                  <span>1,000-Midnight Journey</span>
                  <strong>
                    {midnight.unlockedCount} / 1,000
                    {midnight.cycleNumber > 1 ? ` · Cycle ${midnight.cycleNumber}` : ''}
                  </strong>
                </div>
                <div
                  className="journey-bar"
                  role="progressbar"
                  aria-valuenow={midnight.unlockedCount}
                  aria-valuemin={0}
                  aria-valuemax={1000}
                >
                  <div
                    className="journey-fill"
                    style={{ width: `${Math.max(1.5, progressPercent)}%` }}
                  />
                </div>
                <div className="journey-foot">
                  <span>{currentChapter.whisper}</span>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="site-footer">
        <p>
          <strong>Novene</strong> — A new reason why I love you, whispered every night at 12:00 AM.
        </p>
        <p className="footer-sub">
          One thousand quiet ways my heart remembers why it chose you.
        </p>
      </footer>

      {settings && (
        <KeptCloseDrawer
          isOpen={keptDrawerOpen}
          reasons={keptReasons}
          settings={settings}
          onClose={() => setKeptDrawerOpen(false)}
          onSelectReason={(id) => {
            setViewedReasonId(id);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onRemoveFavorite={handleToggleFavorite}
        />
      )}
    </div>
  );
};

export default App;
