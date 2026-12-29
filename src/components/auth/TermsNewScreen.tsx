/**
 * Door Book p.535 — `terms-new`, "New terms to accept".
 *
 * The gate that sits between a signed-in session and Home when `profiles.policy_version` is
 * behind `meta.config.value->>legal->>'current_version'`. It was a plain centred card; this is the
 * Book's version of it: a hero tile, the change summary for the version the user is being asked to
 * accept, and three controls that each go somewhere real.
 *
 *  · "I accept"  → `acceptCurrentPolicy()` (the RPC pass 5 shipped), then Home. Unchanged.
 *  · "Read the full terms" → the Legal sheet, `legal-contents` (Book p.240), not an App Store page.
 *  · "Not now" → signs the session out. The account and its data are kept for the period the terms
 *    state; the user can get back in and download their data, and that path is not blocked here —
 *    only the app surfaces are, which is what the gate has always done.
 *
 * The summary lines come from props: `MainShell` reads them from `meta.config
 * .value->legal->change_summary` (see `src/lib/policySummary.ts`) so every version can explain
 * itself, and the defaults below are the Book's p.535 copy for the current version.
 */
import { useMemo, type CSSProperties } from 'react';
import { FileText, Ghost, KeyRound, Trash2 } from 'lucide-react';
import { haptic } from '../../lib/haptics';
import { SuHero, SU, suBtn, suFoot, suScreen, suTitle, useSuNarrow } from '../../lib/suChrome';

const P: CSSProperties = {
  fontFamily: SU.font,
  fontSize: 16,
  lineHeight: '22px',
  color: SU.ink2,
  margin: 0,
  textWrap: 'wrap',
};

const CARD: CSSProperties = {
  background: SU.surface,
  borderRadius: 20,
  padding: '14px 16px',
  // narrow cards lose 2 px of padding and 4 px of radius; see the note in the component
  // (applied through `cardStyle` below rather than a second stylesheet rule)
  display: 'flex',
  alignItems: 'flex-start',
  gap: 14,
};

const TILE: CSSProperties = {
  display: 'grid',
  placeItems: 'center',
  height: 36,
  width: 36,
  borderRadius: 11,
  flexShrink: 0,
  background: 'var(--tint-bg)',
  color: 'var(--brand-fill)',
};

export type PolicyChange = { icon?: 'file' | 'mask' | 'key' | 'trash'; title: string; body: string };

/** The Book's p.535 summary for the current version, used until `app_settings` has a row. */
export const POLICY_CHANGES_FALLBACK: PolicyChange[] = [
  {
    // The frame draws a Venetian mask here; the app's curated icon set has no mask glyph, so the
    // nearest one it does carry — `Ghost`, the same mark the anonymous feed uses — stands in.
    icon: 'mask',
    title: 'Anonymous posts: the truth, written down',
    body: 'Nobody can browse authors. Two people can approve a recorded check for safety or a court order.',
  },
  {
    icon: 'trash',
    title: 'Deleting your account',
    body: 'Removed after 30 days. You can change your mind until then.',
  },
];

export const POLICY_LEAD_FALLBACK = 'Here’s what’s different. It takes 30 seconds.';

export function TermsNewScreen({
  changes,
  confirmations,
  lead = POLICY_LEAD_FALLBACK,
  versionLabel = '',
  onAccept,
  onReadTerms,
  onDecline,
  busy = false,
  error = '',
}: {
  changes?: PolicyChange[];
  /** Statements the accept is agreeing to, said plainly above the CTA. */
  confirmations?: string[];
  lead?: string;
  versionLabel?: string;
  onAccept: () => void;
  onReadTerms?: () => void;
  onDecline?: () => void;
  busy?: boolean;
  error?: string;
}) {
  const narrow = useSuNarrow();
  const rows = useMemo(() => (changes && changes.length ? changes : POLICY_CHANGES_FALLBACK), [changes]);

  return (
    <div style={suScreen} data-screen="terms-new">
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '0 32px',
          overflowY: 'auto',
          paddingBottom: narrow ? 214 : 12,
        }}
      >
        {/* p.535 is the one page of the three that carries cards, so at 320 the hero takes the
           frame's second step down (76 px) and the card type tightens a half-point. The design has
           no 320 row to copy; this is the app's own small-phone tree, chosen so nothing has to
           scroll under the pinned controls to be read. */}
        <div style={{ marginTop: narrow ? 24 : 56 }}>
          <SuHero
            narrow={narrow}
            tight={narrow}
            tone="blue"
            icon={<FileText size={narrow ? 38 : 52} strokeWidth={1.8} />}
          />
        </div>
        <h1 style={{ ...suTitle(narrow ? 24 : 26, narrow ? 30 : 32.5), textAlign: 'center', marginTop: narrow ? 18 : 24, maxWidth: 326 }}>
          We updated our terms
        </h1>
        <p style={{ ...P, textAlign: 'center', marginTop: 8, maxWidth: 326 }}>{lead}</p>

        <div style={{ width: '100%', maxWidth: 350, marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {rows.map((c, i) => (
            <div key={`${c.title}-${i}`} style={narrow ? { ...CARD, padding: '12px 13px', borderRadius: 18, gap: 12 } : CARD}>
              <span style={TILE} aria-hidden="true">
                {c.icon === 'key'
                  ? <KeyRound size={19} strokeWidth={2.1} />
                  : c.icon === 'trash'
                    ? <Trash2 size={19} strokeWidth={2.1} />
                    : c.icon === 'mask'
                      ? <Ghost size={19} strokeWidth={2.1} />
                      : <FileText size={19} strokeWidth={2.1} />}
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                <p style={{ ...suTitle(narrow ? 14.5 : 15.5, 19), fontWeight: 600, letterSpacing: '-0.008em' }}>{c.title}</p>
                <p style={{ fontFamily: SU.font, fontSize: narrow ? 12.5 : 13.5, lineHeight: narrow ? '17px' : '19px', color: SU.ink2, margin: 0, textWrap: 'wrap' }}>
                  {c.body}
                </p>
              </div>
            </div>
          ))}
          {versionLabel ? (
            <p style={{ ...P, fontSize: 12, lineHeight: '16px', textAlign: 'center', marginTop: 2 }}>{versionLabel}</p>
          ) : null}
          {error ? (
            <p role="alert" style={{ ...P, fontSize: 14, lineHeight: '19px', color: SU.red, textAlign: 'center', marginTop: 2 }}>
              {error}
            </p>
          ) : null}
        </div>
      </div>

      <div style={suFoot}>
        {confirmations && confirmations.length ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingBottom: 4 }}>
            {confirmations.map((line) => (
              <p key={line} style={{ ...P, fontSize: 12.5, lineHeight: '17px', textAlign: 'center' }}>
                {line}
              </p>
            ))}
          </div>
        ) : null}
        <button
          type="button"
          className="hit-44"
          style={suBtn('primary')}
          disabled={busy}
          aria-busy={busy || undefined}
          onClick={() => {
            haptic('medium');
            onAccept();
          }}
        >
          {busy ? 'Saving…' : 'I accept'}
        </button>
        {/* product-invariants rule 5: the legal sheets are `#sheet-terms` / `#sheet-privacy`
            overlays delegated from index.html, never shell history entries. The link is what the
            app's own About rows use, so "Read the full terms" opens the real sheet instead of
            pretending there is a route. `onReadTerms` overrides it for a capture door. */}
        <a
          href="#sheet-terms"
          data-sheet="terms"
          className="hit-44"
          style={{ ...suBtn('plain'), textDecoration: 'none' }}
          onClick={(e) => {
            haptic('light');
            if (onReadTerms) {
              e.preventDefault();
              onReadTerms();
            }
          }}
        >
          Read the full terms
        </a>
        {onDecline ? (
          <button
            type="button"
            className="hit-44"
            style={{ ...suBtn('plain'), height: 44 }}
            onClick={() => {
              haptic('light');
              onDecline();
            }}
          >
            Not now
          </button>
        ) : null}
      </div>
    </div>
  );
}
