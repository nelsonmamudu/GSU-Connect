import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Flag, MapPin, Share2, ShieldCheck, Tag } from 'lucide-react';
import { OverlayPortal } from './ui/OverlayPortal';
import { topModal, useDialogFocus } from '../lib/dialogFocus';
import { useAndroidBack } from '../lib/backButton';
import { useBodyScrollLock } from '../lib/scrollLock';
import { haptic } from '../lib/haptics';
import { QrCode } from './checkin/CheckinProjector';
import { issueDealCode, reportDeal } from '../services/supabaseService';
import type { Deal, DealCode, DealReportReason } from '../types';

/* Row 089 · the deal page (The Door Book, design p.626, atlas 269 — "Deal detail").

   The plate's purpose line is the whole reason this screen exists: "The QR code is the student's
   one-time redemption code; the partner scans it in the Partner app so deals are real and
   countable." So the code is not decoration and it is not generated here. It comes from
   `public.deal_code` (20261349) with the expiry that function wrote, and the countdown below reads
   that expiry instead of a constant — which is what makes "Refreshes in 0:48" the server's number
   rather than a stopwatch the app invented.

   Geometry is the atlas' own, from the renderer's source for this screen: a 260 px photo, a sheet
   pulled up 24 px over it at radius 30, 20 px side padding, gold/blue badge pairs at 11 px bold
   uppercase, a 26 px bold title at -0.03em, the partner line at 14 px, the code card at radius 24
   with a white 104 px symbol tile inside a 16 px radius, and grouped rows at 52 px min-height with
   30 px colour tiles at radius 8 and a 1 px separator above each.

   Doors, and what each one really does. `Directions` is a link to the partner's map URL in a new
   tab: the panel's note says Campus map, and this app has never built one, so the phone's map
   stands in until that row comes. `Report this deal` writes to `phase1_private.deal_reports` and
   is deliberately available even when the deal has ended and even though `sponsored_posts` is dark
   for most projects — a student who saw an advertisement must keep the way to complain about it.
   `Share` uses the device sheet, the same choice the notice detail already makes. The panel also
   draws a bookmark ("Save -> Saved deals"); it is NOT here, because `saved_posts.post_id` is a
   foreign key to `confessions` and a deal cannot be saved into a post's table. Drawing a
   bookmark that saves nothing is the empty shell this chapter keeps refusing. */

const CATEGORY_LABELS: Record<string, string> = {
  food: 'Food', print: 'Print', transport: 'Transport', data: 'Data', retail: 'Retail', services: 'Services',
};

const REPORT_REASONS: Array<{ key: DealReportReason; label: string }> = [
  { key: 'expired', label: 'The deal was not honoured' },
  { key: 'refused', label: 'They said the code did not work' },
  { key: 'misleading', label: 'The offer is misleading' },
  { key: 'location', label: 'The location is wrong' },
  { key: 'other', label: 'Something else' },
];

function distanceLabel(m: number | null): string | null {
  if (m === null) return null;
  /* The plate writes "300 m". Under a kilometre the app keeps metres rounded to the
     nearest ten, because a partner's real distance is a short walk, not a survey. */
  return m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
}

/* p.626 draws "Valid until Friday, 8 PM" — a weekday and a time, not a date. The
   design's own example is two days out, so the weekday form is the rule and today /
   tomorrow are the only places this app's wording has to differ from the plate. */
/* p.626 writes "Behind the Main Gate · 4 min walk" for a deal 300 m away, which is the city
   walking speed of ~80 m/min rounded up. The app has no routing and no campus map, so the estimate
   is arithmetic on `distance_m` — the only distance the schema keeps — and it is dropped when a
   partner did not supply one rather than invented. */
function walkLabel(m: number | null): string | null {
  if (m === null) return null;
  return `${Math.max(1, Math.ceil(m / 80))} min walk`;
}

function validUntilLabel(deal: Deal): string {
  const ms = deal.validUntil?.toMillis?.() ?? 0;
  if (!ms) return 'Valid until further notice';
  const end = new Date(ms);
  const now = new Date();
  const time = end.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: end.getMinutes() ? '2-digit' : undefined,
  });
  const dayDiff = Math.floor((end.setHours(0, 0, 0, 0) - now.setHours(0, 0, 0, 0)) / 86_400_000);
  const day = dayDiff <= 0 ? 'today' : dayDiff === 1 ? 'tomorrow' : new Date(ms).toLocaleDateString(undefined, { weekday: 'long' });
  return `Valid until ${day}, ${time}`;
}

interface DealDetailScreenProps {
  deal: Deal;
  onBack: () => void;
  onToast?: (message: string) => void;
}

export const DealDetailScreen: React.FC<DealDetailScreenProps> = ({ deal, onBack, onToast }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [claim, setClaim] = useState<DealCode | null>(null);
  const [codeState, setCodeState] = useState<'loading' | 'ready' | 'error' | 'gone'>('loading');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState<DealReportReason>(REPORT_REASONS[0].key);
  const [reportState, setReportState] = useState<'idle' | 'sending' | 'sent'>('idle');
  /* The screen tells the student what a write did by itself. `onToast` is welcome when
     the host has a toast host, but Home does not pass one, and a share or a report that
     changes nothing on screen reads as a dead button. */
  const [flash, setFlash] = useState<string | null>(null);

  useDialogFocus(true, ref);
  useBodyScrollLock(true);
  useAndroidBack(true, () => { onBack(); return true; });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && topModal() === ref.current) {
        if (reportOpen) { setReportOpen(false); return; }
        event.preventDefault();
        event.stopImmediatePropagation();
        onBack();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onBack, reportOpen]);

  const askForCode = useCallback(() => {
    let cancelled = false;
    setCodeState('loading');
    issueDealCode(deal.id)
      .then((next) => {
        if (cancelled) return;
        setClaim(next);
        setCodeState('ready');
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        // The function refuses a deal that is not live. That is the truth of the
        // screen, so it is drawn as the ended state rather than as a retry loop.
        const message = String((error as { message?: string })?.message ?? error);
        setCodeState(/not on|require_feature|sponsored_posts/i.test(message) ? 'gone' : 'error');
      });
    return () => { cancelled = true; };
  }, [deal.id]);

  useEffect(() => askForCode(), [askForCode]);

  /* One tick. The countdown is derived from the expiry the server wrote, so a slow
     phone that renders late shows fewer seconds rather than a stale 60. */
  useEffect(() => {
    if (codeState !== 'ready' || !claim) return undefined;
    const until = claim.expiresAt?.toMillis?.() ?? 0;
    const tick = () => {
      const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) askForCode();
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [codeState, claim, askForCode]);

  const say = (message: string) => {
    setFlash(message);
    onToast?.(message);
  };

  const share = async () => {
    haptic('light');
    const text = `${deal.discount} at ${deal.partner} — on GSU Connect`;
    /* The design's own note is "Share → Share sheet", and this is the device sheet. The link
       is the app rather than a page inside it: nothing routes to a deal, so a URL naming one
       would be a promise the app cannot keep. The partner's own words are what travels. */
    const url = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({ title: deal.title, text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      say('Deal link copied');
    } catch {
      say('Sharing was cancelled');
    }
  };

  const sendReport = async () => {
    setReportState('sending');
    try {
      await reportDeal(deal.id, reason);
      setReportState('sent');
      setReportOpen(false);
      say('Reported. A moderator will look at this deal.');
    } catch (error: unknown) {
      setReportState('idle');
      say(String((error as { message?: string })?.message ?? 'The report did not send.'));
    }
  };

  const distance = distanceLabel(deal.distanceM);
  const partnerBits = [deal.partner, distance, deal.hours].filter(Boolean);

  return (
    <OverlayPortal>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`Deal: ${deal.title}`}
        data-testid="deal-detail"
        className="fixed inset-0 z-50 overflow-y-auto"
        style={{ background: 'var(--bg, #fff)' }}
      >
        {/* Hero. The image is the partner's own; a deal with no photo still shows the
            tile's orange and the discount, because the offer is the content. */}
        <div className="relative" style={{ height: 260 }} data-testid="deal-hero">
          {deal.imageUrl ? (
            <img src={deal.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center"
              style={{ background: 'linear-gradient(150deg, #ff9500 0%, #ff5e3a 100%)', color: '#fff' }}
            >
              <Tag className="h-16 w-16" strokeWidth={1.6} aria-hidden="true" />
            </div>
          )}
          <div className="absolute inset-x-0 flex items-start justify-between px-4" style={{ top: 54 }}>
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to the feed"
              className="hit-44 gx-press grid h-[38px] w-[38px] place-items-center rounded-full text-ink"
              style={{ background: 'rgba(120,120,128,0.34)', color: '#fff', backdropFilter: 'blur(10px)' }}
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => { void share(); }}
              aria-label="Share this deal"
              className="hit-44 gx-press grid h-[38px] w-[38px] place-items-center rounded-full"
              style={{ background: 'rgba(120,120,128,0.34)', color: '#fff', backdropFilter: 'blur(10px)' }}
            >
              <Share2 className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          className="relative"
          style={{ marginTop: -24, borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: '20px 20px 40px', background: 'var(--bg, #fff)' }}
        >
          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide"
              style={{ background: 'var(--gold-soft)', color: 'var(--gold-ink)' }}
              data-testid="deal-sponsored-badge"
            >
              Sponsored
            </span>
            <span
              className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide"
              style={{ background: 'var(--sky-soft)', color: 'var(--sky-ink)' }}
            >
              {CATEGORY_LABELS[deal.category] ?? deal.category}
            </span>
          </div>

          <h1 className="mt-2 text-[26px] font-bold leading-tight text-ink" style={{ letterSpacing: '-0.03em' }}>
            {deal.title}
          </h1>

          <p className="mt-1 flex flex-wrap items-center gap-x-1 text-[14px] text-ink-2" data-testid="deal-partner-line">
            <span className="truncate">{deal.partner}</span>
            {deal.partnerVerified ? (
              <ShieldCheck className="h-[13px] w-[13px] shrink-0" style={{ color: 'var(--gold)' }} aria-label="Verified partner" />
            ) : null}
            {partnerBits.slice(1).map((bit) => (
              <span key={bit}>· {bit}</span>
            ))}
          </p>

          {codeState === 'gone' ? (
            <div
              data-testid="deal-ended"
              className="mt-4 rounded-[24px] p-4 text-[14px] text-ink-2"
              style={{ background: 'var(--sunk, #ebeeea)', boxShadow: 'inset 0 0 0 1px var(--line)' }}
            >
              This deal is no longer on. The counter will not accept its code, and nothing here was charged to you.
            </div>
          ) : (
            <div
              className="mt-4 flex items-center gap-4 p-4"
              style={{ borderRadius: 24, background: 'var(--fill-2, rgba(120,120,128,0.16))' }}
              data-testid="deal-code-card"
            >
              <div
                className="grid shrink-0 place-items-center"
                style={{ borderRadius: 16, background: '#fff', padding: 8, width: 120, height: 120 }}
                data-testid="deal-qr"
              >
                {claim?.qrValue ? (
                  <QrCode value={claim.qrValue} size={104} />
                ) : (
                  <span aria-hidden="true" className="text-[12px] text-ink-2">
                    {codeState === 'loading' ? 'Issuing…' : 'No code'}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-bold text-ink">Show this at the counter</p>
                {codeState === 'error' ? (
                  <button
                    type="button"
                    onClick={() => { void askForCode(); }}
                    className="hit-44 gx-press mt-1 text-left text-[13px] font-semibold text-brand"
                  >
                    The code did not arrive. Tap to ask again.
                  </button>
                ) : (
                  <p className="mt-0.5 text-[13px] leading-snug text-ink-2" data-testid="deal-refresh-line">
                    {deal.terms || 'One use per student.'}{' '}
                    {codeState === 'loading' && !claim
                      ? 'Issuing your code…'
                      : `Refreshes in 0:${String(secondsLeft).padStart(2, '0')}.`}
                  </p>
                )}
                <p
                  className="mt-2 font-mono text-[18px] font-bold text-ink"
                  style={{ letterSpacing: '0.1em' }}
                  data-testid="deal-code"
                >
                  {claim?.code ?? '•••• ••••'}
                </p>
              </div>
            </div>
          )}

          {flash ? (
            <p role="status" aria-live="polite" className="mt-3 text-[13px] font-medium text-brand" data-testid="deal-flash">
              {flash}
            </p>
          ) : null}

          <div
            className="mt-4 overflow-hidden"
            style={{ borderRadius: 22, boxShadow: 'inset 0 0 0 1px var(--line)' }}
            data-testid="deal-rows"
          >
            <div className="flex min-h-[52px] items-center gap-3 px-4 py-2">
              <span
                aria-hidden="true"
                className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[8px] text-white"
                style={{ background: '#0a84ff', color: '#fff' }}
              >
                <Clock className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1 text-[17px] text-ink" data-testid="deal-valid-until">
                {validUntilLabel(deal)}
              </span>
            </div>

            {deal.mapsUrl ? (
              <a
                href={deal.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="gx-press flex min-h-[52px] items-center gap-3 px-4 py-2"
                style={{ borderTop: '1px solid var(--line)' }}
                data-testid="deal-directions"
              >
                <span
                  aria-hidden="true"
                  className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[8px]"
                  style={{ background: '#ff3b30', color: '#fff' }}
                >
                  <MapPin className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[17px] text-ink">Directions</span>
                  <span className="block truncate text-[13px] text-ink-2">
                    {[deal.locationText, walkLabel(deal.distanceM)].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <ChevronRight className="h-[18px] w-[18px] shrink-0 text-ink-2" strokeWidth={2.6} aria-hidden="true" />
              </a>
            ) : null}

            <button
              type="button"
              onClick={() => { haptic('light'); setReportOpen((open) => !open); }}
              aria-expanded={reportOpen}
              className="gx-press flex min-h-[52px] w-full items-center gap-3 px-4 py-2 text-left"
              style={{ borderTop: '1px solid var(--line)' }}
              data-testid="deal-report-row"
            >
              <span
                aria-hidden="true"
                className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[8px]"
                style={{ background: '#8e8e93', color: '#fff' }}
              >
                <Flag className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1 text-[17px] text-ink">
                {reportState === 'sent' ? 'Reported' : 'Report this deal'}
              </span>
              <ChevronRight
                className="h-[18px] w-[18px] shrink-0 text-ink-2"
                strokeWidth={2.6}
                aria-hidden="true"
                style={{ transform: reportOpen ? 'rotate(90deg)' : undefined, transition: 'transform 120ms ease-out' }}
              />
            </button>

            {reportOpen && reportState !== 'sent' ? (
              <div
                role="group"
                aria-label="Reason for reporting"
                className="px-4 py-2"
                style={{ borderTop: '1px solid var(--line)', background: 'var(--sunk, #ebeeea)' }}
                data-testid="deal-report-form"
              >
                {REPORT_REASONS.map((r) => (
                  <label key={r.key} className="flex min-h-[44px] items-center gap-2 text-[15px] text-ink">
                    <input
                      type="radio"
                      name="deal-report-reason"
                      value={r.key}
                      checked={reason === r.key}
                      onChange={() => setReason(r.key)}
                      className="h-4 w-4"
                    />
                    {r.label}
                  </label>
                ))}
                <button
                  type="button"
                  onClick={() => { void sendReport(); }}
                  disabled={reportState === 'sending'}
                  className="hit-44 gx-press mt-2 mb-1 inline-flex items-center rounded-full px-4 text-[14px] font-bold"
                  style={{ height: 36, background: 'var(--brand)', color: '#fff', opacity: reportState === 'sending' ? 0.6 : 1 }}
                  data-testid="deal-report-send"
                >
                  {reportState === 'sending' ? 'Sending…' : 'Send report'}
                </button>
              </div>
            ) : null}
          </div>

          {deal.blurb ? <p className="mt-4 text-[15px] leading-relaxed text-ink-2">{deal.blurb}</p> : null}
        </div>
      </div>
    </OverlayPortal>
  );
};

export default DealDetailScreen;
