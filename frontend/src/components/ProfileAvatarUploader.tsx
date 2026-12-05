import React, { useEffect, useRef, useState } from 'react';
import { Camera, Trash2, Upload, Building2, X } from 'lucide-react';
import { getAccessibleImageUrl } from '../utils/imageUrl';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

interface ProfileAvatarUploaderProps {
  imageUrl?: string;
  displayName: string;
  variant?: 'customer' | 'retailer';
  onUpload: (file: File) => Promise<void>;
  onRemove: () => Promise<void>;
  onError?: (message: string) => void;
}

const getInitials = (name: string) => {
  const cleaned = name.trim();
  if (!cleaned) return 'W';
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
};

export const ProfileAvatarUploader: React.FC<ProfileAvatarUploaderProps> = ({
  imageUrl,
  displayName,
  variant = 'customer',
  onUpload,
  onRemove,
  onError,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const resolvedRemoteUrl = imageUrl ? getAccessibleImageUrl(imageUrl) : '';
  const activeSrc = previewUrl || (!imgError ? resolvedRemoteUrl : '');

  useEffect(() => {
    setImgError(false);
  }, [imageUrl]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const processFile = async (file?: File) => {
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      onError?.('Choose a JPG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      onError?.('Image exceeds the 5 MB limit. Choose a smaller file.');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setImgError(false);
    setUploading(true);

    try {
      await onUpload(file);
    } catch (err: any) {
      onError?.(err?.response?.data?.message || 'Could not upload the photo. Try again.');
    } finally {
      setUploading(false);
      setPreviewUrl(null);
      URL.revokeObjectURL(objectUrl);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    void processFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (uploading || removing) return;
    const file = e.dataTransfer.files?.[0];
    void processFile(file);
  };

  const handleRemove = async () => {
    if (uploading || removing || !imageUrl) return;
    setRemoving(true);
    try {
      await onRemove();
      setImgError(false);
    } catch (err: any) {
      onError?.(err?.response?.data?.message || 'Could not remove the photo. Try again.');
    } finally {
      setRemoving(false);
    }
  };

  const isBusy = uploading || removing;
  const labelText = variant === 'retailer' ? 'Store logo' : 'Profile photo';

  return (
    <div className="flex flex-col items-start sm:items-center gap-2.5 shrink-0">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleFileChange}
        className="hidden"
        aria-label={`Upload ${labelText.toLowerCase()}`}
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isBusy) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`relative group w-24 h-24 sm:w-28 sm:h-28 rounded-2xl transition-all ${
          dragging ? 'ring-4 ring-[#FFB020] scale-[1.02]' : 'ring-2 ring-[#FFB020]/50'
        }`}
      >
        <div
          onClick={() => {
            if (activeSrc && !isBusy) {
              setLightboxOpen(true);
            } else if (!isBusy) {
              fileInputRef.current?.click();
            }
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (activeSrc && !isBusy) {
                setLightboxOpen(true);
              } else if (!isBusy) {
                fileInputRef.current?.click();
              }
            }
          }}
          title={activeSrc ? `Preview ${labelText.toLowerCase()}` : `Upload ${labelText.toLowerCase()}`}
          className="w-full h-full rounded-2xl bg-[#1D315C] border border-white/15 flex items-center justify-center overflow-hidden cursor-pointer select-none shadow-lg"
        >
          {activeSrc ? (
            <img
              src={activeSrc}
              alt={displayName}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : variant === 'retailer' ? (
            <div className="flex flex-col items-center justify-center text-[#FFB020]">
              <Building2 className="w-9 h-9" />
              <span className="text-[11px] font-bold tracking-wide text-[#FAF3E3]/80 mt-1">
                {getInitials(displayName)}
              </span>
            </div>
          ) : (
            <span className="font-display text-2xl sm:text-3xl font-extrabold text-[#FAF3E3] tracking-tight">
              {getInitials(displayName)}
            </span>
          )}

          {/* Hover upload cue */}
          {!isBusy && (
            <div className="absolute inset-0 bg-[#080F1E]/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 rounded-2xl pointer-events-none">
              <Camera className="w-5 h-5 text-[#FFB020]" />
              <span className="text-[10px] font-semibold text-[#FAF3E3]">
                {activeSrc ? 'View photo' : 'Add photo'}
              </span>
            </div>
          )}

          {/* Busy spinner */}
          {isBusy && (
            <div className="absolute inset-0 bg-[#080F1E]/75 flex flex-col items-center justify-center gap-1.5 rounded-2xl">
              <div className="w-6 h-6 border-2 border-[#FFB020] border-t-transparent rounded-full animate-spin" />
              <span className="text-[10px] font-semibold text-[#FAF3E3]">
                {uploading ? 'Uploading...' : 'Removing...'}
              </span>
            </div>
          )}
        </div>

        {/* Always-reachable camera trigger badge */}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => fileInputRef.current?.click()}
          title={`Change ${labelText.toLowerCase()}`}
          aria-label={`Change ${labelText.toLowerCase()}`}
          className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] border-2 border-[#142344] dark:border-[#091122] shadow-md flex items-center justify-center transition-transform active:scale-95 cursor-pointer disabled:opacity-50"
        >
          <Camera className="w-4 h-4" />
        </button>
      </div>

      {/* Explicit photo action buttons for accessibility & mobile */}
      <div className="flex items-center gap-2 pt-0.5">
        <button
          type="button"
          disabled={isBusy}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FAF3E3] hover:text-[#FFB020] bg-white/10 hover:bg-white/15 border border-white/15 px-2.5 py-1 rounded-lg transition cursor-pointer disabled:opacity-50"
        >
          <Upload className="w-3 h-3" />
          <span>{imageUrl ? 'Change' : 'Upload photo'}</span>
        </button>
        {imageUrl && (
          <button
            type="button"
            disabled={isBusy}
            onClick={handleRemove}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-200 hover:text-rose-100 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/25 px-2 py-1 rounded-lg transition cursor-pointer disabled:opacity-50"
            title={`Remove ${labelText.toLowerCase()}`}
          >
            <Trash2 className="w-3 h-3" />
            <span>Remove</span>
          </button>
        )}
      </div>

      {/* Lightbox preview */}
      {lightboxOpen && activeSrc && (
        <div
          className="fixed inset-0 z-50 bg-[#080F1E]/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-md w-full bg-[#101D38] border border-[#2C4375] rounded-3xl p-4 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-sm font-bold text-[#FAF3E3] truncate pr-2">
                {displayName}
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="p-1.5 rounded-xl text-[#B8C4DC] hover:text-white hover:bg-white/10 transition cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-square w-full rounded-2xl overflow-hidden bg-[#080F1E] border border-white/10">
              <img src={activeSrc} alt={displayName} className="w-full h-full object-cover" />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] transition cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Replace photo</span>
              </button>
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setLightboxOpen(false);
                    void handleRemove();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30 transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
