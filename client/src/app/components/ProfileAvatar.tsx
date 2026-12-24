'use client';

import { useState } from 'react';
import Image from 'next/image';

interface ProfileAvatarProps {
  name?: string | null;
  image?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'h-9 w-9',
  md: 'h-10 w-10',
  lg: 'h-40 w-40 sm:h-48 sm:w-48',
};

const SIZE_PIXELS = {
  sm: 36,
  md: 40,
  lg: 192,
};

function isRenderableImageSource(value: string) {
  return (
    value.startsWith('/') ||
    value.startsWith('data:image/') ||
    /^https?:\/\//i.test(value)
  );
}

function getInitials(name?: string | null) {
  const initials = (name ?? '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return initials || 'U';
}

export default function ProfileAvatar({
  name,
  image,
  size = 'sm',
  className = '',
}: ProfileAvatarProps) {
  const normalizedImage = image?.trim() || '';
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const hasImage =
    Boolean(normalizedImage) &&
    isRenderableImageSource(normalizedImage) &&
    failedSrc !== normalizedImage;

  const sizeClass = SIZE_CLASSES[size];
  const pixelSize = SIZE_PIXELS[size];

  if (hasImage) {
    return (
      <Image
        src={normalizedImage}
        alt=""
        width={pixelSize}
        height={pixelSize}
        sizes={`${pixelSize}px`}
        className={`${sizeClass} block aspect-square shrink-0 overflow-hidden rounded-full border-2 border-white object-cover object-center shadow-md ${className}`}
        style={{ objectFit: 'cover', objectPosition: 'center' }}
        onError={() => setFailedSrc(normalizedImage)}
        referrerPolicy="no-referrer"
      />
    );
  }

  return (
    <span
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-orange-100 to-amber-100 text-sm font-bold text-orange-700 shadow-md ${className}`}
      aria-label={`${name?.trim() || 'User'} profile`}
    >
      {getInitials(name)}
    </span>
  );
}
