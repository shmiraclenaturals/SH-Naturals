import React, { useState, useEffect } from 'react';
import { X, Crop, Sliders, RotateCcw, Eye, CheckCircle2 } from 'lucide-react';
import { AiProductDraft, ProductBoundingBox } from '../../types/aiAgent';
import { formatBytesHuman, transformProductImageCanvas } from '../../utils/aiAgentApi';

interface AdminAiImageToolsModalProps {
  mode: 'preview' | 'extract' | 'edit' | null;
  draft: AiProductDraft | null;
  onClose: () => void;
  onRequestSaveImage: (result: {
    actionKey: 'extract_product_only' | 'edit_image';
    actionLabel: string;
    dataUrl: string;
    sizeBytes: number;
    detailsSummary: string[];
  }) => void;
}

export const AdminAiImageToolsModal: React.FC<AdminAiImageToolsModalProps> = ({
  mode,
  draft,
  onClose,
  onRequestSaveImage,
}) => {
  const defaultBox: ProductBoundingBox = draft?.inspection?.productBoundingBox || {
    ymin: 80,
    xmin: 80,
    ymax: 920,
    xmax: 920,
  };

  const [cropBox, setCropBox] = useState<ProductBoundingBox>(defaultBox);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [outputFormat, setOutputFormat] = useState<'image/webp' | 'image/jpeg'>('image/webp');
  const [previewResult, setPreviewResult] = useState<{
    dataUrl: string;
    sizeBytes: number;
    width: number;
    height: number;
  } | null>(null);
  const [rendering, setRendering] = useState(false);

  useEffect(() => {
    if (!draft || !mode) return;
    if (mode === 'extract') {
      setCropBox(
        draft.inspection?.productBoundingBox || {
          ymin: 100,
          xmin: 100,
          ymax: 900,
          xmax: 900,
        }
      );
      setBrightness(100);
      setContrast(100);
    } else if (mode === 'edit') {
      setCropBox({ ymin: 0, xmin: 0, ymax: 1000, xmax: 1000 });
      setBrightness(104);
      setContrast(104);
    }
    setPreviewResult(null);
  }, [draft, mode]);

  useEffect(() => {
    if (!draft || !mode || mode === 'preview') return;
    let cancelled = false;
    setRendering(true);
    const source = draft.image.originalUrl || draft.image.originalDataUrl;
    transformProductImageCanvas(source, {
      cropBox,
      brightnessPercent: brightness,
      contrastPercent: contrast,
      outputFormat,
    })
      .then((res) => {
        if (!cancelled) setPreviewResult(res);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setRendering(false);
      });
    return () => {
      cancelled = true;
    };
  }, [draft, mode, cropBox, brightness, contrast, outputFormat]);

  if (!mode || !draft) return null;

  const originalSrc = draft.image.originalUrl || draft.image.originalDataUrl;
  const activeSrc = draft.image.activeUrl || originalSrc;

  return (
    <div
      className="fixed inset-0 z-[65] bg-[#1C0D06]/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-[#F0D6C4] rounded-2xl max-w-4xl w-full shadow-2xl overflow-hidden text-[#231109]">
        {/* Top bar */}
        <div className="bg-[#2A1208] text-white px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {mode === 'preview' ? (
              <Eye className="w-5 h-5 text-orange-300 shrink-0" />
            ) : mode === 'extract' ? (
              <Crop className="w-5 h-5 text-orange-300 shrink-0" />
            ) : (
              <Sliders className="w-5 h-5 text-orange-300 shrink-0" />
            )}
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-bold truncate">
                {mode === 'preview'
                  ? 'Full Image Preview — Original vs Active Version'
                  : mode === 'extract'
                  ? 'Extract Product Only (Crop Ad Text & Clutter)'
                  : 'Edit Product Photo (Non-Destructive Preview)'}
              </h3>
              <p className="text-[11px] text-orange-200 truncate">
                {draft.english.name || draft.fileName} — Brand labels & packaging remain 100% real
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-orange-200 hover:bg-white/10 flex items-center justify-center cursor-pointer"
            aria-label="Close image tool modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 max-h-[75vh] overflow-y-auto space-y-4">
          {mode === 'preview' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#FFF9F5] border border-[#F0D6C4] rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Original Uploaded Image</span>
                  <span className="font-mono text-[11px] text-[#8C5B3E]">
                    {formatBytesHuman(draft.image.originalSizeBytes)} • {draft.image.originalWidth}×
                    {draft.image.originalHeight}
                  </span>
                </div>
                <div className="aspect-square bg-white rounded-lg border border-[#F0D6C4] flex items-center justify-center p-3 overflow-hidden">
                  <img
                    src={originalSrc}
                    alt={draft.english.altText || draft.fileName}
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
              </div>

              <div className="bg-[#FFF9F5] border border-[#F0D6C4] rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Active Image ({draft.image.activeVariant})</span>
                  <span className="font-mono text-[11px] text-[#8C5B3E]">
                    {formatBytesHuman(draft.image.activeSizeBytes)}
                  </span>
                </div>
                <div className="aspect-square bg-white rounded-lg border border-[#F0D6C4] flex items-center justify-center p-3 overflow-hidden">
                  <img
                    src={activeSrc}
                    alt={draft.english.altText || draft.fileName}
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Visual Side-by-side */}
              <div className="space-y-3">
                <div className="bg-[#FFF9F5] border border-[#F0D6C4] rounded-xl p-3">
                  <div className="flex items-center justify-between text-xs font-bold mb-2">
                    <span>Processed Result Preview</span>
                    <span className="font-mono text-[11px] text-[#C2410C]">
                      {rendering
                        ? 'Rendering...'
                        : previewResult
                        ? `${formatBytesHuman(previewResult.sizeBytes)} (${previewResult.width}×${previewResult.height})`
                        : ''}
                    </span>
                  </div>
                  <div className="aspect-square bg-white rounded-lg border border-[#F0D6C4] flex items-center justify-center p-3 overflow-hidden">
                    <img
                      src={previewResult?.dataUrl || originalSrc}
                      alt="Product crop preview"
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                </div>
              </div>

              {/* Crop & Tone Sliders */}
              <div className="space-y-4 bg-[#FFF9F5] border border-[#F0D6C4] rounded-xl p-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#5C3D2E]">
                      Crop Frame (0–1000 Normalized)
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setCropBox({ ymin: 0, xmin: 0, ymax: 1000, xmax: 1000 });
                        setBrightness(100);
                        setContrast(100);
                      }}
                      className="text-[11px] font-semibold text-[#C2410C] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset Frame
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="font-semibold text-[#5C3D2E] flex justify-between">
                        <span>Top (ymin)</span>
                        <span className="font-mono">{Math.round(cropBox.ymin)}</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(0, cropBox.ymax - 120)}
                        value={cropBox.ymin}
                        onChange={(e) => setCropBox({ ...cropBox, ymin: Number(e.target.value) })}
                        className="w-full accent-[#C2410C]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-[#5C3D2E] flex justify-between">
                        <span>Bottom (ymax)</span>
                        <span className="font-mono">{Math.round(cropBox.ymax)}</span>
                      </span>
                      <input
                        type="range"
                        min={Math.min(1000, cropBox.ymin + 120)}
                        max={1000}
                        value={cropBox.ymax}
                        onChange={(e) => setCropBox({ ...cropBox, ymax: Number(e.target.value) })}
                        className="w-full accent-[#C2410C]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-[#5C3D2E] flex justify-between">
                        <span>Left (xmin)</span>
                        <span className="font-mono">{Math.round(cropBox.xmin)}</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(0, cropBox.xmax - 120)}
                        value={cropBox.xmin}
                        onChange={(e) => setCropBox({ ...cropBox, xmin: Number(e.target.value) })}
                        className="w-full accent-[#C2410C]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-[#5C3D2E] flex justify-between">
                        <span>Right (xmax)</span>
                        <span className="font-mono">{Math.round(cropBox.xmax)}</span>
                      </span>
                      <input
                        type="range"
                        min={Math.min(1000, cropBox.xmin + 120)}
                        max={1000}
                        value={cropBox.xmax}
                        onChange={(e) => setCropBox({ ...cropBox, xmax: Number(e.target.value) })}
                        className="w-full accent-[#C2410C]"
                      />
                    </label>
                  </div>
                </div>

                <div className="border-t border-[#F0D6C4] pt-3 space-y-3 text-xs">
                  <label className="block space-y-1">
                    <span className="font-semibold text-[#5C3D2E] flex justify-between">
                      <span>Lighting Brightness</span>
                      <span className="font-mono">{brightness}%</span>
                    </span>
                    <input
                      type="range"
                      min={80}
                      max={125}
                      value={brightness}
                      onChange={(e) => setBrightness(Number(e.target.value))}
                      className="w-full accent-[#C2410C]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-semibold text-[#5C3D2E] flex justify-between">
                      <span>Clarity Contrast</span>
                      <span className="font-mono">{contrast}%</span>
                    </span>
                    <input
                      type="range"
                      min={85}
                      max={125}
                      value={contrast}
                      onChange={(e) => setContrast(Number(e.target.value))}
                      className="w-full accent-[#C2410C]"
                    />
                  </label>
                  <div className="flex items-center gap-3 pt-1">
                    <span className="font-semibold text-[#5C3D2E]">Output Format:</span>
                    <select
                      value={outputFormat}
                      onChange={(e) => setOutputFormat(e.target.value as 'image/webp' | 'image/jpeg')}
                      className="px-2.5 py-1.5 rounded-lg border border-[#F0D6C4] bg-white text-xs font-semibold"
                    >
                      <option value="image/webp">WebP (Recommended)</option>
                      <option value="image/jpeg">JPEG</option>
                    </select>
                  </div>
                </div>

                <p className="text-[11px] text-[#5C3D2E] bg-white border border-[#F0D6C4] rounded-lg p-2.5">
                  Original image stays preserved separately. Clicking "Request Owner Approval" opens the confirmation dialog before saving this edited copy.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#FFF9F5] border-t border-[#F0D6C4] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-4 py-1.5 rounded-lg border border-[#F0D6C4] bg-white hover:bg-[#FFF1E6] text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
          {mode !== 'preview' && previewResult && (
            <button
              type="button"
              onClick={() => {
                onRequestSaveImage({
                  actionKey: mode === 'extract' ? 'extract_product_only' : 'edit_image',
                  actionLabel:
                    mode === 'extract'
                      ? 'Extract Product Only & Save Separate Copy'
                      : 'Save Edited Product Image Copy',
                  dataUrl: previewResult.dataUrl,
                  sizeBytes: previewResult.sizeBytes,
                  detailsSummary: [
                    `Crop box: [${Math.round(cropBox.ymin)}, ${Math.round(cropBox.xmin)}] -> [${Math.round(cropBox.ymax)}, ${Math.round(cropBox.xmax)}]`,
                    `Brightness: ${brightness}%, Contrast: ${contrast}%`,
                    `Output format: ${outputFormat === 'image/webp' ? 'WebP' : 'JPEG'} (${formatBytesHuman(previewResult.sizeBytes)})`,
                    `Original image remains preserved untouched.`,
                  ],
                });
              }}
              className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Request Owner Approval to Apply</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
