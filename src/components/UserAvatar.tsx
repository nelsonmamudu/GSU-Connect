import React, { useEffect, useState } from 'react';
import {
  Atom,
  Award,
  BookOpen,
  Compass,
  Cpu,
  Flame,
  GraduationCap,
  HeartPulse,
  Scale,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { getInitials, PRESET_AVATARS, PresetAvatarOption } from '../types';
import { useOptimizedImage } from '../hooks/useOptimizedImage';
import { avatarGradientClass } from '../lib/avatarGradient';

/**
 * Avatars render at 28–80px, so they always use the ≤480px CDN thumbnail when
 * one is recorded (and a 96px variant for Google profile photos). Falls back
 * once to the original URL before giving up to initials.
 */
const AvatarPhoto: React.FC<{ src: string; alt: string; onFailure: () => void }> = ({
  src,
  alt,
  onFailure,
}) => {
  const optimized = useOptimizedImage(src, 96);
  return (
    <img
      src={optimized.src}
      alt={alt}
      onError={() => {
        if (optimized.usingVariant) optimized.onError();
        else onFailure();
      }}
      referrerPolicy="no-referrer"
      loading="lazy"
      decoding="async"
      className="w-full h-full object-cover"
    />
  );
};

export type UserAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'chat' | 'xl' | '2xl';

interface UserAvatarProps {
  name: string;
  photoURL?: string;
  avatarId?: string;
  size?: UserAvatarSize;
  roundedClass?: string;
  fallbackClassName?: string;
  className?: string;
}

const SIZE_CLASSES: Record<UserAvatarSize, string> = {
  xs: 'w-7 h-7 text-[12px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-[16px]',
  lg: 'w-11 h-11 text-[18px]',
  chat: 'w-[54px] h-[54px] text-[20px]',
  xl: 'w-16 h-16 text-xl',
  '2xl': 'w-20 h-20 text-2xl',
};

/** Initials are a picture of a person, not body text: keep them the size the
 *  circle needs at every Dynamic Type step instead of letting --ts balloon them
 *  out of their own ring. The calc undoes the build's once-per-px multiply. */
const INITIALS_PX: Record<UserAvatarSize, number> = {
  xs: 12,
  sm: 12,
  md: 16,
  lg: 18,
  chat: 20,
  xl: 20,
  '2xl': 24,
};

const ICON_SIZE_CLASSES: Record<UserAvatarSize, string> = {
  xs: 'w-3.5 h-3.5',
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-5 h-5',
  chat: 'w-6 h-6',
  xl: 'w-7 h-7',
  '2xl': 'w-9 h-9',
};

export function renderPresetAvatarIcon(
  iconKey: PresetAvatarOption['iconKey'],
  className: string
): React.ReactNode {
  switch (iconKey) {
    case 'graduation':
      return <GraduationCap className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'atom':
      return <Atom className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'heart-pulse':
      return <HeartPulse className={className} />;
    case 'scale':
      return <Scale className={className} />;
    case 'zap':
      return <Zap className={className} />;
  }
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  photoURL,
  avatarId,
  size = 'md',
  roundedClass = 'rounded-full',
  fallbackClassName,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [photoURL]);

  const cleanPhoto = (photoURL || '').trim();
  const preset = avatarId ? PRESET_AVATARS.find((p) => p.id === avatarId) : undefined;
  const sizeClass = SIZE_CLASSES[size];
  const iconSizeClass = ICON_SIZE_CLASSES[size];
  const resolvedFallback = fallbackClassName ?? avatarGradientClass(name);

  if (cleanPhoto && !imgError) {
    return (
      <div
        className={`relative overflow-hidden shrink-0 ${sizeClass} ${roundedClass} bg-sunken dark:bg-sunken ${className}`}
      >
        <AvatarPhoto
          src={cleanPhoto}
          alt={name || 'GSU Member'}
          onFailure={() => setImgError(true)}
        />
      </div>
    );
  }

  if (preset) {
    return (
      <div
        className={`relative overflow-hidden shrink-0 ${sizeClass} ${roundedClass} bg-gradient-to-br ${preset.gradientClass} text-white flex items-center justify-center shadow-resting ${className}`}
        aria-label={`${name || 'GSU Member'} avatar`}
      >
        {renderPresetAvatarIcon(preset.iconKey, iconSizeClass)}
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden shrink-0 ${sizeClass} ${roundedClass} ${resolvedFallback} font-semibold flex items-center justify-center ${className}`}
      style={{ fontSize: `calc(${INITIALS_PX[size]}px / var(--ts, 1))` }}
    >
      {getInitials(name)}
    </div>
  );
};
