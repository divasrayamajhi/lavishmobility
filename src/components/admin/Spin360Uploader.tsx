import React, { useRef, useState } from 'react';
import { ArrowDownAZ, ChevronLeft, ChevronRight, Trash2, Upload } from 'lucide-react';
import { uploadCmsMedia } from '../../lib/cmsService';
import { Spin360Frame, VehicleColor } from '../../types/cms';
import { VehicleImage } from '../KiaLogo';
import { sortFramesByFilename, Vehicle360Viewer } from '../Vehicle360Viewer';

interface Spin360UploaderProps {
  vehicleName: string;
  fallbackImageUrl: string;
  defaultFrames: Spin360Frame[];
  colors: VehicleColor[];
  rows: number;
  reverseDirection: boolean;
  onChangeDefaultFrames: (frames: Spin360Frame[]) => void;
  onChangeColorFrames: (colorIdx: number, frames: Spin360Frame[]) => void;
  onChangeRows: (rows: number) => void;
  onChangeReverseDirection: (reverse: boolean) => void;
}

const naturalFileSort = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export function Spin360Uploader({
  vehicleName,
  fallbackImageUrl,
  defaultFrames,
  colors,
  rows,
  reverseDirection,
  onChangeDefaultFrames,
  onChangeColorFrames,
  onChangeRows,
  onChangeReverseDirection,
}: Spin360UploaderProps) {
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const appendInputRef = useRef<HTMLInputElement | null>(null);

  // -1 = Default vehicle sequence, >= 0 = specific color index
  const [targetColorIdx, setTargetColorIdx] = useState<number>(-1);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number }>({ done: 0, total: 0 });
  const [error, setError] = useState('');

  const safeTargetIdx =
    targetColorIdx >= 0 && targetColorIdx < colors.length ? targetColorIdx : -1;

  const activeFrames: Spin360Frame[] =
    safeTargetIdx === -1
      ? defaultFrames
      : colors[safeTargetIdx]?.spin360Frames || [];

  const setActiveFrames = (next: Spin360Frame[]) => {
    if (safeTargetIdx === -1) {
      onChangeDefaultFrames(next);
    } else {
      onChangeColorFrames(safeTargetIdx, next);
    }
  };

  const handleBatchUpload = async (fileList: FileList | null, mode: 'replace' | 'append') => {
    if (!fileList || fileList.length === 0) return;
    setError('');

    const imageFiles = Array.from(fileList)
      .filter((f) => f.type.startsWith('image/'))
      .sort((a, b) => naturalFileSort.compare(a.name, b.name));

    if (imageFiles.length === 0) {
      setError('Please select valid image files (PNG, JPG, or WebP).');
      return;
    }

    const existingCount = mode === 'append' ? activeFrames.length : 0;
    const allowedCount = Math.max(0, 144 - existingCount);
    const filesToUpload = imageFiles.slice(0, allowedCount);

    if (filesToUpload.length === 0) {
      setError('Maximum 144 frames per 360° sequence reached.');
      return;
    }

    setUploading(true);
    setProgress({ done: 0, total: filesToUpload.length });

    try {
      const uploadedFrames: Spin360Frame[] = new Array(filesToUpload.length);
      let completed = 0;

      // Upload in parallel batches of 4 to stay fast and responsive
      const concurrency = 4;
      for (let start = 0; start < filesToUpload.length; start += concurrency) {
        const batch = filesToUpload.slice(start, start + concurrency);
        await Promise.all(
          batch.map(async (file, offset) => {
            const idx = start + offset;
            const res = await uploadCmsMedia(file, 'vehicle_3d');
            uploadedFrames[idx] = {
              url: res.mediaRef,
              fileName: file.name,
            };
            completed += 1;
            setProgress({ done: completed, total: filesToUpload.length });
          }),
        );
      }

      const validUploaded = uploadedFrames.filter(Boolean);
      const merged =
        mode === 'append'
          ? sortFramesByFilename([...activeFrames, ...validUploaded])
          : validUploaded;

      setActiveFrames(merged);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload some 360° frames.');
    } finally {
      setUploading(false);
    }
  };

  const moveFrame = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= activeFrames.length) return;
    const copy = [...activeFrames];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    setActiveFrames(copy);
  };

  const removeFrame = (index: number) => {
    setActiveFrames(activeFrames.filter((_, i) => i !== index));
  };

  return (
    <div className="p-4 sm:p-5 bg-[#05141F] text-white border border-slate-800 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">
            Exterior 360° Image Sequence
          </h3>
          <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
            Upload multiple numbered exterior photos at once (for example <code className="font-mono text-white">01.png</code> through <code className="font-mono text-white">36.png</code>). Frames are automatically sorted by number and converted into a smooth interactive 360° view that turns in any direction.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center self-start border border-white/20 bg-white/10 px-2.5 py-1 font-mono text-[11px] text-white">
          {activeFrames.length} {activeFrames.length === 1 ? 'frame' : 'frames'}
        </span>
      </div>

      {/* Sequence Target Selector: Default (All Colors) or Individual Paint Color */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setTargetColorIdx(-1)}
          className={`inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold transition ${
            safeTargetIdx === -1
              ? 'bg-white text-[#05141F]'
              : 'bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white'
          }`}
        >
          <span>Default Exterior</span>
          <span className="font-mono text-[10px] opacity-75">({defaultFrames.length})</span>
        </button>

        {colors.map((c, idx) => {
          const count = c.spin360Frames?.length || 0;
          const active = safeTargetIdx === idx;
          return (
            <button
              key={`${c.name}-${idx}`}
              type="button"
              onClick={() => setTargetColorIdx(idx)}
              className={`inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold transition ${
                active
                  ? 'bg-white text-[#05141F]'
                  : 'bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full border border-slate-400 shrink-0"
                style={{ backgroundColor: c.hex }}
              />
              <span className="max-w-[120px] truncate">{c.name || `Color ${idx + 1}`}</span>
              {count > 0 && <span className="font-mono text-[10px] opacity-75">({count})</span>}
            </button>
          );
        })}
      </div>

      {/* White Workspace Card */}
      <div className="bg-white p-3.5 sm:p-4 text-[#05141F] space-y-4">
        {/* Hidden Multi-File Inputs */}
        <input
          ref={replaceInputRef}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const files = e.target.files;
            void handleBatchUpload(files, 'replace');
            e.target.value = '';
          }}
          className="hidden"
        />
        <input
          ref={appendInputRef}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const files = e.target.files;
            void handleBatchUpload(files, 'append');
            e.target.value = '';
          }}
          className="hidden"
        />

        {/* Upload Actions & Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => replaceInputRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 bg-[#05141F] px-3.5 text-xs font-semibold text-white transition hover:bg-[#BB162B] disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5" />
              {uploading
                ? `Uploading ${progress.done} / ${progress.total}...`
                : activeFrames.length > 0
                  ? 'Replace 360° Images'
                  : 'Upload Numbered 360° Images'}
            </button>

            {activeFrames.length > 0 && (
              <>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => appendInputRef.current?.click()}
                  className="inline-flex h-9 items-center gap-1.5 border border-slate-300 bg-white px-3 text-xs font-semibold text-[#05141F] hover:border-[#05141F] disabled:opacity-60"
                >
                  + Add More
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => setActiveFrames(sortFramesByFilename(activeFrames))}
                  title="Sort frames naturally by filename number (1, 2, 3... 10, 11)"
                  className="inline-flex h-9 items-center gap-1.5 border border-slate-300 bg-white px-3 text-xs font-medium text-[#37434D] hover:border-[#05141F] hover:text-[#05141F]"
                >
                  <ArrowDownAZ className="h-3.5 w-3.5" />
                  Sort by Number
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => setActiveFrames([])}
                  className="inline-flex h-9 items-center gap-1 border border-red-200 bg-red-50 px-3 text-xs font-medium text-[#BB162B] hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-1.5 font-medium text-[#37434D]">
              <span>Elevation Rows:</span>
              <input
                type="number"
                min={1}
                max={12}
                value={rows}
                onChange={(e) =>
                  onChangeRows(Math.max(1, Math.min(12, Number(e.target.value) || 1)))
                }
                title="Keep 1 for standard 360° ring, or set 2+ if you uploaded multi-row dome images"
                className="h-8 w-14 border border-slate-300 px-2 font-mono text-xs text-[#05141F]"
              />
            </label>
            <label className="inline-flex items-center gap-1.5 font-medium text-[#37434D] cursor-pointer">
              <input
                type="checkbox"
                checked={reverseDirection}
                onChange={(e) => onChangeReverseDirection(e.target.checked)}
                className="accent-[#05141F]"
              />
              <span>Reverse Spin</span>
            </label>
          </div>
        </div>

        {/* Upload Progress Bar */}
        {uploading && progress.total > 0 && (
          <div className="space-y-1">
            <div className="h-2 w-full overflow-hidden bg-slate-200">
              <div
                className="h-full bg-[#BB162B] transition-all duration-150"
                style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }}
              />
            </div>
            <p className="text-[11px] font-mono text-slate-500">
              Processing &amp; saving frame {progress.done} of {progress.total}...
            </p>
          </div>
        )}

        {error && (
          <div className="border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#BB162B]">
            {error}
          </div>
        )}

        {/* Live Interactive Preview */}
        {activeFrames.length > 0 ? (
          <div className="space-y-3">
            <Vehicle360Viewer
              frames={activeFrames}
              fallbackImageUrl={fallbackImageUrl}
              vehicleName={vehicleName || 'Vehicle'}
              rows={rows}
              reverseDirection={reverseDirection}
              compact
            />

            {/* Ordered Frame Strip */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-500">
                Frame Order ({activeFrames.length} images — drag preview above to test rotation)
              </p>
              <div className="flex items-stretch gap-2 overflow-x-auto pb-2">
                {activeFrames.map((frame, idx) => (
                  <div
                    key={`${frame.url}-${idx}`}
                    className="w-24 shrink-0 border border-slate-200 bg-[#F8F9FA] p-1.5 space-y-1"
                  >
                    <div className="relative h-14 w-full overflow-hidden bg-white border border-slate-100">
                      <VehicleImage
                        src={frame.url}
                        alt={frame.fileName || `Frame ${idx + 1}`}
                        className="h-full w-full object-contain"
                      />
                      <span className="absolute left-1 top-1 bg-[#05141F]/85 px-1 py-0.5 font-mono text-[9px] font-bold text-white">
                        #{String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <p
                      className="truncate font-mono text-[9px] text-slate-600"
                      title={frame.fileName || frame.url}
                    >
                      {frame.fileName || `frame_${idx + 1}`}
                    </p>
                    <div className="flex items-center justify-between border-t border-slate-200 pt-1">
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveFrame(idx, -1)}
                          aria-label="Move frame left"
                          className="p-0.5 text-slate-500 hover:text-[#05141F] disabled:opacity-30"
                        >
                          <ChevronLeft className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === activeFrames.length - 1}
                          onClick={() => moveFrame(idx, 1)}
                          aria-label="Move frame right"
                          className="p-0.5 text-slate-500 hover:text-[#05141F] disabled:opacity-30"
                        >
                          <ChevronRight className="h-3 w-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFrame(idx)}
                        aria-label="Remove frame"
                        className="p-0.5 text-slate-400 hover:text-[#BB162B]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="border border-dashed border-slate-300 bg-[#F9FAFB] px-4 py-6 text-center space-y-1.5">
            <p className="text-xs font-semibold text-[#05141F]">
              {safeTargetIdx === -1
                ? 'No 360° image sequence uploaded yet'
                : `No custom 360° sequence for "${colors[safeTargetIdx]?.name}" (uses Default Exterior)`}
            </p>
            <p className="text-[11px] text-slate-500">
              Select all numbered exterior frames together (e.g. 01.png – 36.png or 001.jpg – 072.jpg). Until uploaded, the Design section displays the fallback Exterior photo below.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
