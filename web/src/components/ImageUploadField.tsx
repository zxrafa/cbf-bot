import React, { useId, useRef, useState } from 'react';
import { Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { useI18n } from '../i18n';
import { type ImageUploadKind, processUploadedImage } from '../utils/imageProcessor';

interface ImageUploadFieldProps {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  kind: ImageUploadKind;
  hint?: string;
  previewAspect?: 'square' | 'wide';
  fallbackPreviewUrl?: string;
}

export function ImageUploadField({
  label,
  value,
  onChange,
  kind,
  hint,
  previewAspect = 'square',
  fallbackPreviewUrl,
}: ImageUploadFieldProps) {
  const { t } = useI18n();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setProcessing(true);
    setErrorMsg(null);
    try {
      const processed = await processUploadedImage(file, kind);
      onChange(processed);
    } catch (err) {
      const code = err instanceof Error ? err.message : 'UPLOAD_ERROR';
      if (code === 'INVALID_MIME') {
        setErrorMsg(t.common.uploadInvalidMime);
      } else if (code === 'FILE_TOO_LARGE') {
        setErrorMsg(t.common.uploadTooLarge);
      } else if (code === 'INVALID_SVG') {
        setErrorMsg(t.common.uploadInvalidSvg);
      } else {
        setErrorMsg(t.common.uploadError);
      }
    } finally {
      setProcessing(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const previewSrc = value || fallbackPreviewUrl || null;

  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className="block text-xs font-medium text-[#B4C0D4]">
        {label}
      </label>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10">
        <div
          className={`${
            previewAspect === 'wide' ? 'w-full sm:w-44 h-24' : 'w-20 h-20'
          } shrink-0 rounded-lg bg-[#060A12] border border-[#F8FAFC]/10 overflow-hidden flex items-center justify-center`}
        >
          {previewSrc ? (
            <img
              src={previewSrc}
              alt={label}
              referrerPolicy="no-referrer"
              className={
                kind === 'crest' || kind === 'logo'
                  ? 'w-full h-full object-contain p-2'
                  : 'w-full h-full object-cover'
              }
            />
          ) : (
            <ImageIcon className="w-6 h-6 text-[#7A89A3]" aria-hidden="true" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleFileChange}
              className="sr-only"
            />
            <button
              type="button"
              disabled={processing}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-full bg-[#17243D] text-[#F8FAFC] border border-[#F8FAFC]/15 hover:border-[#FACC15]/60 transition-colors min-h-[40px] whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              {value ? t.common.replace : t.common.upload}
            </button>

            {value && (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  onChange(null);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-full bg-transparent text-[#B4C0D4] border border-[#F8FAFC]/10 hover:text-rose-400 hover:border-rose-400/40 transition-colors min-h-[40px] whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                {t.common.remove}
              </button>
            )}
          </div>

          <p className="text-xs text-[#7A89A3]">{hint ?? t.common.uploadHint}</p>
          {errorMsg && (
            <p role="alert" className="text-xs text-rose-400 font-medium">
              {errorMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
