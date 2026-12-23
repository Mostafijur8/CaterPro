'use client';

import { useEffect, useState } from 'react';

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
  const [imageFailed, setImageFailed] = useState(false);
  const hasImage = Boolean(image?.trim()) && !imageFailed;

  useEffect(() => setImageFailed(false), [image]);

  const sizeClass = SIZE_CLASSES[size];

  if (hasImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image!.trim()}
        alt=""
        className={`${sizeClass} block aspect-square shrink-0 overflow-hidden rounded-full border-2 border-white object-cover object-center shadow-md ${className}`}
        style={{ objectFit: 'cover', objectPosition: 'center' }}
        onError={() => setImageFailed(true)}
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
