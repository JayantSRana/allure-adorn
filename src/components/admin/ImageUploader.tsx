'use client';

import { useId, useState } from 'react';
import {
  Upload,
  Camera,
  Images,
  Trash2,
  Star,
  Sparkles,
  Link2,
  Loader2,
  X,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import SafeImage from '@/components/ui/SafeImage';
import { cn } from '@/lib/utils';

/**
 * Compresses and resizes a photo on the client (max 1400px) so even 15MB
 * iPhone/Android camera photos upload in under a second and persist cleanly in Redis.
 * Falls back to raw FormData upload if browser canvas cannot decode the format (e.g. raw HEIC).
 */
export async function uploadOptimizedFile(
  file: File,
): Promise<{ ok: boolean; path?: string; error?: string }> {
  // Attempt smart client-side canvas compression first
  try {
    const compressedDataUrl = await compressImageToDataUrl(file, 1400, 0.85);
    if (compressedDataUrl) {
      const res = await fetch('/api/admin/products/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataUrl: compressedDataUrl,
          filename: file.name,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.path) {
        return { ok: true, path: data.path };
      }
    }
  } catch {
    // Fall back to multipart upload below
  }

  // Fallback: direct multipart FormData upload
  try {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/admin/products/upload', {
      method: 'POST',
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.path) {
      return { ok: true, path: data.path };
    }
    return { ok: false, error: data.error || 'Upload failed. Please try another photo.' };
  } catch {
    return { ok: false, error: 'Network error while uploading photo.' };
  }
}

function compressImageToDataUrl(
  file: File,
  maxDim = 1400,
  quality = 0.85,
): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(null);
      return;
    }
    // Skip GIFs so animations stay intact
    if (file.type === 'image/gif') {
      resolve(null);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      try {
        let { width, height } = img;
        if (!width || !height) {
          URL.revokeObjectURL(objectUrl);
          resolve(null);
          return;
        }
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(null);
          return;
        }
        // Preserve transparency for PNG, fill ivory for JPEG
        const outputMime = file.type === 'image/png' ? 'image/png' : 'image/webp';
        ctx.drawImage(img, 0, 0, width, height);
        let dataUrl = canvas.toDataURL(outputMime, quality);
        // Safari fallback if image/webp is unsupported on older iOS
        if (!dataUrl.startsWith(`data:${outputMime}`)) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.src = objectUrl;
  });
}

/* ============================================================================
 *  Studio Media Library Modal (Browse uploaded + curated photos in 1 tap)
 * ============================================================================ */

function StudioLibraryModal({
  onSelect,
  onClose,
}: {
  onSelect: (url: string) => void;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'uploaded' | 'products' | 'editorial'>('products');
  const [media, setMedia] = useState<{
    uploaded: string[];
    products: string[];
    editorial: string[];
  }>({ uploaded: [], products: [], editorial: [] });

  useState(() => {
    fetch('/api/admin/products/upload')
      .then((r) => r.json())
      .then((d) => {
        const next = {
          uploaded: Array.isArray(d.uploaded) ? d.uploaded : [],
          products: Array.isArray(d.products) ? d.products : [],
          editorial: Array.isArray(d.editorial) ? d.editorial : [],
        };
        setMedia(next);
        if (next.uploaded.length > 0) setTab('uploaded');
        else if (next.products.length > 0) setTab('products');
        else setTab('editorial');
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  });

  const currentList = media[tab] || [];

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-t-2xl bg-brand-ivory shadow-2xl sm:rounded-xl">
        <div className="flex items-center justify-between border-b border-brand-champagne px-5 py-4">
          <div>
            <h3 className="font-serif text-xl text-brand-charcoal">Studio Photo Library</h3>
            <p className="text-xs text-brand-charcoal/55">Tap any photo to select it instantly</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-brand-charcoal/60 hover:bg-brand-champagne/50 hover:text-brand-charcoal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto border-b border-brand-champagne px-5 py-3">
          {(
            [
              ['uploaded', `Uploaded (${media.uploaded.length})`],
              ['products', `Product Catalogue (${media.products.length})`],
              ['editorial', `Editorial Shoots (${media.editorial.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                'shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition',
                tab === key
                  ? 'bg-brand-burgundy text-white'
                  : 'bg-white text-brand-charcoal/70 hover:bg-brand-champagne/60',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-sm text-brand-charcoal/50">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-brand-burgundy" />
              Loading photos…
            </div>
          ) : currentList.length === 0 ? (
            <p className="py-16 text-center text-sm text-brand-charcoal/50">
              No photos in this tab yet. Upload a new photo from your phone or computer!
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {currentList.map((url) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => {
                    onSelect(url);
                    onClose();
                  }}
                  className="group relative aspect-square overflow-hidden rounded-lg border border-brand-champagne bg-brand-champagne transition hover:border-brand-burgundy hover:ring-2 hover:ring-brand-burgundy/30"
                >
                  <SafeImage
                    src={url}
                    alt="Studio asset"
                    fill
                    sizes="160px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 *  SingleImageUploader — Effortless 1-Tap Photo Uploader for Banners/Cards
 * ============================================================================ */

export function SingleImageUploader({
  value,
  onChange,
  label = 'Photo',
  aspect = 'landscape',
  compact = false,
}: {
  value?: string;
  onChange: (url: string) => void;
  label?: string;
  aspect?: 'portrait' | 'landscape' | 'square';
  compact?: boolean;
}) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [showUrl, setShowUrl] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    const res = await uploadOptimizedFile(file);
    setUploading(false);
    if (res.ok && res.path) {
      onChange(res.path);
    } else {
      setError(res.error || 'Could not upload photo.');
    }
  };

  const aspectCls =
    aspect === 'portrait'
      ? 'aspect-[4/5]'
      : aspect === 'square'
        ? 'aspect-square'
        : 'aspect-[16/9]';

  return (
    <div className="space-y-2">
      {label ? (
        <label className="block text-xs font-medium text-brand-charcoal/80">{label}</label>
      ) : null}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          'relative overflow-hidden rounded-lg border-2 border-dashed bg-white transition',
          dragOver ? 'border-brand-burgundy bg-brand-champagne/30' : 'border-brand-champagne',
          compact ? 'p-2.5' : 'p-3',
        )}
      >
        <div className={cn('flex gap-3', compact ? 'items-center' : 'flex-col sm:flex-row sm:items-center')}>
          {/* Thumbnail */}
          <div
            className={cn(
              'relative shrink-0 overflow-hidden rounded-md bg-brand-champagne',
              compact ? 'h-16 w-16' : cn('w-full sm:w-32', aspectCls),
            )}
          >
            {value ? (
              <SafeImage src={value} alt={label} fill sizes="160px" className="object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs text-brand-charcoal/40">
                No photo
              </div>
            )}
            {uploading ? (
              <div className="absolute inset-0 flex items-center justify-center bg-brand-charcoal/60 text-white">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : null}
          </div>

          {/* Actions */}
          <div className="flex flex-1 flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              <label
                htmlFor={inputId}
                className={cn(
                  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-md bg-brand-burgundy px-3.5 py-2 text-xs font-medium tracking-wide text-white shadow-xs transition hover:bg-brand-charcoal active:scale-[0.99]',
                  uploading && 'pointer-events-none opacity-60',
                )}
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading…
                  </>
                ) : (
                  <>
                    <Camera className="h-3.5 w-3.5" /> Upload / Camera
                  </>
                )}
                <input
                  id={inputId}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => {
                    handleFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() => setShowLibrary(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-brand-champagne bg-brand-ivory/70 px-3 py-2 text-xs font-medium text-brand-charcoal transition hover:border-brand-gold"
              >
                <Images className="h-3.5 w-3.5 text-brand-gold" /> Library
              </button>

              <button
                type="button"
                onClick={() => setShowUrl((s) => !s)}
                className="inline-flex items-center gap-1 rounded-md border border-brand-champagne px-2.5 py-2 text-xs text-brand-charcoal/65 hover:border-brand-charcoal"
                title="Paste image URL"
              >
                <Link2 className="h-3.5 w-3.5" />
              </button>
            </div>

            {!compact ? (
              <p className="text-[11px] text-brand-charcoal/50">
                Works with phone camera, photo gallery, or drag &amp; drop (auto-optimized).
              </p>
            ) : null}

            {showUrl ? (
              <input
                type="text"
                value={value || ''}
                onChange={(e) => onChange(e.target.value)}
                placeholder="Paste image URL or /editorial/..."
                className="w-full rounded border border-brand-champagne bg-brand-ivory/40 px-2.5 py-1.5 text-xs outline-none focus:border-brand-burgundy"
              />
            ) : null}

            {error ? (
              <p className="flex items-center gap-1 text-xs text-red-600">
                <AlertCircle className="h-3.5 w-3.5" /> {error}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {showLibrary ? (
        <StudioLibraryModal
          onSelect={(url) => onChange(url)}
          onClose={() => setShowLibrary(false)}
        />
      ) : null}
    </div>
  );
}

/* ============================================================================
 *  GalleryImageUploader — Multi-Photo Product Gallery (Cover + Hover + Reorder)
 * ============================================================================ */

export function GalleryImageUploader({
  images,
  hoverImage,
  onChange,
}: {
  images: string[];
  hoverImage?: string;
  onChange: (nextImages: string[], nextHover?: string) => void;
}) {
  const inputId = useId();
  const [uploadingCount, setUploadingCount] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const cleanImages = (Array.isArray(images) ? images : []).filter(
    (s) => typeof s === 'string' && s.trim().length > 1,
  );

  const handleMultipleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    const files = Array.from(fileList);
    setUploadingCount(files.length);

    const uploadedUrls: string[] = [];
    let lastErr: string | null = null;

    for (const file of files) {
      const res = await uploadOptimizedFile(file);
      if (res.ok && res.path) {
        uploadedUrls.push(res.path);
      } else {
        lastErr = res.error || 'One or more photos failed to upload.';
      }
      setUploadingCount((c) => Math.max(0, c - 1));
    }

    if (uploadedUrls.length > 0) {
      const combined = [...cleanImages, ...uploadedUrls];
      const nextHover = hoverImage || (combined.length > 1 ? combined[1] : undefined);
      onChange(combined, nextHover);
      setSuccessMsg(`Added ${uploadedUrls.length} photo${uploadedUrls.length > 1 ? 's' : ''}!`);
      setTimeout(() => setSuccessMsg(null), 2500);
    }
    if (lastErr) setError(lastErr);
  };

  const makeCover = (idx: number) => {
    if (idx === 0) return;
    const next = [...cleanImages];
    const [picked] = next.splice(idx, 1);
    next.unshift(picked);
    onChange(next, hoverImage);
  };

  const movePhoto = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= cleanImages.length) return;
    const next = [...cleanImages];
    const [picked] = next.splice(idx, 1);
    next.splice(target, 0, picked);
    onChange(next, hoverImage);
  };

  const removePhoto = (idx: number) => {
    const removed = cleanImages[idx];
    const next = cleanImages.filter((_, i) => i !== idx);
    const nextHover = hoverImage === removed ? next[1] : hoverImage;
    onChange(next, nextHover);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-brand-charcoal">
            Product Photos ({cleanImages.length})
          </label>
          <p className="text-xs text-brand-charcoal/55">
            First photo is the main cover. Tap + to upload from phone camera or gallery.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowLibrary(true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-brand-champagne bg-white px-3 py-1.5 text-xs font-medium text-brand-charcoal hover:border-brand-gold"
        >
          <Images className="h-3.5 w-3.5 text-brand-gold" /> Choose from Studio Library
        </button>
      </div>

      {/* Dropzone / Tap-to-upload Bar */}
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleMultipleFiles(e.dataTransfer.files);
        }}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition active:scale-[0.99]',
          dragOver
            ? 'border-brand-burgundy bg-brand-burgundy/5'
            : 'border-brand-gold/60 bg-white hover:border-brand-burgundy hover:bg-brand-champagne/20',
          uploadingCount > 0 && 'pointer-events-none opacity-70',
        )}
      >
        {uploadingCount > 0 ? (
          <>
            <Loader2 className="h-7 w-7 animate-spin text-brand-burgundy" />
            <span className="text-sm font-medium text-brand-burgundy">
              Optimizing &amp; uploading {uploadingCount} photo{uploadingCount > 1 ? 's' : ''}…
            </span>
          </>
        ) : (
          <>
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-burgundy/10 text-brand-burgundy">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <span className="text-sm font-semibold text-brand-burgundy">
                Tap to Upload Photos or Take Picture
              </span>
              <p className="mt-0.5 text-xs text-brand-charcoal/50">
                Select multiple photos at once · Auto-compressed for fast loading
              </p>
            </div>
          </>
        )}
        <input
          id={inputId}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          disabled={uploadingCount > 0}
          onChange={(e) => {
            handleMultipleFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </label>

      {successMsg ? (
        <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4" /> {successMsg}
        </p>
      ) : null}

      {error ? (
        <p className="flex items-center gap-1.5 text-xs font-medium text-red-600">
          <AlertCircle className="h-4 w-4" /> {error}
        </p>
      ) : null}

      {/* Visual Photo Grid */}
      {cleanImages.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {cleanImages.map((url, idx) => {
            const isCover = idx === 0;
            const isHover = hoverImage === url;
            return (
              <div
                key={`${url}-${idx}`}
                className={cn(
                  'group relative overflow-hidden rounded-lg border bg-white shadow-xs',
                  isCover ? 'border-brand-burgundy ring-2 ring-brand-burgundy/20' : 'border-brand-champagne',
                )}
              >
                <div className="relative aspect-[4/5] w-full bg-brand-champagne">
                  <SafeImage src={url} alt={`Product photo ${idx + 1}`} fill sizes="200px" className="object-cover" />
                  <div className="absolute left-2 top-2 flex flex-col gap-1">
                    {isCover ? (
                      <span className="rounded bg-brand-burgundy px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white shadow">
                        Cover
                      </span>
                    ) : null}
                    {isHover ? (
                      <span className="rounded bg-brand-gold px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white shadow">
                        2nd View
                      </span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => removePhoto(idx)}
                    aria-label="Remove photo"
                    className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-red-600 shadow transition hover:bg-red-600 hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Easy mobile touch controls underneath each photo */}
                <div className="flex items-center justify-between gap-1 border-t border-brand-champagne/70 bg-brand-ivory/60 px-2 py-1.5 text-[11px]">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => movePhoto(idx, -1)}
                      className="rounded p-1 text-brand-charcoal/70 hover:bg-brand-champagne disabled:opacity-25"
                      title="Move earlier"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === cleanImages.length - 1}
                      onClick={() => movePhoto(idx, 1)}
                      className="rounded p-1 text-brand-charcoal/70 hover:bg-brand-champagne disabled:opacity-25"
                      title="Move later"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {!isCover ? (
                    <button
                      type="button"
                      onClick={() => makeCover(idx)}
                      className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 font-medium text-brand-burgundy shadow-2xs hover:bg-brand-burgundy hover:text-white"
                    >
                      <Star className="h-3 w-3" /> Make Cover
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-brand-charcoal/55">
                      <Sparkles className="h-3 w-3 text-brand-gold" /> Main Photo
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {showLibrary ? (
        <StudioLibraryModal
          onSelect={(url) => {
            const combined = [...cleanImages, url];
            onChange(combined, hoverImage || combined[1]);
          }}
          onClose={() => setShowLibrary(false)}
        />
      ) : null}
    </div>
  );
}
