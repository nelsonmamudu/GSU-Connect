import React, { useEffect, useState } from 'react';
import { useAndroidBack } from '../lib/backButton';
import { SUPPORT_EMAIL } from '../lib/constants';

export type Policy = 'terms' | 'privacy';

/** Contact addresses shown inside each policy, per the brand sheet. */
const POLICY_CONTACT: Record<Policy, string> = {
  terms: 'legal@mail.gsuconnect.com',
  privacy: 'privacy@mail.gsuconnect.com',
};

interface PolicySheetProps {
  policy: Policy | null;
  onClose: () => void;
}

/**
 * The one policy dialog, reused by the pre-signup footer and by the two consent
 * checkboxes on step 3 so "Terms of Use" and "Privacy Policy" open exactly the
 * same screen wherever they are tapped.
 */
export function PolicySheet({ policy, onClose }: PolicySheetProps) {
  useAndroidBack(Boolean(policy), () => {
    onClose();
    return true;
  });

  useEffect(() => {
    if (!policy) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [policy, onClose]);

  if (!policy) return null;

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="scrim fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="pre-signup-policy-title"
        className="glass-sheet sheet-rise w-full max-h-[86dvh] overflow-y-auto rounded-t-2xl p-5 pb-safe sm:max-w-lg sm:rounded-2xl sm:p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="pre-signup-policy-title" className="font-display text-[18px] font-bold text-ink">
              {policy === 'terms' ? 'GSU Connect Terms of Use' : 'GSU Connect Privacy Policy'}
            </h2>
            <p className="text-[11px] text-ink-muted mt-1">Last updated: November 22, 2026</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close policy" className="min-w-[44px] min-h-[44px] rounded-lg text-ink-muted hover:bg-sunken cursor-pointer">
            Close
          </button>
        </div>

        {policy === 'terms' ? (
          <div className="space-y-3 text-[13.5px] text-ink-body dark:text-ink-soft leading-relaxed">
            <p><strong className="text-ink">Who runs this app:</strong> GSU Connect is independently operated and student-built. It has no official relationship with, and is not operated or endorsed by, Gombe State University. Notices are not official university communications unless a verified source is shown.</p>
            <p><strong className="text-ink">Eligibility:</strong> Use is for current or former Gombe State University students, graduates and staff who are at least 18 years old and complete the applicable account review. Accounts are not created for anyone under 18.</p>
            <p><strong className="text-ink">Your acceptance:</strong> When you create an account you confirm that you are 18 or older and that you accept these Terms and the Privacy Policy. The date and the policy version you accepted are recorded with your account.</p>
            <p><strong className="text-ink">Account and conduct:</strong> Provide accurate account and verification information. Impersonation, falsified documents, harassment, spam, scams, hate speech and unauthorized sharing of private information are not allowed. Reported content may be reviewed by authorized app moderators, and violations may lead to account restrictions.</p>
            <p><strong className="text-ink">Availability:</strong> This independent service is provided without a promise of uninterrupted access. Do not rely on it for urgent or time-critical messages.</p>
            <p>Questions or support: <a className="font-semibold text-brand underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>. Legal notices: <a className="font-semibold text-brand underline" href={`mailto:${POLICY_CONTACT.terms}`}>{POLICY_CONTACT.terms}</a>.</p>
          </div>
        ) : (
          <div className="space-y-3 text-[13.5px] text-ink-body dark:text-ink-soft leading-relaxed">
            <p><strong className="text-ink">Operator and purpose:</strong> GSU Connect is an independent app with no official relationship with or endorsement by Gombe State University. Account information is used to review campus eligibility and provide enabled app features.</p>
            <p><strong className="text-ink">Information:</strong> Depending on the features you use, the app may process your name, student or staff identifier, department, academic level, recovery contact details, profile image, verification documents, messages and shared files. No date of birth is collected: we ask only for a yes/no confirmation that you are 18 or older.</p>
            <p><strong className="text-ink">Consent record:</strong> The fact that you confirmed you are 18 or older, the fact that you accepted these policies, the policy version and the time of acceptance are stored privately against your account. They are not visible to other users.</p>
            <p><strong className="text-ink">Access and security:</strong> Account data, messages and shared files are stored using Supabase. Chats are access-controlled but are not end-to-end encrypted; authorized administrative moderation may occur. Phone numbers and recovery emails are private. Student IDs and verification documents are restricted to the account holder and authorized reviewers according to the app's access controls.</p>
            <p><strong className="text-ink">Security checks:</strong> Sign-in, sign-up and password resets are protected by Cloudflare Turnstile, which runs a silent browser check and processes limited data to tell people from automated traffic. Cloudflare's Turnstile Privacy Addendum (<a className="font-semibold text-brand underline" href="https://www.cloudflare.com/turnstile-privacy-policy/" target="_blank" rel="noreferrer">cloudflare.com/turnstile-privacy-policy</a>) applies to that check.</p>
            <p><strong className="text-ink">Retention:</strong> Verification documents are scheduled for deletion within 24 hours after approval; failed cleanup or backups may affect actual deletion timing. Contact support if you need confirmation. Active account and community data are retained while the account is active and are removed through the verified account-deletion process, subject to applicable retention exceptions.</p>
            <p><strong className="text-ink">Your requests:</strong> You may request access to, correction of, or deletion of personal information through Profile or by emailing <a className="font-semibold text-brand underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>. Privacy questions: <a className="font-semibold text-brand underline" href={`mailto:${POLICY_CONTACT.privacy}`}>{POLICY_CONTACT.privacy}</a>. The app is not a substitute for qualified legal advice about your rights.</p>
          </div>
        )}

        <div className="flex justify-end border-t border-line pt-3">
          <button type="button" onClick={onClose} className="min-h-[44px] px-5 rounded-xl bg-brand hover:bg-brand-strong text-on-brand text-[13px] font-semibold shadow-[0_10px_24px_-14px_rgba(6,61,43,0.8)] cursor-pointer">Done</button>
        </div>
      </section>
    </div>
  );
}

export function PreSignupLegal() {
  const [openPolicy, setOpenPolicy] = useState<Policy | null>(null);

  return (
    <>
      <nav aria-label="Policies and support before signup" className="auth-legal-nav mt-0.5 flex items-center justify-center gap-x-0.5 whitespace-nowrap text-[10.5px] sm:justify-start sm:text-[11.5px]">
        <button type="button" onClick={() => setOpenPolicy('terms')} className="min-h-8 px-1.5 font-semibold text-brand cursor-pointer">
          Terms of Use
        </button>
        <span aria-hidden="true" className="text-line-strong">·</span>
        <button type="button" onClick={() => setOpenPolicy('privacy')} className="min-h-8 px-1.5 font-semibold text-brand cursor-pointer">
          Privacy Policy
        </button>
        <span aria-hidden="true" className="text-line-strong">·</span>
        <a href={`mailto:${SUPPORT_EMAIL}`} className="min-h-8 px-1.5 inline-flex items-center font-semibold text-brand">
          <span className="sr-only">Contact support</span>
          <span aria-hidden="true">Support</span>
        </a>
      </nav>

      <PolicySheet policy={openPolicy} onClose={() => setOpenPolicy(null)} />
    </>
  );
}
