import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { isSupabaseConfigured, uploadProductImage } from '../../lib/supabase';

const MAX_IMAGES = 8;

interface ImageUploaderProps {
  productId: string;
  images: readonly string[];
  onChange: (images: string[]) => void;
  /** Called once after at least one real photo was uploaded in a batch. */
  onUploaded: () => void;
}

export function ImageUploader({ productId, images, onChange, onUploaded }: ImageUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [pathInput, setPathInput] = useState('');

  const remaining = MAX_IMAGES - images.length;

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    const accepted = files.slice(0, Math.max(remaining, 0));
    const skipped = files.length - accepted.length;

    setIsUploading(true);
    setError('');

    const next = [...images];
    const problems: string[] = [];

    for (const file of accepted) {
      const result = await uploadProductImage(file, productId);
      if (result.ok) {
        next.push(result.url);
      } else {
        problems.push(`${file.name}: ${result.message}`);
      }
    }

    if (skipped > 0) {
      problems.push(`A product can have ${MAX_IMAGES} photos at most. ${skipped} not added.`);
    }

    if (next.length > images.length) {
      onChange(next);
      onUploaded();
    }
    setError(problems.join(' '));
    setIsUploading(false);
  };

  const handleAddPath = () => {
    const value = pathInput.trim();
    if (value.length === 0) return;

    if (!/^(\/|https:\/\/)/.test(value)) {
      setError('Enter a path starting with / or a full https:// address.');
      return;
    }
    if (images.includes(value)) {
      setError('That image is already added.');
      return;
    }
    if (remaining <= 0) {
      setError(`A product can have ${MAX_IMAGES} photos at most.`);
      return;
    }

    onChange([...images, value]);
    setPathInput('');
    setError('');
  };

  const makePrimary = (index: number) => {
    const chosen = images[index];
    if (chosen === undefined) return;
    onChange([chosen, ...images.filter((_, position) => position !== index)]);
  };

  const removeAt = (index: number) => {
    onChange(images.filter((_, position) => position !== index));
  };

  return (
    <div className="space-y-3">
      {images.length === 0 ? (
        <p className="rounded-lg border border-dashed border-neutral-300 px-4 py-6 text-center text-sm text-neutral-500">
          No photos yet.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((url, index) => (
            <li key={url} className="space-y-1.5">
              <div className="flex aspect-square items-center justify-center rounded-lg border border-neutral-200 bg-neutral-100 p-1">
                <img src={url} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
              </div>
              <div className="flex items-center justify-between gap-1 text-xs">
                {index === 0 ? (
                  <span className="font-medium text-neutral-900">Main photo</span>
                ) : (
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => makePrimary(index)}
                    className="text-neutral-700 underline underline-offset-2 hover:text-neutral-900 disabled:opacity-40"
                  >
                    Make main
                  </button>
                )}
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => removeAt(index)}
                  className="text-neutral-700 underline underline-offset-2 hover:text-red-700 disabled:opacity-40"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-2 rounded-lg border border-neutral-200 p-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/webp,image/jpeg"
          multiple
          onChange={(event) => void handleFiles(event)}
          className="hidden"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isUploading || !isSupabaseConfigured || remaining <= 0}
            onClick={() => fileInputRef.current?.click()}
            className="rounded-lg bg-neutral-900 px-3.5 py-2 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isUploading ? 'Uploading...' : 'Upload photos'}
          </button>
          <span className="text-xs text-neutral-500">
            {isSupabaseConfigured
              ? 'PNG, WebP or JPEG, up to 5 MB each.'
              : 'Uploading needs the cloud connection. You can still add an image path below.'}
          </span>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={pathInput}
            onChange={(event) => {
              setPathInput(event.target.value);
              setError('');
            }}
            placeholder="Or an image path, e.g. /assets/products/item.webp"
            aria-label="Image path or address"
            className="min-w-0 flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
          />
          <button
            type="button"
            disabled={isUploading || pathInput.trim().length === 0}
            onClick={handleAddPath}
            className="rounded-lg border border-neutral-300 px-3.5 py-2 text-sm text-neutral-900 hover:border-neutral-900 disabled:opacity-40"
          >
            Add
          </button>
        </div>
      </div>

      <p role="alert" aria-live="polite" className="min-h-5 text-sm text-red-700">
        {error}
      </p>
    </div>
  );
}