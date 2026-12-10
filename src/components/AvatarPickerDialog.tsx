import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, RotateCcw, Upload } from 'lucide-react';
import { MAX_AVATAR_BYTES, PRESET_AVATARS, type AppUser } from '../types';
import { updateOwnAvatar } from '../services/supabaseService';
import { friendlyEntryError } from '../utils/entryErrors';
import { GlassSheet } from './ui/Glass';
import { UserAvatar, renderPresetAvatarIcon } from './UserAvatar';
import { avatarGradientClass } from '../lib/avatarGradient';

class AvatarInputError extends Error {}

async function compressProfilePhoto(file: File): Promise<Blob> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new AvatarInputError('Please choose a valid image file (JPEG, PNG, or WebP).');
  }
  if (file.size > 20 * 1024 * 1024) throw new AvatarInputError('Choose an image smaller than 20 MB.');
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new AvatarInputError('Selected file could not be decoded as an image.'));
      image.src = objectUrl;
    });

    const targetSize = 512;
    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new AvatarInputError('Image processing is unavailable in this browser.');

    const minSide = Math.min(img.width, img.height);
    const sx = Math.max(0, Math.floor((img.width - minSide) / 2));
    const sy = Math.max(0, Math.floor((img.height - minSide) / 2));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetSize, targetSize);
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);

    for (const quality of [0.85, 0.72, 0.56]) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
      );
      if (blob && blob.size <= MAX_AVATAR_BYTES) return blob;
    }
    throw new AvatarInputError('Compressed image still exceeded the 2 MB avatar limit. Please choose another photo.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export interface AvatarPickerDialogProps {
  open: boolean;
  onClose: () => void;
  currentUser: AppUser;
  isAdmin: boolean;
  onProfileUpdated?: () => void;
  onSaved?: (message: string) => void;
}

/** Shared photo / preset-avatar picker used by Profile camera and Edit profile. */
const AvatarPickerDialogBody: React.FC<AvatarPickerDialogProps> = ({
  open,
  onClose,
  currentUser,
  isAdmin,
  onProfileUpdated,
  onSaved,
}) => {
  const live = useRef(true);
  const busy = useRef(false);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  useEffect(() => { if (open) setAvatarError(null); }, [open]);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const availablePresetAvatars = PRESET_AVATARS.filter((preset) => !preset.adminOnly || isAdmin);

  const runUpdate = async (
    payload: { file?: Blob | File; photoURL?: null; avatarId: string | null },
    message: string
  ) => {
    if (busy.current) return;
    busy.current = true;
    setAvatarSaving(true);
    setAvatarError(null);
    try {
      const ready = payload.file instanceof File ? { ...payload, file: await compressProfilePhoto(payload.file) } : payload;
      if (!live.current) return;
      await updateOwnAvatar(currentUser.uid, ready, { isAdmin });
      if (!live.current) return;
      onProfileUpdated?.();
      onClose();
      onSaved?.(message);
    } catch (err) {
      if (live.current) setAvatarError(err instanceof AvatarInputError ? err.message : friendlyEntryError(err, 'Failed to update profile picture.'));
    } finally {
      busy.current = false;
      if (live.current) setAvatarSaving(false);
    }
  };

  const handleUploadPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void runUpdate({ file, avatarId: null }, 'Profile photo updated.');
  };

  return (
    <GlassSheet
      open={open}
      onClose={() => {
        if (!avatarSaving) {
          setAvatarError(null);
          onClose();
        }
      }}
      title="Profile photo & avatar"
      subtitle="Upload a photo or pick a campus avatar badge"
    >
      <div className="space-y-5 pt-1">
        <p className="text-[13px] leading-snug text-ink-2">JPEG, PNG or WebP up to 20 MB. Photos are centre-cropped to a 512px square before upload.</p>
        <div className="flex flex-col items-center gap-3">
          <UserAvatar
            name={currentUser.fullName}
            photoURL={currentUser.photoURL}
            avatarId={currentUser.avatarId}
            size="2xl"
            fallbackClassName={avatarGradientClass(currentUser.uid || currentUser.fullName)}
          />
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={avatarSaving}
              onClick={() => fileInputRef.current?.click()}
              className="gx-press inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-fill px-4 text-[14px] font-semibold text-on-brand disabled:opacity-60"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              {avatarSaving ? 'Saving…' : 'Upload photo'}
            </button>
            <button
              type="button"
              disabled={avatarSaving}
              onClick={() => cameraInputRef.current?.click()}
              className="camera-only gx-press min-h-[44px] items-center gap-2 rounded-full bg-fill px-4 text-[14px] font-semibold text-ink disabled:opacity-60"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              Take photo
            </button>
            {(currentUser.photoURL || currentUser.avatarId) && (
              <button
                type="button"
                disabled={avatarSaving}
                onClick={() => void runUpdate({ photoURL: null, avatarId: null }, 'Avatar reset to initials.')}
                className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-fill px-3.5 text-[14px] font-semibold text-ink disabled:opacity-60"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Use initials
              </button>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleUploadPhoto}
            className="hidden"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleUploadPhoto}
            className="hidden"
            tabIndex={-1}
            aria-hidden="true"
          />
        </div>

        {avatarError && (
          <p role="alert" className="rounded-[14px] bg-danger-bg px-3.5 py-2.5 text-[13px] font-medium text-danger">
            {avatarError}
          </p>
        )}

        <div className="space-y-2.5">
          <p className="px-1 text-[13px] font-medium uppercase tracking-[0.05em] text-ink-2">
            Campus preset avatars
          </p>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {availablePresetAvatars.map((preset) => {
              const selected = !currentUser.photoURL && currentUser.avatarId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={avatarSaving}
                  onClick={() => void runUpdate({ photoURL: null, avatarId: preset.id }, 'Avatar updated.')}
                  title={preset.label}
                  aria-pressed={selected}
                  className={`gx-press relative flex min-h-[88px] flex-col items-center gap-1.5 rounded-[18px] p-2 disabled:opacity-60 ${
                    selected ? 'bg-tint-bg ring-2 ring-brand' : 'bg-surface ring-[0.5px] ring-line'
                  }`}
                >
                  <span
                    className={`grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-gradient-to-br text-white ${preset.gradientClass}`}
                  >
                    {renderPresetAvatarIcon(preset.iconKey, 'h-5 w-5')}
                  </span>
                  <span className="line-clamp-2 w-full break-words text-center text-[12px] font-semibold leading-tight text-ink">
                    {preset.label}
                  </span>
                  {selected && (
                    <span className="absolute right-1.5 top-1.5 grid h-4 w-4 place-items-center rounded-full bg-brand-fill text-on-brand">
                      <Check className="h-2.5 w-2.5" aria-hidden="true" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </GlassSheet>
  );
};

export const AvatarPickerDialog: React.FC<AvatarPickerDialogProps> = props => <AvatarPickerDialogBody key={props.currentUser.uid} {...props} />;
