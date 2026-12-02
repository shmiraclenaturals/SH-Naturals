import React, { useState } from 'react';
import { VoiceoverScript } from '../../data/shMiracleProducts';
import { Video, Upload, Trash2 } from 'lucide-react';

interface AdminVideosSectionProps {
  voiceoverScripts: VoiceoverScript[];
  onUpdateVoiceoverScript?: (updatedScript: VoiceoverScript) => void;
  onUploadPartVideoFile?: (partNumber: number, file: File) => Promise<void>;
  onRemovePartVideo?: (partNumber: number) => Promise<void>;
  showToast: (msg: string) => void;
}

export const AdminVideosSection: React.FC<AdminVideosSectionProps> = ({
  voiceoverScripts,
  onUpdateVoiceoverScript,
  onUploadPartVideoFile,
  onRemovePartVideo,
  showToast,
}) => {
  const [uploadingVideoPart, setUploadingVideoPart] = useState<number | null>(null);
  const [videoUrlInputs, setVideoUrlInputs] = useState<Record<number, string>>({});

  const handlePartVideoFileSelect = async (partNumber: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadPartVideoFile) return;

    setUploadingVideoPart(partNumber);
    try {
      await onUploadPartVideoFile(partNumber, file);
      showToast(`پارٹ ${partNumber} کی ویڈیو اپلوڈ اور سیو ہو گئی!`);
    } catch (err: any) {
      showToast(err?.message || `Error uploading Part ${partNumber} video`);
    } finally {
      setUploadingVideoPart(null);
      e.target.value = '';
    }
  };

  return (
    <div className="bg-white rounded-xl p-5 sm:p-6 border border-slate-200 space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <h2 className="font-display text-lg font-bold text-[#0E1E25]">
          برینڈ اسٹوری ویڈیوز (Brand Story Videos · Parts 1–3)
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          موبائل یا کمپیوٹر سے MP4 ویڈیو اپلوڈ کریں، یوٹیوب لنک پیسٹ کریں یا اردو وائس اوور اسکرپٹ ایڈٹ کریں
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {voiceoverScripts.map((script) => {
          const isUploadingThisPart = uploadingVideoPart === script.part;
          const urlInputValue =
            videoUrlInputs[script.part] !== undefined
              ? videoUrlInputs[script.part]
              : script.videoUrl && !script.videoUrl.startsWith('blob:')
              ? script.videoUrl
              : '';

          return (
            <div
              key={script.part}
              className="bg-[#F8FAFC] rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between"
            >
              <div className="relative h-52 bg-[#0E1E25] flex items-center justify-center">
                {script.videoUrl ? (
                  <video src={script.videoUrl} controls className="w-full h-full object-contain bg-black" />
                ) : (
                  <div className="text-center p-4 space-y-1.5">
                    <Video className="w-9 h-9 text-[#00AD9F] mx-auto" />
                    <p className="text-xs font-mono uppercase tracking-wider text-slate-300">
                      Part 0{script.part} · No Video
                    </p>
                  </div>
                )}
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#0E1E25]/85 border border-white/15 text-[#00AD9F] font-mono text-[11px] font-bold">
                  PART 0{script.part}
                </span>
              </div>

              <div className="p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <label className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#00AD9F] hover:bg-[#059688] text-[#0E1E25] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                    <Upload className="w-4 h-4" />
                    <span>
                      {isUploadingThisPart
                        ? 'Uploading...'
                        : `Upload Part ${script.part} Video`}
                    </span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={(e) => handlePartVideoFileSelect(script.part, e)}
                      className="hidden"
                      disabled={isUploadingThisPart}
                    />
                  </label>

                  {script.videoUrl && onRemovePartVideo && (
                    <button
                      type="button"
                      onClick={async () => {
                        await onRemovePartVideo(script.part);
                        showToast(`پارٹ ${script.part} کی ویڈیو ہٹا دی گئی`);
                      }}
                      className="w-10 h-10 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 flex items-center justify-center cursor-pointer"
                      title="Remove video"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={urlInputValue}
                    onChange={(e) =>
                      setVideoUrlInputs((prev) => ({
                        ...prev,
                        [script.part]: e.target.value,
                      }))
                    }
                    placeholder="Paste YouTube or direct MP4 URL..."
                    className="flex-1 min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!onUpdateVoiceoverScript) return;
                      const trimmed = (videoUrlInputs[script.part] ?? '').trim();
                      onUpdateVoiceoverScript({
                        ...script,
                        videoUrl: trimmed || undefined,
                      });
                      showToast(`پارٹ ${script.part} کا ویڈیو لنک سیو ہو گیا!`);
                    }}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0E1E25] text-white font-semibold text-xs cursor-pointer"
                  >
                    Save
                  </button>
                </div>

                <textarea
                  rows={2}
                  dir="rtl"
                  value={script.audioUrdu}
                  onChange={(e) =>
                    onUpdateVoiceoverScript &&
                    onUpdateVoiceoverScript({ ...script, audioUrdu: e.target.value })
                  }
                  placeholder="اردو وائس اوور اسکرپٹ..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs font-urdu text-slate-800"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
