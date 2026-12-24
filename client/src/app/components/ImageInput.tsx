'use client';

import { type ChangeEvent, useId, useState } from 'react';
import Image from 'next/image';
import { fileToImageDataUrl, isImageDataUrl } from '@/app/lib/image-utils';
import ProfileAvatar from './ProfileAvatar';

type ImageSourceMode = 'url' | 'upload';

function isPreviewableImageSource(value: string) {
  return (
    value.startsWith('/') ||
    value.startsWith('data:image/') ||
    /^https?:\/\//i.test(value)
  );
}

interface ImageInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
  helperText?: string;
  className?: string;
  previewShape?: 'rectangle' | 'circle';
  fallbackName?: string;
}

export default function ImageInput({
  label,
  value,
  onChange,
  required = false,
  placeholder = 'https://example.com/image.jpg',
  helperText,
  className = '',
  previewShape = 'rectangle',
  fallbackName = 'User',
}: ImageInputProps) {
  const inputId = useId();
  const [mode, setMode] = useState<ImageSourceMode>(() =>
    isImageDataUrl(value) ? 'upload' : 'url',
  );
  const [trackedValue, setTrackedValue] = useState(value);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const uploading = isImageDataUrl(value);

  // Keep the selected source tab in sync when an existing image loads
  // asynchronously (for example, a saved profile or package image).
  if (value !== trackedValue) {
    setTrackedValue(value);
    if (isImageDataUrl(value)) {
      setMode('upload');
    } else if (!value) {
      setMode('url');
    }
  }

  const switchMode = (nextMode: ImageSourceMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleUrlChange = (event: ChangeEvent<HTMLInputElement>) => {
    setMode('url');
    setError('');
    onChange(event.target.value);
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) return;

    setProcessing(true);
    setError('');

    try {
      const dataUrl = await fileToImageDataUrl(file);
      setMode('upload');
      onChange(dataUrl);
    } catch (fileError) {
      setError(
        fileError instanceof Error ? fileError.message : 'Could not read the selected image.',
      );
    } finally {
      setProcessing(false);
    }
  };

  const clearImage = () => {
    setError('');
    setMode('url');
    onChange('');
  };

  return (
    <div className={`min-w-0 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-gray-700">
          {label}
          {required && <span className="text-red-500"> *</span>}
        </span>
        {value && (
          <button
            type="button"
            onClick={clearImage}
            disabled={processing}
            className="shrink-0 text-xs font-semibold text-red-600 transition-colors hover:text-red-700 disabled:opacity-50"
          >
            Remove image
          </button>
        )}
      </div>

      <div
        role="group"
        aria-label={`${label} source`}
        className="mt-1.5 inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1"
      >
        <button
          type="button"
          aria-pressed={mode === 'url'}
          onClick={() => switchMode('url')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            mode === 'url'
              ? 'bg-white text-orange-700 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Image URL
        </button>
        <button
          type="button"
          aria-pressed={mode === 'upload'}
          onClick={() => switchMode('upload')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            mode === 'upload'
              ? 'bg-white text-orange-700 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Local computer
        </button>
      </div>

      {mode === 'url' ? (
        <div className="mt-2">
          <input
            type="url"
            value={uploading ? '' : value}
            onChange={handleUrlChange}
            placeholder={placeholder}
            required={required && !uploading}
            aria-label={`${label} URL`}
            className="input"
          />
          {uploading && (
            <p className="mt-1.5 text-xs text-gray-500">
              A local image is selected. Paste a URL above to replace it.
            </p>
          )}
        </div>
      ) : (
        <div className="mt-2">
          <input
            id={inputId}
            type="file"
            accept="image/*"
            onChange={(event) => void handleFileChange(event)}
            disabled={processing}
            className="sr-only"
          />
          <label
            htmlFor={inputId}
            aria-disabled={processing}
            className={`btn btn-secondary btn-sm cursor-pointer ${
              processing ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            {processing ? 'Processing image...' : uploading ? 'Choose another image' : 'Choose image from computer'}
          </label>
          <p className="mt-1.5 text-xs text-gray-500">
            JPG, PNG, WebP, or GIF from your device. Large images are resized automatically.
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      {helperText && !error && <p className="mt-1.5 text-xs text-gray-500">{helperText}</p>}

      {previewShape === 'circle' ? (
        <div className="mt-3 justify-self-start">
          <ProfileAvatar name={fallbackName} image={value || null} size="lg" />
        </div>
      ) : (
        value &&
        isPreviewableImageSource(value) && (
          <div className="mt-3 flex min-h-48 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50 p-2">
            <Image
              src={value}
              alt={`${label} preview`}
              width={640}
              height={256}
              sizes="(max-width: 640px) 100vw, 640px"
              className="h-auto max-h-64 w-full object-contain"
            />
          </div>
        )
      )}
    </div>
  );
}
