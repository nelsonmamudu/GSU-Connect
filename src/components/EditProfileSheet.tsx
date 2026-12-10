import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, MapPin } from 'lucide-react';
import { isAdminUser, type AppUser } from '../types';
import {
  updateOwnFullName,
  updateOwnStudyBio,
  updateOwnStudyProfile,
} from '../services/supabaseService';
import { friendlyEntryError } from '../utils/entryErrors';
import { GlassSheet } from './ui/Glass';
import { ListGroup, ListRow } from './ui/ListGroup';
import { UserAvatar } from './UserAvatar';
import { avatarGradientClass } from '../lib/avatarGradient';

function toTitleCaseName(raw: string): string {
  return raw
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export interface EditProfileSheetProps {
  open: boolean;
  onClose: () => void;
  currentUser: AppUser;
  onProfileUpdated?: () => void;
  onSaved?: (message: string) => void;
  onChangePhoto: () => void;
  /** Pushes Study partners so course chips can be edited there (Final §7.9). */
  onOpenStudyPartners?: () => void;
}

/**
 * Final §7.15 Edit profile sheet (large): [Save][X], 96px avatar + Change photo,
 * read-only student-record name & matric/staff ID with explanation, 140-char bio
 * with live counter, and Study profile rows (courses → Study partners, spot input).
 */
const EditProfileSheetBody: React.FC<EditProfileSheetProps> = ({
  open,
  onClose,
  currentUser,
  onProfileUpdated,
  onSaved,
  onChangePhoto,
  onOpenStudyPartners,
}) => {
  const live = useRef(true);
  const busy = useRef(false);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const [bioInput, setBioInput] = useState(currentUser.studyBio || '');
  const [spotInput, setSpotInput] = useState(currentUser.studySpot || '');
  const [nameInput, setNameInput] = useState(currentUser.fullName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canEditOwnName = isAdminUser(currentUser) || currentUser.status !== 'approved';
  const idLabel = currentUser.level === 'Staff' ? 'Staff ID' : 'Matric Number';
  const idValue = currentUser.idNumber || '—';

  useEffect(() => {
    if (!open) return;
    setBioInput(currentUser.studyBio || '');
    setSpotInput(currentUser.studySpot || '');
    setNameInput(currentUser.fullName);
    setError(null);
  }, [open, currentUser.uid]);

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy.current) return;
    setError(null);
    const formattedName = toTitleCaseName(nameInput);
    if (canEditOwnName && (formattedName.length < 2 || formattedName.length > 100)) {
      setError('Full name must be between 2 and 100 characters.');
      return;
    }
    busy.current = true;
    setSaving(true);
    try {
      const bioChanged = bioInput.trim() !== (currentUser.studyBio || '').trim();
      const spotChanged = spotInput.trim() !== (currentUser.studySpot || '').trim();
      const nameChanged = canEditOwnName && formattedName !== currentUser.fullName;
      if (bioChanged) await updateOwnStudyBio(currentUser.uid, bioInput);
      if (!live.current) return;
      if (spotChanged) {
        await updateOwnStudyProfile(currentUser.uid, currentUser.studyCourses ?? [], spotInput);
      }
      if (!live.current) return;
      if (nameChanged) await updateOwnFullName(currentUser.uid, formattedName);
      if (!live.current) return;
      onProfileUpdated?.();
      onClose();
      onSaved?.('Profile updated.');
    } catch (err) {
      if (live.current) setError(friendlyEntryError(err, 'Some changes may have saved. Please retry to finish updating your profile.'));
    } finally {
      busy.current = false;
      if (live.current) setSaving(false);
    }
  };

  return (
    <GlassSheet
      open={open}
      onClose={() => !saving && onClose()}
      title="Edit profile"
      size="tall"
      action={
        <button
          type="submit"
          form="edit-profile-form"
          disabled={saving}
          aria-label="Save profile"
          className="gx-press inline-flex min-h-[44px] shrink-0 items-center rounded-full bg-brand-fill px-4 text-[14px] font-bold text-on-brand disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
      }
    >
      <form id="edit-profile-form" onSubmit={(e) => void handleSave(e)} className="space-y-4 pt-1">
        <fieldset disabled={saving} className="min-w-0 space-y-4 border-0 p-0">
        <legend className="sr-only">Profile details</legend>
        <div className="flex flex-col items-center gap-1 pb-1 text-center">
          <UserAvatar
            name={currentUser.fullName}
            photoURL={currentUser.photoURL}
            avatarId={currentUser.avatarId}
            size="2xl"
            className="!h-24 !w-24 !text-[32px]"
            fallbackClassName={avatarGradientClass(currentUser.uid || currentUser.fullName)}
          />
          <button
            type="button"
            onClick={onChangePhoto}
            className="gx-press inline-flex min-h-[44px] items-center rounded-full px-3 text-[15px] font-semibold text-brand"
          >
            Change photo
          </button>
        </div>

        <ListGroup plain label="Student record">
          {canEditOwnName ? (
            <div className="gx-list-row flex-col !items-stretch min-[380px]:flex-row min-[380px]:!items-center" style={{ '--row-sep-left': '16px' } as React.CSSProperties}>
              <label htmlFor="edit-full-name" className="shrink-0 text-[16px] font-medium text-ink">
                Full name
              </label>
              <input
                id="edit-full-name"
                type="text"
                minLength={2}
                maxLength={100}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="min-h-[44px] min-w-0 flex-1 rounded-[10px] bg-fill px-3 text-right text-[16px] text-ink focus:outline-none focus:ring-2 focus:ring-brand/40"
              />
            </div>
          ) : (
            <div className="gx-list-row flex-col !items-stretch min-[380px]:flex-row min-[380px]:!items-center" style={{ '--row-sep-left': '16px' } as React.CSSProperties}>
              <span className="shrink-0 text-[16px] font-medium text-ink">Full name</span>
              <span className="min-w-0 flex-1 break-words text-right text-[16px] text-ink-2">
                {currentUser.fullName}
              </span>
            </div>
          )}
          <div className="gx-list-row flex-col !items-stretch min-[380px]:flex-row min-[380px]:!items-center" style={{ '--row-sep-left': '16px' } as React.CSSProperties}>
            <span className="shrink-0 text-[16px] font-medium text-ink">{idLabel}</span>
            <span className="min-w-0 flex-1 break-words text-right font-mono text-[15px] tracking-[0.04em] text-ink-2">
              {idValue}
            </span>
          </div>
        </ListGroup>
        <p className="-mt-1 px-1 text-[13px] leading-snug text-ink-2">
          {canEditOwnName
            ? 'You can correct your display name here; matric and staff IDs come from your record.'
            : 'Names match your student record. Contact an admin if yours needs a correction.'}
        </p>

        <section aria-label="Short bio">
          <h3 className="mb-2 px-1 text-[13px] font-medium uppercase tracking-[0.05em] text-ink-2">
            Short bio
          </h3>
          <div className="overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line">
            <textarea
              id="edit-study-bio"
              aria-label="Short bio"
              rows={3}
              maxLength={140}
              value={bioInput}
              onChange={(e) => {
                setBioInput(e.target.value);
                setError(null);
              }}
              placeholder="Tell classmates what you're about"
              className="min-h-[92px] w-full resize-none bg-transparent px-4 py-3.5 text-[16px] leading-snug text-ink placeholder:text-ink-3 focus:outline-none"
            />
          </div>
          <p className="mt-1 text-right text-[13px] text-ink-3 tabular-nums">{bioInput.length}/140</p>
        </section>

        <section aria-label="Study profile">
          <h3 className="mb-2 px-1 text-[13px] font-medium uppercase tracking-[0.05em] text-ink-2">
            Study profile
          </h3>
          <ListGroup>
            <ListRow
              icon={BookOpen}
              tone="blue"
              title="Study courses"
              value={String(currentUser.studyCourses?.length ?? 0)}
              chevron={Boolean(onOpenStudyPartners)}
              onClick={
                onOpenStudyPartners
                  ? () => {
                      onClose();
                      onOpenStudyPartners();
                    }
                  : undefined
              }
            />
            <div
              className="gx-list-row flex-wrap items-start py-2.5"
              style={{ '--row-sep-left': '58px' } as React.CSSProperties}
            >
              <span className="mt-1.5 grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[8px] bg-[#ff9f0a] text-[#3a2200]">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <label htmlFor="edit-study-spot" className="block text-[16px] font-medium leading-snug text-ink">
                  Favourite study spot
                </label>
              </span>
              <input
                id="edit-study-spot"
                type="text"
                maxLength={80}
                value={spotInput}
                onChange={(e) => setSpotInput(e.target.value)}
                placeholder="Library, 2nd floor"
                className="min-h-[44px] w-full min-[380px]:w-[46%] min-w-0 shrink-0 rounded-[10px] bg-transparent px-2 text-right text-[15px] text-ink-2 placeholder:text-ink-3 focus:bg-fill focus:text-ink focus:outline-none"
              />
            </div>
          </ListGroup>
        </section>

        </fieldset>
        <p className="text-[13px] text-ink-2">Your bio, study courses and study spot are visible to other members.</p>
        {error && (
          <p role="alert" className="rounded-[14px] bg-danger-bg px-3.5 py-2.5 text-[13px] font-medium text-danger">
            {error}
          </p>
        )}
      </form>
    </GlassSheet>
  );
};

export const EditProfileSheet: React.FC<EditProfileSheetProps> = props => <EditProfileSheetBody key={props.currentUser.uid} {...props} />;
