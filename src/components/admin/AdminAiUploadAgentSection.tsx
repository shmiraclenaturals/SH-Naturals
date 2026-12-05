import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Sparkles,
  Upload,
  FolderOpen,
  ShieldCheck,
  ShieldAlert,
  OctagonAlert,
  Play,
  Pause,
  RotateCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Crop,
  Minimize2,
  FileImage,
  Sliders,
  RefreshCw,
  Eye,
  RotateCcw,
  Save,
  Send,
  Trash2,
  Download,
  History,
  ListChecks,
  Search,
  Lock,
  Unlock,
  FileArchive,
  BookOpen,
} from 'lucide-react';
import {
  AiApprovalLogEntry,
  AiProductDraft,
  ApprovalRequestProposal,
  MasterPermissionState,
} from '../../types/aiAgent';
import { SoapVariant, StoreCategoryItem } from '../../data/soaps';
import { UnifiedProductItem } from '../AdminPanelModal';
import {
  analyzeProductImageApi,
  appendAiLogApi,
  computeImageSha256,
  convertImageToWebP,
  deleteAiDraftApi,
  downloadProjectZipApi,
  fetchAiDraftsApi,
  fetchAiHealthStatusApi,
  fetchAiLogsApi,
  fetchAiSettingsApi,
  findDuplicateReason,
  formatBytesHuman,
  isStaticBackendUnavailable,
  normalizeSlug,
  optimizeImagePreserveVisuals,
  readFileAsOriginalDataUrl,
  saveAiDraftApi,
  updateAiSettingsApi,
  uploadAiAssetApi,
  validateProductImageFile,
} from '../../utils/aiAgentApi';
import {
  appendAiLogToFirestore,
  deleteAiDraftFromFirestore,
  loadAiDraftsFromFirestore,
  loadAiLogsFromFirestore,
  saveAiDraftToFirestore,
} from '../../utils/aiAgentFirebase';
import { AdminAiApprovalModal } from './AdminAiApprovalModal';
import { AdminAiImageToolsModal } from './AdminAiImageToolsModal';

const MASTER_PERM_STORAGE_KEY = 'sh_miracle_master_permission_v1';

function readStoredPermissionState(defaultEmail: string): MasterPermissionState {
  try {
    const raw = localStorage.getItem(MASTER_PERM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        masterPermissionEnabled: parsed?.masterPermissionEnabled !== false,
        emergencyStopActive: Boolean(parsed?.emergencyStopActive),
        updatedAt: Number(parsed?.updatedAt || Date.now()),
        updatedBy: String(parsed?.updatedBy || defaultEmail),
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    masterPermissionEnabled: true,
    emergencyStopActive: false,
    updatedAt: Date.now(),
    updatedBy: defaultEmail,
  };
}

function saveStoredPermissionState(next: MasterPermissionState): void {
  try {
    localStorage.setItem(MASTER_PERM_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

interface AdminAiUploadAgentSectionProps {
  unifiedProducts: UnifiedProductItem[];
  allCategoryOptions: StoreCategoryItem[];
  adminToken: string;
  adminRole: 'owner' | 'manager' | 'viewer';
  adminEmail: string;
  onAddNewProduct: (newProd: SoapVariant) => void;
  onFlushSync?: () => void;
  showToast: (msg: string) => void;
}

type AgentSubTab = 'queue' | 'review' | 'logs' | 'export';

export const AdminAiUploadAgentSection: React.FC<AdminAiUploadAgentSectionProps> = ({
  unifiedProducts,
  allCategoryOptions,
  adminToken,
  adminRole,
  adminEmail,
  onAddNewProduct,
  onFlushSync,
  showToast,
}) => {
  const isOwner = adminRole === 'owner';
  const canEdit = adminRole === 'owner' || adminRole === 'manager';

  const [subTab, setSubTab] = useState<AgentSubTab>('queue');
  const [permissionState, setPermissionState] = useState<MasterPermissionState>(() =>
    readStoredPermissionState(adminEmail)
  );

  const [drafts, setDrafts] = useState<AiProductDraft[]>([]);
  const draftsRef = useRef<AiProductDraft[]>([]);
  useEffect(() => {
    draftsRef.current = drafts;
  }, [drafts]);

  const [logs, setLogs] = useState<AiApprovalLogEntry[]>([]);
  const [selectedDraftId, setSelectedDraftId] = useState<string>('');
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Batch Engine State (500+ ready)
  const [chunkSize, setChunkSize] = useState<number>(20);
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchStatusBanner, setBatchStatusBanner] = useState<string>('');
  const [uploadWarnings, setUploadWarnings] = useState<string[]>([]);

  // Approval & Image Tool Modals
  const [pendingProposal, setPendingProposal] = useState<ApprovalRequestProposal | null>(null);
  const [imageModalState, setImageModalState] = useState<{
    mode: 'preview' | 'extract' | 'edit' | null;
    draft: AiProductDraft | null;
  }>({ mode: null, draft: null });

  const [zipDownloading, setZipDownloading] = useState(false);
  const [healthStatus, setHealthStatus] = useState<{
    checking: boolean;
    runtime?: string;
    geminiConfigured?: boolean;
    hint?: string;
    error?: string;
  }>({ checking: false });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const replaceImageInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const stopRequestedRef = useRef(false);

  const isMasterPermissionOn = permissionState.masterPermissionEnabled;
  const writesAllowed = canEdit && isMasterPermissionOn && !permissionState.emergencyStopActive;

  // Set webkitdirectory cleanly via DOM ref to satisfy TypeScript React attributes
  useEffect(() => {
    if (folderInputRef.current) {
      folderInputRef.current.setAttribute('webkitdirectory', '');
      folderInputRef.current.setAttribute('directory', '');
    }
  }, []);

  // Load initial permission state, drafts, and logs from backend + Firestore
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      fetchAiSettingsApi(adminToken),
      fetchAiDraftsApi(adminToken),
      loadAiDraftsFromFirestore(),
      fetchAiLogsApi(adminToken),
      loadAiLogsFromFirestore(),
    ]).then(([permRes, serverDraftsRes, fbDraftsRes, serverLogsRes, fbLogsRes]) => {
      if (!active) return;
      if (permRes.status === 'fulfilled' && permRes.value) {
        setPermissionState(permRes.value);
        saveStoredPermissionState(permRes.value);
      }

      const mergedDrafts: AiProductDraft[] = [];
      const seenDraftIds = new Set<string>();
      const pushDraft = (d: AiProductDraft) => {
        if (d?.id && !seenDraftIds.has(d.id)) {
          seenDraftIds.add(d.id);
          mergedDrafts.push(d);
        }
      };
      if (serverDraftsRes.status === 'fulfilled') serverDraftsRes.value.forEach(pushDraft);
      if (fbDraftsRes.status === 'fulfilled') fbDraftsRes.value.forEach(pushDraft);
      if (mergedDrafts.length > 0) {
        setDrafts(mergedDrafts);
        setSelectedDraftId((prev) => prev || mergedDrafts[0].id);
      }

      const mergedLogs: AiApprovalLogEntry[] = [];
      const seen = new Set<string>();
      const pushLog = (l: AiApprovalLogEntry) => {
        if (l?.id && !seen.has(l.id)) {
          seen.add(l.id);
          mergedLogs.push(l);
        }
      };
      if (serverLogsRes.status === 'fulfilled') serverLogsRes.value.forEach(pushLog);
      if (fbLogsRes.status === 'fulfilled') fbLogsRes.value.forEach(pushLog);
      mergedLogs.sort((a, b) => b.timestamp - a.timestamp);
      setLogs(mergedLogs.slice(0, 300));
    });
    return () => {
      active = false;
    };
  }, [adminToken]);

  const recordLog = async (
    entry: Omit<AiApprovalLogEntry, 'id' | 'timestamp'>
  ) => {
    const newLog: AiApprovalLogEntry = {
      id: `ailog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
      actorEmail: adminEmail,
      ...entry,
    };
    setLogs((prev) => [newLog, ...prev].slice(0, 300));
    try {
      await appendAiLogApi(adminToken, newLog);
    } catch {
      // ignore if offline
    }
    appendAiLogToFirestore(newLog).catch(() => {});
  };

  // Master Permission Switch handler
  const handleToggleMasterPermission = async () => {
    if (!isOwner) {
      showToast('Only the Store Owner can toggle the Master Permission Switch.');
      return;
    }
    const nextEnabled = !permissionState.masterPermissionEnabled;
    const reason = nextEnabled
      ? 'Owner turned ON Master Permission Switch (Confirmation-gated writes active).'
      : 'Owner turned OFF Master Permission Switch (All write/edit/publish actions locked).';
    try {
      const updated = await updateAiSettingsApi(adminToken, {
        masterPermissionEnabled: nextEnabled,
        emergencyStopActive: false,
        reason,
      });
      setPermissionState(updated);
      saveStoredPermissionState(updated);
      const freshLogs = await fetchAiLogsApi(adminToken).catch(() => null);
      if (freshLogs) setLogs(freshLogs);
      showToast(
        nextEnabled
          ? 'Master Permission Switch ON — Owner confirmation gating enabled.'
          : 'Master Permission Switch OFF — Storefront & drafts strictly locked (Read-Only).'
      );
    } catch (err: any) {
      if (isStaticBackendUnavailable(err)) {
        const localNext: MasterPermissionState = {
          masterPermissionEnabled: nextEnabled,
          emergencyStopActive: false,
          updatedAt: Date.now(),
          updatedBy: adminEmail,
        };
        setPermissionState(localNext);
        saveStoredPermissionState(localNext);
        await recordLog({
          actionRequested: `Master Permission Switch -> ${nextEnabled ? 'ON' : 'OFF'}`,
          targetName: 'Global AI Product Upload Agent',
          approvalStatus: 'system',
          completionStatus: 'completed',
          details: reason,
        });
        showToast(
          nextEnabled
            ? 'Master Permission Switch ON — Owner confirmation gating enabled.'
            : 'Master Permission Switch OFF — Storefront & drafts strictly locked (Read-Only).'
        );
        return;
      }
      showToast(err?.message || 'Failed to update Master Permission Switch.');
    }
  };

  // STOP ALL AI ACTIONS Emergency Button
  const handleEmergencyStopAll = async () => {
    stopRequestedRef.current = true;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setBatchRunning(false);

    // Mark any actively analyzing items as interrupted/stopped safely without losing images
    setDrafts((prev) =>
      prev.map((d) =>
        d.queueState === 'analyzing'
          ? { ...d, queueState: 'stopped', errorMessage: 'Interrupted by STOP ALL AI ACTIONS.' }
          : d
      )
    );

    const statusMsg =
      'EMERGENCY STOP ACTIVATED: All running AI requests aborted, pending batch paused, and original images/store data left untouched.';
    setBatchStatusBanner(statusMsg);

    try {
      const updated = await updateAiSettingsApi(adminToken, {
        emergencyStopActive: true,
        reason: 'Owner triggered STOP ALL AI ACTIONS emergency button.',
      });
      setPermissionState(updated);
      saveStoredPermissionState(updated);
      const freshLogs = await fetchAiLogsApi(adminToken).catch(() => null);
      if (freshLogs) setLogs(freshLogs);
    } catch {
      const localStopped: MasterPermissionState = {
        ...permissionState,
        emergencyStopActive: true,
        updatedAt: Date.now(),
        updatedBy: adminEmail,
      };
      setPermissionState(localStopped);
      saveStoredPermissionState(localStopped);
      await recordLog({
        actionRequested: 'STOP ALL AI ACTIONS (Emergency Stop)',
        targetName: 'Active Batch & AI Requests',
        approvalStatus: 'system',
        completionStatus: 'interrupted',
        details: statusMsg,
      });
    }
    showToast('ALL AI ACTIONS STOPPED. Originals & store preserved safely.');
  };

  const handleClearEmergencyStop = async () => {
    stopRequestedRef.current = false;
    try {
      const updated = await updateAiSettingsApi(adminToken, {
        emergencyStopActive: false,
        reason: 'Owner cleared Emergency Stop state.',
      });
      setPermissionState(updated);
      saveStoredPermissionState(updated);
      setBatchStatusBanner('');
      const freshLogs = await fetchAiLogsApi(adminToken).catch(() => null);
      if (freshLogs) setLogs(freshLogs);
      showToast('Emergency Stop cleared. Ready when you approve actions.');
    } catch (err: any) {
      if (isStaticBackendUnavailable(err)) {
        const localCleared: MasterPermissionState = {
          ...permissionState,
          emergencyStopActive: false,
          updatedAt: Date.now(),
          updatedBy: adminEmail,
        };
        setPermissionState(localCleared);
        saveStoredPermissionState(localCleared);
        setBatchStatusBanner('');
        await recordLog({
          actionRequested: 'Clear Emergency Stop',
          targetName: 'Global AI Product Upload Agent',
          approvalStatus: 'system',
          completionStatus: 'completed',
          details: 'Owner cleared Emergency Stop state.',
        });
        showToast('Emergency Stop cleared. Ready when you approve actions.');
        return;
      }
      showToast(err?.message || 'Could not clear emergency stop.');
    }
  };

  const existingCatalogNames = useMemo(
    () => unifiedProducts.map((p) => p.nameEnglish).filter(Boolean),
    [unifiedProducts]
  );

  // Ingest 1, many, or 500+ image files safely into preview queue (no live writes yet)
  const handleIngestFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const warnings: string[] = [];
    const acceptedDrafts: AiProductDraft[] = [];
    const defaultCat = allCategoryOptions[0] || { id: 'soaps', labelEnglish: 'Herbal Soaps' };

    setBatchStatusBanner(`Loading ${files.length} selected file(s) into safe preview queue...`);

    // Process files in small non-blocking slices so UI stays smooth even for 500+ images
    const workingSnapshot = [...drafts];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      // Ignore non-image system files from folders (like .DS_Store, Thumbs.db)
      if (
        file.name.startsWith('.') ||
        file.name.toLowerCase() === 'thumbs.db' ||
        file.name.toLowerCase() === 'desktop.ini'
      ) {
        continue;
      }

      const check = validateProductImageFile(file);
      if (!check.valid) {
        warnings.push(check.reason || `Skipped ${file.name}`);
        continue;
      }

      try {
        const { dataUrl, width, height, mimeType } = await readFileAsOriginalDataUrl(file);
        const hash = await computeImageSha256(dataUrl);
        const cleanBase = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
        const id = `aidraft-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
        const dupReason = findDuplicateReason(
          { id, fileName: file.name, imageHash: hash, productName: cleanBase },
          [...workingSnapshot, ...acceptedDrafts],
          existingCatalogNames
        );

        const newDraft: AiProductDraft = {
          id,
          fileName: file.name,
          imageHash: hash,
          queueState: dupReason ? 'duplicate' : 'queued',
          status: 'draft',
          duplicateReason: dupReason,
          image: {
            originalDataUrl: dataUrl,
            originalUrl: dataUrl,
            originalMimeType: mimeType,
            originalSizeBytes: file.size,
            originalWidth: width,
            originalHeight: height,
            activeUrl: dataUrl,
            activeVariant: 'original',
            activeSizeBytes: file.size,
            imageApproved: false,
            hasAdOverlayDecision: null,
          },
          english: {
            name: cleanBase || 'New Herbal Product',
            shortDescription: '',
            longDescription: '',
            categoryId: defaultCat.id,
            categoryLabel: defaultCat.labelEnglish,
            subcategory: '',
            tags: [],
            searchKeywords: [],
            seoTitle: '',
            seoDescription: '',
            seoKeywords: [],
            seoSlug: normalizeSlug(cleanBase || id),
            altText: cleanBase ? `${cleanBase} — SH Miracle Naturals` : 'SH Miracle Naturals Product',
          },
          urdu: {
            name: '',
            shortDescription: '',
            longDescription: '',
            altText: '',
          },
          inspection: {
            visibleText: [],
            detectedPackagingSizeOrText: '',
            hasTextOverlayOrAd: false,
            adWarningReason: '',
            productBoundingBox: null,
            uncertainCategory: false,
            suggestedCategoryReason: '',
            missingInfo: ['Click "Analyze Image" to inspect packaging details with Gemini AI.'],
            unverifiedClaims: [],
          },
          ownerInStock: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        acceptedDrafts.push(newDraft);
        // Yield every 20 images to keep 500+ folder imports responsive
        if (i > 0 && i % 20 === 0) {
          await new Promise((r) => setTimeout(r, 0));
        }
      } catch (err: any) {
        warnings.push(err?.message || `Failed reading ${file.name}`);
      }
    }

    if (acceptedDrafts.length > 0) {
      setDrafts((prev) => [...acceptedDrafts, ...prev]);
      if (!selectedDraftId) {
        setSelectedDraftId(acceptedDrafts[0].id);
      }
      showToast(`${acceptedDrafts.length} product image(s) added to review queue (No live changes yet).`);
    }
    setUploadWarnings(warnings.slice(0, 20));
    setBatchStatusBanner(
      acceptedDrafts.length > 0
        ? `Ready: ${acceptedDrafts.length} image(s) queued safely. Originals preserved.`
        : warnings[0] || 'No valid JPG/PNG/WebP images found.'
    );
  };

  // Run read-only Gemini Analysis on a single draft item
  const analyzeSingleDraft = async (
    draftItem: AiProductDraft,
    signal?: AbortSignal,
    overwriteTextFields = true
  ): Promise<AiProductDraft> => {
    setDrafts((prev) =>
      prev.map((d) =>
        d.id === draftItem.id ? { ...d, queueState: 'analyzing', errorMessage: undefined } : d
      )
    );

    try {
      const analysis = await analyzeProductImageApi(
        adminToken,
        {
          dataUrl: draftItem.image.originalUrl || draftItem.image.originalDataUrl,
          fileName: draftItem.fileName,
          existingCategories: allCategoryOptions.map((c) => ({
            id: c.id,
            labelEnglish: c.labelEnglish,
          })),
        },
        signal
      );

      // Strictly ensure categoryId exists in existing site categories (never create duplicate categories)
      const matchedCat =
        allCategoryOptions.find((c) => c.id === analysis.english.categoryId) ||
        allCategoryOptions.find(
          (c) =>
            c.labelEnglish.toLowerCase() ===
            (analysis.english.categoryLabel || '').toLowerCase()
        ) ||
        allCategoryOptions[0];

      const dupAfterName = findDuplicateReason(
        {
          id: draftItem.id,
          fileName: draftItem.fileName,
          imageHash: draftItem.imageHash,
          productName: analysis.english.name,
        },
        draftsRef.current,
        existingCatalogNames
      );

      const updated: AiProductDraft = {
        ...draftItem,
        queueState: dupAfterName ? 'duplicate' : 'ready',
        duplicateReason: dupAfterName || draftItem.duplicateReason,
        adOverlayWarning: Boolean(analysis.inspection?.hasTextOverlayOrAd),
        errorMessage: undefined,
        english: overwriteTextFields
          ? {
              ...analysis.english,
              categoryId: matchedCat?.id || 'soaps',
              categoryLabel: matchedCat?.labelEnglish || 'Herbal Soaps',
              seoSlug: normalizeSlug(analysis.english.seoSlug || analysis.english.name),
            }
          : draftItem.english,
        urdu: overwriteTextFields ? analysis.urdu : draftItem.urdu,
        inspection: {
          ...analysis.inspection,
          missingInfo: [
            ...(Array.isArray(analysis.inspection?.missingInfo)
              ? analysis.inspection.missingInfo
              : []),
            ...(!draftItem.ownerPricePkr
              ? ['Retail Price (PKR) — must be verified and entered by Store Owner']
              : []),
          ].filter((v, idx, arr) => arr.indexOf(v) === idx),
        },
        updatedAt: Date.now(),
      };

      setDrafts((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      return updated;
    } catch (err: any) {
      const isAbort = err?.name === 'AbortError' || stopRequestedRef.current;
      const msg = isAbort ? 'Analysis stopped by owner.' : err?.message || 'Analysis failed.';
      const failedDraft: AiProductDraft = {
        ...draftItem,
        queueState: isAbort ? 'stopped' : 'failed',
        errorMessage: msg,
        updatedAt: Date.now(),
      };
      setDrafts((prev) => prev.map((d) => (d.id === failedDraft.id ? failedDraft : d)));
      if (isAbort) throw err;
      return failedDraft;
    }
  };

  // Chunked Batch Processor capable of 500+ images cleanly
  const runBatchAnalysis = async (onlyFailed = false) => {
    if (permissionState.emergencyStopActive) {
      showToast('Emergency Stop is active. Click "Clear Emergency Stop" first.');
      return;
    }

    const candidates = draftsRef.current.filter((d) =>
      onlyFailed
        ? d.queueState === 'failed' || d.queueState === 'stopped'
        : d.queueState === 'queued' || d.queueState === 'stopped'
    );

    if (candidates.length === 0) {
      showToast(onlyFailed ? 'No failed items to retry.' : 'No queued items pending analysis.');
      return;
    }

    stopRequestedRef.current = false;
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setBatchRunning(true);

    let doneCount = 0;
    let failCount = 0;
    let firstErrorMsg = '';

    try {
      for (let start = 0; start < candidates.length; start += chunkSize) {
        if (stopRequestedRef.current || controller.signal.aborted) break;
        const slice = candidates.slice(start, start + chunkSize);
        setBatchStatusBanner(
          `Analyzing batch ${Math.floor(start / chunkSize) + 1} (${start + 1}–${
            start + slice.length
          } of ${candidates.length})...`
        );

        // Concurrency = 2 inside chunk to keep browser & Gemini rate limits clean
        for (let i = 0; i < slice.length; i += 2) {
          if (stopRequestedRef.current || controller.signal.aborted) break;
          const pair = slice.slice(i, i + 2);
          const results = await Promise.all(
            pair.map((item) =>
              analyzeSingleDraft(item, controller.signal).catch((e) => {
                if (e?.name === 'AbortError') throw e;
                return {
                  ...item,
                  queueState: 'failed' as const,
                  errorMessage: e?.message || 'Batch item failed.',
                };
              })
            )
          );
          results.forEach((r) => {
            if (r.queueState === 'failed') {
              failCount++;
              if (!firstErrorMsg && r.errorMessage) {
                firstErrorMsg = r.errorMessage;
              }
            } else {
              doneCount++;
            }
          });
        }

        // Cool-down yield between chunks for 500+ stability
        if (start + chunkSize < candidates.length && !stopRequestedRef.current) {
          await new Promise((r) => setTimeout(r, 250));
        }
      }
      if (!stopRequestedRef.current) {
        if (failCount > 0) {
          const reasonSuffix = firstErrorMsg ? ` — Error: ${firstErrorMsg}` : '';
          setBatchStatusBanner(
            `Batch finished: ${doneCount} analyzed, ${failCount} failed${reasonSuffix}`
          );
          if (doneCount === 0 && firstErrorMsg) {
            showToast(firstErrorMsg);
          }
        } else {
          setBatchStatusBanner(
            `Batch finished: ${doneCount} analyzed, 0 failed. Review drafts below before approving or publishing.`
          );
        }
      }
    } catch {
      // aborted cleanly
    } finally {
      setBatchRunning(false);
      abortControllerRef.current = null;
    }
  };

  // Master Approval Dispatcher (ALL consequential edits/uploads/saves/approvals/publishes go through here)
  const requestOwnerApproval = (proposal: ApprovalRequestProposal) => {
    if (!canEdit) {
      showToast('Viewer accounts cannot perform edits or approvals.');
      return;
    }
    if (!isMasterPermissionOn) {
      recordLog({
        actionRequested: proposal.actionLabel,
        targetName: proposal.targetName,
        approvalStatus: 'blocked',
        completionStatus: 'blocked',
        details: 'Blocked: Master Permission Switch is OFF.',
      });
      showToast('LOCKED: Master Permission Switch is OFF. Turn it ON to perform write actions.');
      return;
    }
    if (permissionState.emergencyStopActive) {
      showToast('Emergency Stop is active. Clear Emergency Stop before performing actions.');
      return;
    }
    setPendingProposal(proposal);
  };

  const handleModalApprove = async () => {
    if (!pendingProposal) return;
    const p = pendingProposal;
    try {
      await p.onApprove();
      await recordLog({
        actionRequested: p.actionLabel,
        targetName: p.targetName,
        approvalStatus: 'approved',
        completionStatus: 'completed',
        details: p.changesSummary.join(' | '),
      });
      setPendingProposal(null);
    } catch (err: any) {
      await recordLog({
        actionRequested: p.actionLabel,
        targetName: p.targetName,
        approvalStatus: 'approved',
        completionStatus: 'failed',
        details: err?.message || 'Execution failed.',
      });
      showToast(err?.message || 'Action failed.');
      setPendingProposal(null);
    }
  };

  const handleModalReject = async () => {
    if (!pendingProposal) return;
    const p = pendingProposal;
    await recordLog({
      actionRequested: p.actionLabel,
      targetName: p.targetName,
      approvalStatus: 'rejected',
      completionStatus: 'blocked',
      details: 'Owner clicked Reject in confirmation dialog. No changes applied.',
    });
    showToast(`Rejected: ${p.actionLabel}`);
    setPendingProposal(null);
  };

  const handleModalCancel = async () => {
    if (!pendingProposal) return;
    const p = pendingProposal;
    await recordLog({
      actionRequested: p.actionLabel,
      targetName: p.targetName,
      approvalStatus: 'cancelled',
      completionStatus: 'blocked',
      details: 'Owner cancelled confirmation dialog.',
    });
    setPendingProposal(null);
  };

  const selectedDraft = useMemo(
    () => drafts.find((d) => d.id === selectedDraftId) || drafts[0] || null,
    [drafts, selectedDraftId]
  );

  const patchLocalDraft = (draftId: string, updater: (prev: AiProductDraft) => AiProductDraft) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === draftId ? { ...updater(d), updatedAt: Date.now() } : d))
    );
  };

  // Helper to persist a draft cleanly on server + Firestore after explicit Owner Approval
  const commitDraftAfterApproval = async (updatedDraft: AiProductDraft) => {
    let draftToSave = updatedDraft;
    // Persist original or active asset cleanly if still dataURL and small/eligible
    if (draftToSave.image.originalUrl.startsWith('data:image/')) {
      try {
        const upOrig = await uploadAiAssetApi(adminToken, {
          dataUrl: draftToSave.image.originalUrl,
          key: draftToSave.english.seoSlug || draftToSave.id,
          variant: 'original',
        });
        draftToSave = {
          ...draftToSave,
          image: {
            ...draftToSave.image,
            originalUrl: upOrig.url,
            activeUrl:
              draftToSave.image.activeVariant === 'original'
                ? upOrig.url
                : draftToSave.image.activeUrl,
          },
        };
      } catch {
        // Fallback to keeping compact URL in local/Firestore if server disk read-only
      }
    }

    if (
      draftToSave.image.activeVariant !== 'original' &&
      draftToSave.image.activeUrl.startsWith('data:image/')
    ) {
      const serverVariant =
        draftToSave.image.activeVariant === 'replaced'
          ? 'edited'
          : draftToSave.image.activeVariant;
      try {
        const upAct = await uploadAiAssetApi(adminToken, {
          dataUrl: draftToSave.image.activeUrl,
          key: draftToSave.english.seoSlug || draftToSave.id,
          variant: serverVariant,
        });
        draftToSave = {
          ...draftToSave,
          image: {
            ...draftToSave.image,
            activeUrl: upAct.url,
            activeSizeBytes: upAct.sizeBytes,
          },
        };
      } catch {
        // Keep dataUrl if upload falls back
      }
    }

    let saved: AiProductDraft = { ...draftToSave, updatedAt: Date.now() };
    try {
      saved = await saveAiDraftApi(adminToken, draftToSave);
    } catch (err) {
      if (!isStaticBackendUnavailable(err)) {
        throw err;
      }
    }
    await saveAiDraftToFirestore(saved).catch(() => {});
    setDrafts((prev) => prev.map((d) => (d.id === saved.id ? saved : d)));
  };

  // Publish approved product draft strictly onto the live storefront
  const handlePublishDraftToStore = async (draft: AiProductDraft) => {
    const price = Number(draft.ownerPricePkr || 0);
    if (price <= 0) {
      throw new Error('Owner-verified Sale Price (PKR) > 0 is required before publishing.');
    }

    let finalImgUrl = draft.image.activeUrl || draft.image.originalUrl;
    if (finalImgUrl.startsWith('data:image/')) {
      try {
        const up = await uploadAiAssetApi(adminToken, {
          dataUrl: finalImgUrl,
          key: `live_${draft.english.seoSlug || draft.id}`,
          variant:
            draft.image.activeVariant === 'original'
              ? 'original'
              : draft.image.activeVariant === 'replaced'
              ? 'edited'
              : draft.image.activeVariant,
        });
        finalImgUrl = up.url;
      } catch (err) {
        if (!isStaticBackendUnavailable(err)) {
          throw err;
        }
        // On Netlify serverless mode without disk uploads, optimize to compact WebP so store doc stays clean
        const compact = await convertImageToWebP(finalImgUrl, 900, 0.82).catch(() => null);
        if (compact?.dataUrl) finalImgUrl = compact.dataUrl;
      }
    }

    const numericId = Date.now();
    const newSoapProduct: SoapVariant = {
      id: numericId,
      slug: normalizeSlug(draft.english.seoSlug || draft.english.name) || `ai-${numericId}`,
      nameUrdu: draft.urdu.name.trim() || draft.english.name.trim(),
      nameEnglish: draft.english.name.trim(),
      shortBenefitUrdu: draft.urdu.shortDescription.trim() || draft.english.shortDescription.trim(),
      shortBenefitEnglish: draft.english.shortDescription.trim() || '100% Natural Herbal Formula',
      fullBenefitUrdu:
        draft.urdu.longDescription.trim() ||
        draft.urdu.shortDescription.trim() ||
        'قدرتی اجزاء سے تیار کردہ خالص ہربل پروڈکٹ۔',
      fullBenefitEnglish:
        draft.english.longDescription.trim() || draft.english.shortDescription.trim(),
      emoji: '🌿',
      badge: draft.english.subcategory || '100% Pure Herbal',
      badgeUrdu: 'خالص ہربل',
      skinTypesUrdu: ['تمام اقسام کی جلد'],
      skinTypesEnglish: ['All Skin Types'],
      keyIngredientsUrdu: draft.ownerVerifiedIngredients
        ? [draft.ownerVerifiedIngredients]
        : ['قدرتی جڑی بوٹیاں'],
      keyIngredientsEnglish: draft.ownerVerifiedIngredients
        ? draft.ownerVerifiedIngredients.split(',').map((s) => s.trim()).filter(Boolean)
        : draft.inspection.visibleText.slice(0, 4).length > 0
        ? draft.inspection.visibleText.slice(0, 4)
        : ['Natural Botanical Ingredients'],
      category: draft.english.categoryId || 'soaps',
      accentColor: '#C2410C',
      bgGradient: 'from-slate-900/5 via-amber-900/5 to-transparent',
      pricePkr: price,
      regularPricePkr: draft.ownerRegularPricePkr || Math.round(price * 1.2),
      salePricePkr: price,
      weightGrams: parseInt(draft.ownerWeightOrSize || '', 10) || 100,
      howToUseUrdu: 'پیکجنگ ہدایات کے مطابق استعمال کریں۔',
      howToUseEnglish: 'Use daily as directed on packaging.',
      imageUrl: finalImgUrl,
      originalImageUrl: draft.image.originalUrl.startsWith('data:')
        ? undefined
        : draft.image.originalUrl,
      imageAltEn: draft.english.altText,
      imageAltUr: draft.urdu.altText,
      subcategory: draft.english.subcategory,
      tags: draft.english.tags,
      seoTitle: draft.english.seoTitle,
      seoDescription: draft.english.seoDescription,
      seoKeywords: draft.english.seoKeywords,
      publishedStatus: 'published',
      inStock: draft.ownerInStock !== false,
    };

    onAddNewProduct(newSoapProduct);
    onFlushSync?.();

    const publishedDraft: AiProductDraft = {
      ...draft,
      status: 'published',
      publishedProductId: numericId,
      image: { ...draft.image, activeUrl: finalImgUrl, imageApproved: true },
      updatedAt: Date.now(),
    };
    await commitDraftAfterApproval(publishedDraft);
    showToast(`Published "${draft.english.name}" live to storefront!`);
  };

  // 10 Individual Image Action Handlers
  const triggerImageAction = async (action: string, draft: AiProductDraft) => {
    const target = draft.english.name || draft.fileName;

    if (action === 'preview_image') {
      setImageModalState({ mode: 'preview', draft });
      return;
    }

    if (action === 'analyze_image') {
      showToast(`Analyzing "${target}" (Read-only inspection)...`);
      await analyzeSingleDraft(draft, undefined, false);
      showToast(`Image inspection updated for "${target}".`);
      return;
    }

    if (action === 'generate_details') {
      if (!isMasterPermissionOn) {
        showToast('Master Permission Switch is OFF. Cannot overwrite draft details.');
        return;
      }
      requestOwnerApproval({
        actionKey: 'generate_details',
        actionLabel: 'Generate Product Details (EN + UR + SEO)',
        targetName: target,
        changesSummary: [
          'Run Gemini multimodal analysis and overwrite English, Urdu, and SEO draft text fields.',
          'Does NOT invent price, stock, or unverified medical claims.',
        ],
        affectsLiveWebsite: false,
        liveImpactNote: 'Updates local draft editor only until saved/published.',
        reversible: true,
        onApprove: async () => {
          await analyzeSingleDraft(draft, undefined, true);
          showToast('Bilingual product details & SEO fields generated.');
        },
      });
      return;
    }

    if (action === 'extract_product_only') {
      if (!writesAllowed) {
        showToast('Master Permission Switch must be ON to extract product images.');
        return;
      }
      setImageModalState({ mode: 'extract', draft });
      return;
    }

    if (action === 'edit_image') {
      if (!writesAllowed) {
        showToast('Master Permission Switch must be ON to edit product images.');
        return;
      }
      setImageModalState({ mode: 'edit', draft });
      return;
    }

    if (action === 'optimize_size') {
      const source = draft.image.originalUrl || draft.image.originalDataUrl;
      const optimized = await optimizeImagePreserveVisuals(source, 1200, 0.84);
      requestOwnerApproval({
        actionKey: 'optimize_size',
        actionLabel: 'Optimize Image File Size (Separate Copy)',
        targetName: target,
        changesSummary: [
          `Original size: ${formatBytesHuman(draft.image.originalSizeBytes)} -> Optimized size: ${formatBytesHuman(optimized.sizeBytes)}`,
          `Dimensions: ${optimized.width}×${optimized.height}px. Packaging/labels unchanged.`,
          'Original file remains untouched and separately stored.',
        ],
        affectsLiveWebsite: false,
        liveImpactNote: 'Stored in draft image slot only.',
        reversible: true,
        onApprove: async () => {
          const uploaded = await uploadAiAssetApi(adminToken, {
            dataUrl: optimized.dataUrl,
            key: draft.english.seoSlug || draft.id,
            variant: 'optimized',
          }).catch(() => ({ url: optimized.dataUrl, sizeBytes: optimized.sizeBytes }));

          patchLocalDraft(draft.id, (prev) => ({
            ...prev,
            image: {
              ...prev.image,
              activeUrl: uploaded.url,
              activeVariant: 'optimized',
              activeSizeBytes: uploaded.sizeBytes,
            },
          }));
          showToast(`Optimized image saved (${formatBytesHuman(uploaded.sizeBytes)}). Original preserved.`);
        },
      });
      return;
    }

    if (action === 'convert_webp') {
      const source = draft.image.originalUrl || draft.image.originalDataUrl;
      const webpRes = await convertImageToWebP(source, 1200, 0.86);
      requestOwnerApproval({
        actionKey: 'convert_webp',
        actionLabel: 'Convert Image to WebP Format',
        targetName: target,
        changesSummary: [
          `Convert copy to WebP: ${formatBytesHuman(webpRes.sizeBytes)} (${webpRes.width}×${webpRes.height}px).`,
          'Original JPG/PNG remains preserved separately for Restore Original.',
        ],
        affectsLiveWebsite: false,
        liveImpactNote: 'Stored in draft image slot only.',
        reversible: true,
        onApprove: async () => {
          const uploaded = await uploadAiAssetApi(adminToken, {
            dataUrl: webpRes.dataUrl,
            key: draft.english.seoSlug || draft.id,
            variant: 'webp',
          }).catch(() => ({ url: webpRes.dataUrl, sizeBytes: webpRes.sizeBytes }));

          patchLocalDraft(draft.id, (prev) => ({
            ...prev,
            image: {
              ...prev.image,
              activeUrl: uploaded.url,
              activeVariant: 'webp',
              activeSizeBytes: uploaded.sizeBytes,
            },
          }));
          showToast(`WebP copy saved (${formatBytesHuman(uploaded.sizeBytes)}). Original preserved.`);
        },
      });
      return;
    }

    if (action === 'replace_image') {
      if (!writesAllowed) {
        showToast('Master Permission Switch must be ON to replace images.');
        return;
      }
      replaceImageInputRef.current?.click();
      return;
    }

    if (action === 'approve_image') {
      requestOwnerApproval({
        actionKey: 'approve_image',
        actionLabel: 'Approve Product Photograph',
        targetName: target,
        changesSummary: [
          `Mark active ${draft.image.activeVariant} image (${formatBytesHuman(draft.image.activeSizeBytes)}) as Approved for Product Listing.`,
          'No text overlays, watermarks, or labels were added to the image.',
        ],
        affectsLiveWebsite: false,
        liveImpactNote: 'Marks image approved inside draft.',
        reversible: true,
        onApprove: async () => {
          patchLocalDraft(draft.id, (prev) => ({
            ...prev,
            image: { ...prev.image, imageApproved: true },
          }));
          showToast('Product photograph approved.');
        },
      });
      return;
    }

    if (action === 'restore_original') {
      requestOwnerApproval({
        actionKey: 'restore_original',
        actionLabel: 'Restore Original Untouched Image',
        targetName: target,
        changesSummary: [
          `Revert active photo back to exact original uploaded file (${formatBytesHuman(draft.image.originalSizeBytes)}).`,
        ],
        affectsLiveWebsite: false,
        liveImpactNote: 'Draft active image reverts to original.',
        reversible: true,
        onApprove: async () => {
          patchLocalDraft(draft.id, (prev) => ({
            ...prev,
            image: {
              ...prev.image,
              activeUrl: prev.image.originalUrl || prev.image.originalDataUrl,
              activeVariant: 'original',
              activeSizeBytes: prev.image.originalSizeBytes,
            },
          }));
          showToast('Restored exact original uploaded photograph.');
        },
      });
    }
  };

  // Filtered drafts for Review & Queue
  const filteredDrafts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return drafts.filter((d) => {
      if (statusFilter === 'queued' && d.queueState !== 'queued') return false;
      if (statusFilter === 'ready' && d.queueState !== 'ready') return false;
      if (statusFilter === 'failed' && d.queueState !== 'failed' && d.queueState !== 'stopped') return false;
      if (statusFilter === 'duplicate' && !d.duplicateReason && d.queueState !== 'duplicate') return false;
      if (statusFilter === 'approved' && d.status !== 'approved') return false;
      if (statusFilter === 'published' && d.status !== 'published') return false;
      if (!q) return true;
      return (
        d.english.name.toLowerCase().includes(q) ||
        d.urdu.name.toLowerCase().includes(q) ||
        d.fileName.toLowerCase().includes(q) ||
        d.english.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [drafts, searchTerm, statusFilter]);

  const queueStats = useMemo(() => {
    const total = drafts.length;
    const completed = drafts.filter((d) => d.queueState === 'ready' || d.status === 'published').length;
    const pending = drafts.filter((d) => d.queueState === 'queued' || d.queueState === 'analyzing').length;
    const failed = drafts.filter((d) => d.queueState === 'failed' || d.queueState === 'stopped').length;
    const duplicates = drafts.filter((d) => Boolean(d.duplicateReason)).length;
    const percent = total > 0 ? Math.round(((completed + failed + duplicates) / total) * 100) : 0;
    return { total, completed, pending, failed, duplicates, percent };
  }, [drafts]);

  const selectedBulkIds = Object.keys(checkedIds).filter((id) => checkedIds[id]);

  return (
    <div className="space-y-5">
      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => {
          handleIngestFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          handleIngestFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={replaceImageInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file || !selectedDraft) return;
          const check = validateProductImageFile(file);
          if (!check.valid) {
            showToast(check.reason || 'Invalid replacement image.');
            return;
          }
          const loaded = await readFileAsOriginalDataUrl(file);
          requestOwnerApproval({
            actionKey: 'replace_image',
            actionLabel: 'Replace Product Image File',
            targetName: selectedDraft.english.name || selectedDraft.fileName,
            changesSummary: [
              `New photo: ${file.name} (${formatBytesHuman(file.size)}, ${loaded.width}×${loaded.height})`,
              'Previous original stays recoverable in backup/logs until replaced intentionally.',
            ],
            affectsLiveWebsite: false,
            liveImpactNote: 'Updates draft active photograph.',
            reversible: true,
            onApprove: async () => {
              const up = await uploadAiAssetApi(adminToken, {
                dataUrl: loaded.dataUrl,
                key: selectedDraft.english.seoSlug || selectedDraft.id,
                variant: 'edited',
              }).catch(() => ({ url: loaded.dataUrl, sizeBytes: file.size }));
              patchLocalDraft(selectedDraft.id, (prev) => ({
                ...prev,
                image: {
                  ...prev.image,
                  activeUrl: up.url,
                  activeVariant: 'replaced',
                  activeSizeBytes: up.sizeBytes,
                  imageApproved: false,
                },
              }));
              showToast('Draft product image replaced.');
            },
          });
        }}
      />

      {/* TOP GLOBAL MASTER OWNER SAFETY & PERMISSION BAR */}
      <div
        className={`rounded-2xl border-2 p-4 sm:p-5 shadow-xs transition-colors ${
          permissionState.emergencyStopActive
            ? 'bg-rose-50 border-rose-500'
            : isMasterPermissionOn
            ? 'bg-white border-[#C2410C]/35'
            : 'bg-amber-50 border-amber-500'
        }`}
      >
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                permissionState.emergencyStopActive
                  ? 'bg-rose-600 text-white'
                  : isMasterPermissionOn
                  ? 'bg-[#2A1208] text-orange-300'
                  : 'bg-amber-600 text-white'
              }`}
            >
              {isMasterPermissionOn ? (
                <ShieldCheck className="w-6 h-6" />
              ) : (
                <Lock className="w-6 h-6" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base sm:text-lg font-bold text-[#231109]">
                  AI Product Upload Agent & Master Owner Approval System
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-md font-mono text-[10px] font-bold uppercase tracking-wider ${
                    isMasterPermissionOn
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-amber-200 text-amber-950 border border-amber-400'
                  }`}
                >
                  {isMasterPermissionOn
                    ? 'Master Permission: ON (Owner Confirmation Required)'
                    : 'Master Permission: OFF (Strictly Read-Only Lock)'}
                </span>
              </div>
              <p className="text-xs text-[#5C3D2E] mt-1">
                Every write, optimize, convert, crop, save-draft, approve, delete, or publish requires explicit Owner confirmation. Nothing is auto-edited or auto-published.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Master Permission Switch */}
            <button
              type="button"
              onClick={handleToggleMasterPermission}
              disabled={!isOwner}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border-2 transition-colors cursor-pointer disabled:opacity-60 ${
                isMasterPermissionOn
                  ? 'bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-800'
                  : 'bg-amber-600 hover:bg-amber-700 text-white border-amber-700'
              }`}
            >
              {isMasterPermissionOn ? (
                <>
                  <Unlock className="w-4 h-4" />
                  <span>Master Permission: ON</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Master Permission: OFF</span>
                </>
              )}
            </button>

            {/* STOP ALL AI ACTIONS Emergency Button */}
            {permissionState.emergencyStopActive ? (
              <button
                type="button"
                onClick={handleClearEmergencyStop}
                disabled={!isOwner}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Resume / Clear Emergency Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleEmergencyStopAll}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold tracking-wide uppercase flex items-center gap-2 shadow-sm cursor-pointer"
              >
                <OctagonAlert className="w-4 h-4" />
                <span>STOP ALL AI ACTIONS</span>
              </button>
            )}
          </div>
        </div>

        {(batchStatusBanner || !isMasterPermissionOn || permissionState.emergencyStopActive) && (
          <div className="mt-3 pt-3 border-t border-black/10 flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
            <span
              className={
                permissionState.emergencyStopActive
                  ? 'text-rose-800 font-bold'
                  : !isMasterPermissionOn
                  ? 'text-amber-900 font-bold'
                  : 'text-[#5C3D2E]'
              }
            >
              {permissionState.emergencyStopActive
                ? 'EMERGENCY STOP ACTIVE — All running AI tasks halted cleanly. You can preview drafts safely.'
                : !isMasterPermissionOn
                ? 'MASTER PERMISSION SWITCH IS OFF — You can preview/analyze/check duplicates, but all edits, saves, deletes, image edits, and live publishing are blocked.'
                : batchStatusBanner}
            </span>
          </div>
        )}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          {
            id: 'queue' as AgentSubTab,
            label: '1. Upload & 500+ Batch Queue',
            icon: Upload,
            badge: queueStats.total,
          },
          {
            id: 'review' as AgentSubTab,
            label: '2. Review, Edit & Publish Studio',
            icon: ListChecks,
            badge: drafts.filter((d) => d.status === 'draft' || d.status === 'approved').length,
          },
          {
            id: 'logs' as AgentSubTab,
            label: '3. Approval Activity Log',
            icon: History,
            badge: logs.length,
          },
          {
            id: 'export' as AgentSubTab,
            label: '4. Download ZIP & Setup Guide',
            icon: FileArchive,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#2A1208] text-white border-[#2A1208]'
                  : 'bg-white text-[#5C3D2E] border-[#F0D6C4] hover:bg-[#FFF1E6]'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-orange-300' : 'text-[#C2410C]'}`} />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-[#FFF9F5] text-[#5C3D2E]'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* SUB-TAB 1: UPLOAD & 500+ BATCH QUEUE */}
      {subTab === 'queue' && (
        <div className="space-y-4">
          {/* Upload Dropzone & Folder Importer */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleIngestFiles(e.dataTransfer.files);
            }}
            className="bg-white border-2 border-dashed border-[#C2410C]/40 hover:border-[#C2410C] rounded-2xl p-6 sm:p-8 text-center transition-colors"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#FFF1E6] text-[#C2410C] flex items-center justify-center mx-auto mb-3">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="font-display text-base sm:text-lg font-bold text-[#231109]">
              Drop Product Images or Import Entire Folders (1 to 500+ Photos)
            </h3>
            <p className="text-xs text-[#5C3D2E] max-w-2xl mx-auto mt-1">
              Supports JPG, JPEG, PNG, and WebP up to 10 MB per photo. Files are checked for duplicates and queued cleanly in preview mode — original files stay untouched.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Select Single / Multiple Images</span>
              </button>

              <button
                type="button"
                onClick={() => folderInputRef.current?.click()}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#2A1208] hover:bg-[#3F1D0E] text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <FolderOpen className="w-4 h-4 text-orange-300" />
                <span>Select Product Folder (500+ Batch Ready)</span>
              </button>
            </div>
          </div>

          {uploadWarnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 text-xs text-amber-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                <span>Skipped / Unsupported Files ({uploadWarnings.length})</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5 max-h-28 overflow-y-auto">
                {uploadWarnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Batch Progress & Chunk Controls */}
          <div className="bg-white border border-[#F0D6C4] rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h4 className="font-display text-sm font-bold text-[#231109]">
                  Chunked Batch Analysis Queue
                </h4>
                <p className="text-xs text-[#5C3D2E]">
                  Non-destructive Gemini vision inspection extracts honest English & Urdu drafts without inventing prices or modifying originals.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs font-semibold text-[#5C3D2E] flex items-center gap-1.5">
                  <span>Chunk Size:</span>
                  <select
                    value={chunkSize}
                    onChange={(e) => setChunkSize(Number(e.target.value))}
                    disabled={batchRunning}
                    className="px-2 py-1.5 rounded-lg border border-[#F0D6C4] bg-[#FFF9F5] text-xs font-mono"
                  >
                    <option value={10}>10 / chunk</option>
                    <option value={20}>20 / chunk</option>
                    <option value={35}>35 / chunk</option>
                    <option value={50}>50 / chunk</option>
                  </select>
                </label>

                {batchRunning ? (
                  <button
                    type="button"
                    onClick={() => {
                      stopRequestedRef.current = true;
                      abortControllerRef.current?.abort();
                      setBatchRunning(false);
                    }}
                    className="min-h-[38px] px-4 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause Batch</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => runBatchAnalysis(false)}
                    disabled={queueStats.pending === 0}
                    className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Analyze Pending Batch ({queueStats.pending})</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => runBatchAnalysis(true)}
                  disabled={batchRunning || queueStats.failed === 0}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#F0D6C4] bg-[#FFF9F5] hover:bg-[#FFF1E6] text-[#231109] text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Retry Failed ({queueStats.failed})</span>
                </button>
              </div>
            </div>

            {/* Live Counters + Progress Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div className="bg-[#FFF9F5] border border-[#F0D6C4] rounded-xl p-3">
                <span className="text-[10px] font-mono uppercase text-[#8C5B3E] block">Total</span>
                <span className="text-lg font-bold font-mono">{queueStats.total}</span>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                <span className="text-[10px] font-mono uppercase text-emerald-700 block">Analyzed</span>
                <span className="text-lg font-bold font-mono text-emerald-900">{queueStats.completed}</span>
              </div>
              <div className="bg-sky-50 border border-sky-200 rounded-xl p-3">
                <span className="text-[10px] font-mono uppercase text-sky-700 block">Pending</span>
                <span className="text-lg font-bold font-mono text-sky-900">{queueStats.pending}</span>
              </div>
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3">
                <span className="text-[10px] font-mono uppercase text-rose-700 block">Failed</span>
                <span className="text-lg font-bold font-mono text-rose-900">{queueStats.failed}</span>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                <span className="text-[10px] font-mono uppercase text-amber-800 block">Duplicates</span>
                <span className="text-lg font-bold font-mono text-amber-900">{queueStats.duplicates}</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-mono mb-1">
                <span>Batch Progress</span>
                <span>{queueStats.percent}%</span>
              </div>
              <div className="w-full h-2.5 bg-[#FFF1E6] rounded-full overflow-hidden border border-[#F0D6C4]">
                <div
                  className="h-full bg-[#C2410C] transition-all duration-300"
                  style={{ width: `${queueStats.percent}%` }}
                />
              </div>
            </div>

            {drafts.length > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (!selectedDraftId && drafts[0]) setSelectedDraftId(drafts[0].id);
                    setSubTab('review');
                  }}
                  className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#2A1208] text-white text-xs font-bold cursor-pointer"
                >
                  Open Review & Draft Studio ({drafts.length}) →
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: REVIEW, EDIT & 10 IMAGE PERMISSION CONTROLS */}
      {subTab === 'review' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Queue & Bulk Selection List */}
          <div className="lg:col-span-4 bg-white border border-[#F0D6C4] rounded-2xl p-4 space-y-3 h-fit">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8C5B3E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search draft name, Urdu, filename..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'ready', label: 'Analyzed' },
                { id: 'queued', label: 'Queued' },
                { id: 'duplicate', label: 'Duplicates' },
                { id: 'failed', label: 'Failed' },
                { id: 'approved', label: 'Approved' },
                { id: 'published', label: 'Published' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                    statusFilter === f.id
                      ? 'bg-[#2A1208] text-white border-[#2A1208]'
                      : 'bg-[#FFF9F5] text-[#5C3D2E] border-[#F0D6C4]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Bulk Approval Controls */}
            {selectedBulkIds.length > 0 && (
              <div className="bg-[#FFF1E6] border border-[#C2410C]/35 rounded-xl p-2.5 space-y-2">
                <div className="text-[11px] font-bold text-[#231109]">
                  {selectedBulkIds.length} draft(s) selected for batch action
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={!writesAllowed}
                    onClick={() => {
                      const targets = drafts.filter((d) => checkedIds[d.id]);
                      requestOwnerApproval({
                        actionKey: 'bulk_approve_drafts',
                        actionLabel: 'Bulk Approve Selected Product Drafts',
                        targetName: `${targets.length} Draft Products`,
                        bulkCount: targets.length,
                        changesSummary: targets
                          .slice(0, 6)
                          .map((t) => `Approve draft: ${t.english.name || t.fileName}`),
                        affectsLiveWebsite: false,
                        liveImpactNote: 'Marks drafts Approved. Requires separate Publish to go live.',
                        reversible: true,
                        onApprove: async () => {
                          for (const t of targets) {
                            await commitDraftAfterApproval({ ...t, status: 'approved' });
                          }
                          setCheckedIds({});
                          showToast(`${targets.length} draft(s) approved.`);
                        },
                      });
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    Approve Selected
                  </button>
                  <button
                    type="button"
                    disabled={!writesAllowed}
                    onClick={() => {
                      const targets = drafts.filter((d) => checkedIds[d.id]);
                      requestOwnerApproval({
                        actionKey: 'bulk_reject_drafts',
                        actionLabel: 'Bulk Reject Selected Product Drafts',
                        targetName: `${targets.length} Draft Products`,
                        bulkCount: targets.length,
                        changesSummary: targets
                          .slice(0, 6)
                          .map((t) => `Reject draft: ${t.english.name || t.fileName}`),
                        affectsLiveWebsite: false,
                        liveImpactNote: 'Marks drafts rejected.',
                        reversible: true,
                        onApprove: async () => {
                          for (const t of targets) {
                            await commitDraftAfterApproval({ ...t, status: 'rejected' });
                          }
                          setCheckedIds({});
                          showToast(`${targets.length} draft(s) marked rejected.`);
                        },
                      });
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    Reject Selected
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckedIds({})}
                    className="px-2 py-1.5 rounded-lg border border-[#F0D6C4] bg-white text-[11px] cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
              {filteredDrafts.length === 0 ? (
                <div className="text-center py-8 text-xs text-[#8C5B3E]">
                  No items in this view. Upload images in Tab 1 first.
                </div>
              ) : (
                filteredDrafts.map((item) => {
                  const isSel = selectedDraft?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedDraftId(item.id)}
                      className={`p-2.5 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-colors ${
                        isSel
                          ? 'bg-[#FFF1E6] border-[#C2410C]'
                          : 'bg-[#FFF9F5] border-[#F0D6C4] hover:border-[#C2410C]/50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(checkedIds[item.id])}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          setCheckedIds((prev) => ({ ...prev, [item.id]: e.target.checked }))
                        }
                        className="mt-1 accent-[#C2410C] cursor-pointer"
                        aria-label={`Select ${item.english.name || item.fileName}`}
                      />
                      <div className="w-14 h-14 rounded-lg bg-white border border-[#F0D6C4] p-1 flex items-center justify-center shrink-0 overflow-hidden">
                        <img
                          src={item.image.activeUrl || item.image.originalUrl}
                          alt={item.english.altText || item.fileName}
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[#231109] truncate">
                          {item.english.name || item.fileName}
                        </div>
                        {item.urdu.name && (
                          <div className="text-[11px] font-urdu text-[#5C3D2E] truncate" dir="rtl">
                            {item.urdu.name}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-1 mt-1">
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono uppercase bg-white border border-[#F0D6C4]">
                            {item.status}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono uppercase bg-white border border-[#F0D6C4]">
                            {item.queueState}
                          </span>
                          {item.duplicateReason && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-200 text-amber-950">
                              Duplicate
                            </span>
                          )}
                          {item.adOverlayWarning && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-orange-200 text-orange-950">
                              Ad Overlay
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Workspace for Selected Draft */}
          <div className="lg:col-span-8">
            {!selectedDraft ? (
              <div className="bg-white border border-[#F0D6C4] rounded-2xl p-10 text-center text-sm text-[#5C3D2E]">
                Upload images in Tab 1 or select a draft from the left list to review, run the 10 image permission actions, and approve.
              </div>
            ) : (
              <div className="bg-white border border-[#F0D6C4] rounded-2xl p-4 sm:p-6 space-y-5">
                {/* Warnings: Duplicate / Ad Overlay / Missing Info / Error */}
                {selectedDraft.duplicateReason && (
                  <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs text-amber-950 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                    <div>
                      <span className="font-bold">Duplicate Alert:</span> {selectedDraft.duplicateReason}
                    </div>
                  </div>
                )}

                {selectedDraft.errorMessage && (
                  <div className="bg-rose-50 border border-rose-300 rounded-xl p-3 text-xs text-rose-900 flex items-start gap-2">
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <div>
                      <span className="font-bold">Notice:</span> {selectedDraft.errorMessage}
                    </div>
                  </div>
                )}

                {selectedDraft.inspection.hasTextOverlayOrAd && (
                  <div className="bg-orange-50 border-2 border-[#EA580C]/45 rounded-xl p-3.5 text-xs text-[#231109] space-y-2">
                    <div className="font-bold flex items-center gap-1.5 text-[#C2410C]">
                      <AlertTriangle className="w-4 h-4" />
                      <span>Promotional Text / Ad Layout Detected in Uploaded Photo</span>
                    </div>
                    <p>{selectedDraft.inspection.adWarningReason || 'This image contains promotional text or flyer design elements around the product.'}</p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          patchLocalDraft(selectedDraft.id, (prev) => ({
                            ...prev,
                            image: { ...prev.image, hasAdOverlayDecision: 'keep_original' },
                          }))
                        }
                        className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                          selectedDraft.image.hasAdOverlayDecision === 'keep_original'
                            ? 'bg-[#2A1208] text-white border-[#2A1208]'
                            : 'bg-white text-[#231109] border-[#F0D6C4]'
                        }`}
                      >
                        Keep Original Image
                      </button>
                      <button
                        type="button"
                        disabled={!writesAllowed}
                        onClick={() => triggerImageAction('extract_product_only', selectedDraft)}
                        className="px-3 py-1.5 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Crop className="w-3.5 h-3.5" />
                        <span>Extract Product Only (With Permission)</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* DEDICATED SEPARATED IMAGE AREA + 10 SEPARATE IMAGE PERMISSION CONTROLS */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                  {/* Strict Separated Image Container — Zero Text/Badges Over Photo */}
                  <div className="md:col-span-5 space-y-2">
                    <div className="aspect-square bg-[#FFF9F5] border border-[#F0D6C4] rounded-2xl p-4 flex items-center justify-center overflow-hidden">
                      <img
                        src={selectedDraft.image.activeUrl || selectedDraft.image.originalUrl}
                        alt={selectedDraft.english.altText || selectedDraft.fileName}
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                    <div className="bg-[#FFF9F5] border border-[#F0D6C4] rounded-xl px-3 py-2 text-[11px] text-[#5C3D2E] flex flex-wrap items-center justify-between gap-1">
                      <span>
                        Variant: <strong className="uppercase">{selectedDraft.image.activeVariant}</strong> (
                        {formatBytesHuman(selectedDraft.image.activeSizeBytes)})
                      </span>
                      <span
                        className={`font-bold ${
                          selectedDraft.image.imageApproved ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {selectedDraft.image.imageApproved ? 'Image Approved' : 'Unapproved'}
                      </span>
                    </div>
                  </div>

                  {/* 10 Individual Image Permission Buttons */}
                  <div className="md:col-span-7 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#5C3D2E]">
                        10 Separate Image Permission Controls
                      </h4>
                      <span className="text-[10px] font-mono text-[#8C5B3E]">
                        Original: {formatBytesHuman(selectedDraft.image.originalSizeBytes)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { key: 'analyze_image', label: '1. Analyze Image', icon: Sparkles, readOnlyOk: true },
                        { key: 'generate_details', label: '2. Generate Product Details', icon: RefreshCw, readOnlyOk: false },
                        { key: 'extract_product_only', label: '3. Extract Product Only', icon: Crop, readOnlyOk: false },
                        { key: 'optimize_size', label: '4. Optimize File Size', icon: Minimize2, readOnlyOk: false },
                        { key: 'convert_webp', label: '5. Convert to WebP', icon: FileImage, readOnlyOk: false },
                        { key: 'edit_image', label: '6. Edit Image', icon: Sliders, readOnlyOk: false },
                        { key: 'replace_image', label: '7. Replace Image', icon: Upload, readOnlyOk: false },
                        { key: 'preview_image', label: '8. Preview Image', icon: Eye, readOnlyOk: true },
                        { key: 'approve_image', label: '9. Approve Image', icon: CheckCircle2, readOnlyOk: false },
                        { key: 'restore_original', label: '10. Restore Original', icon: RotateCcw, readOnlyOk: false },
                      ].map((btn) => {
                        const Icon = btn.icon;
                        const disabled = btn.readOnlyOk
                          ? false
                          : !writesAllowed;
                        return (
                          <button
                            key={btn.key}
                            type="button"
                            disabled={disabled}
                            onClick={() => triggerImageAction(btn.key, selectedDraft)}
                            className="min-h-[38px] px-2.5 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] hover:bg-[#FFF1E6] hover:border-[#C2410C]/45 text-[#231109] text-[11px] font-semibold flex items-center gap-2 text-left cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                          >
                            <Icon className="w-3.5 h-3.5 text-[#C2410C] shrink-0" />
                            <span className="truncate">{btn.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Missing Info & Visible Label Findings */}
                    {selectedDraft.inspection.missingInfo.length > 0 && (
                      <div className="bg-amber-50/75 border border-amber-200 rounded-xl p-3 text-[11px] text-amber-950 space-y-1">
                        <span className="font-bold block">
                          Owner Input Still Needed (AI Did Not Guess):
                        </span>
                        <ul className="list-disc pl-4 space-y-0.5">
                          {selectedDraft.inspection.missingInfo.map((m, idx) => (
                            <li key={idx}>{m}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

                {/* Owner-Verified Commercial Fields (Never Auto-Invented) */}
                <div className="bg-[#FFF9F5] border border-[#F0D6C4] rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#231109]">
                      Owner-Verified Price, Stock & Packaging Details (Never Invented by AI)
                    </h4>
                    <span className="text-[10px] font-mono text-[#8C5B3E]">Manual Owner Entry</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="font-semibold text-[#5C3D2E] block">Sale Price (PKR) *</span>
                      <input
                        type="number"
                        min={0}
                        value={selectedDraft.ownerPricePkr ?? ''}
                        onChange={(e) =>
                          patchLocalDraft(selectedDraft.id, (p) => ({
                            ...p,
                            ownerPricePkr: e.target.value ? Number(e.target.value) : undefined,
                          }))
                        }
                        placeholder="e.g. 450"
                        className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white font-mono"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-[#5C3D2E] block">Regular Price (PKR)</span>
                      <input
                        type="number"
                        min={0}
                        value={selectedDraft.ownerRegularPricePkr ?? ''}
                        onChange={(e) =>
                          patchLocalDraft(selectedDraft.id, (p) => ({
                            ...p,
                            ownerRegularPricePkr: e.target.value ? Number(e.target.value) : undefined,
                          }))
                        }
                        placeholder="e.g. 550"
                        className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white font-mono"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-[#5C3D2E] block">Weight / Net Volume</span>
                      <input
                        type="text"
                        value={selectedDraft.ownerWeightOrSize ?? selectedDraft.inspection.detectedPackagingSizeOrText}
                        onChange={(e) =>
                          patchLocalDraft(selectedDraft.id, (p) => ({
                            ...p,
                            ownerWeightOrSize: e.target.value,
                          }))
                        }
                        placeholder="e.g. 100g or 200ml"
                        className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-[#5C3D2E] block">Stock Status</span>
                      <select
                        value={selectedDraft.ownerInStock === false ? 'out' : 'in'}
                        onChange={(e) =>
                          patchLocalDraft(selectedDraft.id, (p) => ({
                            ...p,
                            ownerInStock: e.target.value === 'in',
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white font-semibold"
                      >
                        <option value="in">In Stock</option>
                        <option value="out">Out of Stock</option>
                      </select>
                    </label>
                  </div>
                </div>

                {/* English & Urdu Bilingual Catalog Form */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* English Column */}
                  <div className="space-y-3 bg-[#FFF9F5]/60 border border-[#F0D6C4] rounded-2xl p-4">
                    <h4 className="font-bold text-[#231109] border-b border-[#F0D6C4] pb-2">
                      English Product Details & Category
                    </h4>
                    <label className="block space-y-1">
                      <span className="font-semibold text-[#5C3D2E]">Product Name (EN)</span>
                      <input
                        type="text"
                        value={selectedDraft.english.name}
                        onChange={(e) =>
                          patchLocalDraft(selectedDraft.id, (p) => ({
                            ...p,
                            english: { ...p.english, name: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white"
                      />
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <label className="block space-y-1">
                        <span className="font-semibold text-[#5C3D2E]">Existing Category</span>
                        <select
                          value={selectedDraft.english.categoryId}
                          onChange={(e) => {
                            const cat = allCategoryOptions.find((c) => c.id === e.target.value);
                            patchLocalDraft(selectedDraft.id, (p) => ({
                              ...p,
                              english: {
                                ...p.english,
                                categoryId: e.target.value,
                                categoryLabel: cat?.labelEnglish || e.target.value,
                              },
                            }));
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white"
                        >
                          {allCategoryOptions.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.labelEnglish}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block space-y-1">
                        <span className="font-semibold text-[#5C3D2E]">Subcategory</span>
                        <input
                          type="text"
                          value={selectedDraft.english.subcategory}
                          onChange={(e) =>
                            patchLocalDraft(selectedDraft.id, (p) => ({
                              ...p,
                              english: { ...p.english, subcategory: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white"
                        />
                      </label>
                    </div>

                    <label className="block space-y-1">
                      <span className="font-semibold text-[#5C3D2E]">Short Description (EN)</span>
                      <textarea
                        rows={2}
                        value={selectedDraft.english.shortDescription}
                        onChange={(e) =>
                          patchLocalDraft(selectedDraft.id, (p) => ({
                            ...p,
                            english: { ...p.english, shortDescription: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="font-semibold text-[#5C3D2E]">Long Description (EN)</span>
                      <textarea
                        rows={4}
                        value={selectedDraft.english.longDescription}
                        onChange={(e) =>
                          patchLocalDraft(selectedDraft.id, (p) => ({
                            ...p,
                            english: { ...p.english, longDescription: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="font-semibold text-[#5C3D2E]">Tags (comma-separated)</span>
                      <input
                        type="text"
                        value={selectedDraft.english.tags.join(', ')}
                        onChange={(e) =>
                          patchLocalDraft(selectedDraft.id, (p) => ({
                            ...p,
                            english: {
                              ...p.english,
                              tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white"
                      />
                    </label>
                  </div>

                  {/* Urdu & SEO Column */}
                  <div className="space-y-3 bg-[#FFF9F5]/60 border border-[#F0D6C4] rounded-2xl p-4">
                    <h4 className="font-bold text-[#231109] border-b border-[#F0D6C4] pb-2">
                      Urdu Translation (اردو) & Technical SEO
                    </h4>

                    <label className="block space-y-1">
                      <span className="font-semibold text-[#5C3D2E]">پروڈکٹ کا نام (Urdu)</span>
                      <input
                        type="text"
                        dir="rtl"
                        value={selectedDraft.urdu.name}
                        onChange={(e) =>
                          patchLocalDraft(selectedDraft.id, (p) => ({
                            ...p,
                            urdu: { ...p.urdu, name: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white font-urdu text-sm"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="font-semibold text-[#5C3D2E]">مختصر تفصیل (Urdu)</span>
                      <textarea
                        rows={2}
                        dir="rtl"
                        value={selectedDraft.urdu.shortDescription}
                        onChange={(e) =>
                          patchLocalDraft(selectedDraft.id, (p) => ({
                            ...p,
                            urdu: { ...p.urdu, shortDescription: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white font-urdu text-sm"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="font-semibold text-[#5C3D2E]">مکمل تفصیل (Urdu)</span>
                      <textarea
                        rows={3}
                        dir="rtl"
                        value={selectedDraft.urdu.longDescription}
                        onChange={(e) =>
                          patchLocalDraft(selectedDraft.id, (p) => ({
                            ...p,
                            urdu: { ...p.urdu, longDescription: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white font-urdu text-sm"
                      />
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <label className="block space-y-1">
                        <span className="font-semibold text-[#5C3D2E]">SEO Title</span>
                        <input
                          type="text"
                          value={selectedDraft.english.seoTitle}
                          onChange={(e) =>
                            patchLocalDraft(selectedDraft.id, (p) => ({
                              ...p,
                              english: { ...p.english, seoTitle: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-semibold text-[#5C3D2E]">SEO URL Slug</span>
                        <input
                          type="text"
                          value={selectedDraft.english.seoSlug}
                          onChange={(e) =>
                            patchLocalDraft(selectedDraft.id, (p) => ({
                              ...p,
                              english: { ...p.english, seoSlug: normalizeSlug(e.target.value) },
                            }))
                          }
                          className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white font-mono"
                        />
                      </label>
                    </div>

                    <label className="block space-y-1">
                      <span className="font-semibold text-[#5C3D2E]">Meta Description & Alt Text (EN / UR)</span>
                      <input
                        type="text"
                        value={selectedDraft.english.seoDescription}
                        onChange={(e) =>
                          patchLocalDraft(selectedDraft.id, (p) => ({
                            ...p,
                            english: { ...p.english, seoDescription: e.target.value },
                          }))
                        }
                        placeholder="SEO Meta Description"
                        className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white mb-1.5"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={selectedDraft.english.altText}
                          onChange={(e) =>
                            patchLocalDraft(selectedDraft.id, (p) => ({
                              ...p,
                              english: { ...p.english, altText: e.target.value },
                            }))
                          }
                          placeholder="Image Alt Text (EN)"
                          className="w-full px-3 py-1.5 rounded-lg border border-[#F0D6C4] bg-white"
                        />
                        <input
                          type="text"
                          dir="rtl"
                          value={selectedDraft.urdu.altText}
                          onChange={(e) =>
                            patchLocalDraft(selectedDraft.id, (p) => ({
                              ...p,
                              urdu: { ...p.urdu, altText: e.target.value },
                            }))
                          }
                          placeholder="تصویر Alt ٹیکسٹ (اردو)"
                          className="w-full px-3 py-1.5 rounded-lg border border-[#F0D6C4] bg-white font-urdu"
                        />
                      </div>
                    </label>
                  </div>
                </div>

                {/* Strict Draft -> Approve -> Publish Action Bar */}
                <div className="pt-3 border-t border-[#F0D6C4] flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!writesAllowed}
                      onClick={() =>
                        requestOwnerApproval({
                          actionKey: 'save_draft',
                          actionLabel: 'Save Product Draft (Unpublished)',
                          targetName: selectedDraft.english.name || selectedDraft.fileName,
                          changesSummary: [
                            `Save bilingual English/Urdu details and ${selectedDraft.image.activeVariant} image to draft archive.`,
                            'Product remains hidden from live public storefront.',
                          ],
                          affectsLiveWebsite: false,
                          liveImpactNote: 'Draft only — public visitors cannot see drafts.',
                          reversible: true,
                          onApprove: async () => {
                            await commitDraftAfterApproval({ ...selectedDraft, status: 'draft' });
                            showToast('Draft saved safely.');
                          },
                        })
                      }
                      className="min-h-[40px] px-4 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] hover:bg-[#FFF1E6] text-[#231109] text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                    >
                      <Save className="w-4 h-4 text-[#C2410C]" />
                      <span>Save Draft</span>
                    </button>

                    <button
                      type="button"
                      disabled={!writesAllowed}
                      onClick={() =>
                        requestOwnerApproval({
                          actionKey: 'approve_draft',
                          actionLabel: 'Approve Product Draft for Publishing',
                          targetName: selectedDraft.english.name || selectedDraft.fileName,
                          changesSummary: [
                            `Approve draft "${selectedDraft.english.name}" under category "${selectedDraft.english.categoryLabel}".`,
                            'Does NOT publish yet — clicking Publish is a separate final confirmation.',
                          ],
                          affectsLiveWebsite: false,
                          liveImpactNote: 'Marks draft Approved internally.',
                          reversible: true,
                          onApprove: async () => {
                            await commitDraftAfterApproval({ ...selectedDraft, status: 'approved' });
                            showToast('Draft marked Approved.');
                          },
                        })
                      }
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-[#2A1208] hover:bg-[#3F1D0E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                      <span>Approve Draft</span>
                    </button>

                    <button
                      type="button"
                      disabled={!writesAllowed}
                      onClick={() =>
                        requestOwnerApproval({
                          actionKey: 'delete_draft',
                          actionLabel: 'Delete AI Product Draft',
                          targetName: selectedDraft.english.name || selectedDraft.fileName,
                          changesSummary: [
                            'Remove this uncommitted draft from AI queue and Firestore /aiDrafts.',
                            'Existing published live products remain untouched.',
                          ],
                          affectsLiveWebsite: false,
                          liveImpactNote: 'Draft archive only.',
                          reversible: false,
                          onApprove: async () => {
                            await deleteAiDraftApi(adminToken, selectedDraft.id).catch(() => {});
                            deleteAiDraftFromFirestore(selectedDraft.id).catch(() => {});
                            const next = drafts.filter((d) => d.id !== selectedDraft.id);
                            setDrafts(next);
                            setSelectedDraftId(next[0]?.id || '');
                            showToast('Draft deleted.');
                          },
                        })
                      }
                      className="min-h-[40px] px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Delete Draft</span>
                    </button>
                  </div>

                  {/* Separate Final Publish Action */}
                  <button
                    type="button"
                    disabled={!writesAllowed}
                    onClick={() => {
                      if (!selectedDraft.ownerPricePkr || selectedDraft.ownerPricePkr <= 0) {
                        showToast('Please enter an Owner-Verified Sale Price (PKR) before publishing.');
                        return;
                      }
                      requestOwnerApproval({
                        actionKey: 'publish_live_product',
                        actionLabel: 'Publish Product Live to Storefront',
                        targetName: selectedDraft.english.name,
                        changesSummary: [
                          `Publish "${selectedDraft.english.name}" / "${selectedDraft.urdu.name || selectedDraft.english.name}"`,
                          `Category: ${selectedDraft.english.categoryLabel} | Sale Price: Rs. ${selectedDraft.ownerPricePkr}`,
                          `Active image: ${selectedDraft.image.activeVariant} (${formatBytesHuman(selectedDraft.image.activeSizeBytes)})`,
                        ],
                        affectsLiveWebsite: true,
                        liveImpactNote: 'Adds this product immediately to the public SH Miracle Naturals storefront.',
                        reversible: true,
                        onApprove: () => handlePublishDraftToStore(selectedDraft),
                      });
                    }}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-45"
                  >
                    <Send className="w-4 h-4" />
                    <span>Publish to Live Store</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: APPROVAL ACTIVITY LOG */}
      {subTab === 'logs' && (
        <div className="bg-white border border-[#F0D6C4] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-[#231109]">
                Immutable Approval & Activity Audit Log
              </h3>
              <p className="text-xs text-[#5C3D2E]">
                Every action requested, owner approval/rejection/cancellation, Master Permission toggle, and Emergency Stop is recorded permanently.
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                const fresh = await fetchAiLogsApi(adminToken).catch(() => null);
                if (fresh) setLogs(fresh);
                showToast('Activity logs refreshed.');
              }}
              className="px-3 py-1.5 rounded-lg border border-[#F0D6C4] bg-[#FFF9F5] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Logs</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#F0D6C4] text-[10px] font-mono uppercase tracking-wider text-[#8C5B3E]">
                  <th className="py-2.5 pr-3">Timestamp</th>
                  <th className="py-2.5 pr-3">Action Requested</th>
                  <th className="py-2.5 pr-3">Target</th>
                  <th className="py-2.5 pr-3">Owner Decision</th>
                  <th className="py-2.5 pr-3">Completion</th>
                  <th className="py-2.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0D6C4]/60">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[#8C5B3E]">
                      No approval activity recorded yet.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#FFF9F5]">
                      <td className="py-2.5 pr-3 font-mono text-[11px] whitespace-nowrap text-[#5C3D2E]">
                        {new Date(log.timestamp).toLocaleString('en-PK', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </td>
                      <td className="py-2.5 pr-3 font-bold text-[#231109]">{log.actionRequested}</td>
                      <td className="py-2.5 pr-3 text-[#5C3D2E]">{log.targetName}</td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase font-bold ${
                            log.approvalStatus === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : log.approvalStatus === 'rejected' || log.approvalStatus === 'blocked'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {log.approvalStatus}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase font-bold ${
                            log.completionStatus === 'completed'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : log.completionStatus === 'interrupted'
                              ? 'bg-orange-100 text-orange-900'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {log.completionStatus}
                        </span>
                      </td>
                      <td className="py-2.5 text-[#5C3D2E] max-w-md break-words">
                        {log.details || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: DOWNLOAD UPDATED WEBSITE ZIP & SETUP GUIDE */}
      {subTab === 'export' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-[#F0D6C4] rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#2A1208] text-orange-300 flex items-center justify-center">
                <FileArchive className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-sm sm:text-base font-bold text-[#231109]">
                  Download Clean Updated Website (.zip)
                </h3>
                <p className="text-xs text-[#5C3D2E]">
                  Complete production-ready source package with AI Product Upload Agent & Master Approval System.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                disabled={zipDownloading}
                onClick={async () => {
                  setZipDownloading(true);
                  try {
                    await downloadProjectZipApi(adminToken);
                    showToast('Updated website ZIP archive download started!');
                  } catch (err: any) {
                    showToast(err?.message || 'ZIP export unavailable.');
                  } finally {
                    setZipDownloading(false);
                  }
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                <span>{zipDownloading ? 'Downloading ZIP...' : 'Download Updated Project (.zip)'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const blob = new Blob(
                    [JSON.stringify({ exportedAt: new Date().toISOString(), drafts, logs }, null, 2)],
                    { type: 'application/json' }
                  );
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `sh-miracle-ai-backup-${new Date().toISOString().slice(0, 10)}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                  showToast('Drafts & audit log JSON backup downloaded.');
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] hover:bg-[#FFF1E6] text-[#231109] text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#C2410C]" />
                <span>Export Drafts & Logs Backup (.json)</span>
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#F0D6C4] rounded-2xl p-5 space-y-3 text-xs text-[#5C3D2E]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#231109] font-bold text-sm">
                <BookOpen className="w-4 h-4 text-[#C2410C]" />
                <span>Environment & Security Setup Summary</span>
              </div>

              <button
                type="button"
                disabled={healthStatus.checking}
                onClick={async () => {
                  setHealthStatus({ checking: true });
                  try {
                    const info = await fetchAiHealthStatusApi();
                    setHealthStatus({
                      checking: false,
                      runtime: info.runtime,
                      geminiConfigured: info.geminiConfigured,
                      hint: info.hint,
                    });
                  } catch (err: any) {
                    setHealthStatus({
                      checking: false,
                      error: err?.message || 'Health check failed on static host.',
                    });
                  }
                }}
                className="min-h-[34px] px-3 py-1.5 rounded-lg border border-[#F0D6C4] bg-[#FFF9F5] hover:bg-[#FFF1E6] text-[#231109] font-bold text-[11px] flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#C2410C] ${healthStatus.checking ? 'animate-spin' : ''}`} />
                <span>{healthStatus.checking ? 'Checking...' : 'Check Live AI Connection'}</span>
              </button>
            </div>

            {!healthStatus.checking && (healthStatus.runtime || healthStatus.error) && (
              <div
                className={`p-3 rounded-xl border text-[11px] space-y-1 ${
                  healthStatus.geminiConfigured
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-300 text-amber-950'
                }`}
              >
                {healthStatus.error ? (
                  <p className="font-semibold">{healthStatus.error}</p>
                ) : (
                  <>
                    <p className="font-bold">
                      Runtime: <span className="font-mono">{healthStatus.runtime}</span> · Gemini Key:{' '}
                      {healthStatus.geminiConfigured ? 'Configured & Ready' : 'Missing in Host Environment'}
                    </p>
                    {healthStatus.hint && <p>{healthStatus.hint}</p>}
                  </>
                )}
              </div>
            )}

            <ul className="space-y-1.5 list-disc pl-5">
              <li>
                <strong>Gemini API Key (Netlify):</strong> In Netlify Dashboard go to{' '}
                <strong>Site configuration → Environment variables</strong>, add{' '}
                <code>GEMINI_API_KEY</code> (with <strong>Functions</strong> / <strong>All scopes</strong> checked), and then run{' '}
                <strong>Deploys → Trigger deploy → Clear cache and deploy site</strong>.
              </li>
              <li>
                <strong>Netlify Serverless Functions:</strong> <code>netlify.toml</code> + <code>netlify/functions/</code> power live <code>/api/agent/chat</code> and <code>/api/admin/ai-agent/analyze-image</code> on <code>sh-naturals.netlify.app</code>.
              </li>
              <li>
                <strong>Admin Login & Firestore Rules:</strong> Email & Password strictly enforced for Owner (<code>alijang6629@gmail.com</code>). Collections <code>/aiDrafts</code> and append-only <code>/aiApprovalLogs</code> block Google OAuth & unauthorized writes.
              </li>
              <li>
                <strong>Documentation:</strong> Complete setup guide included in <code>AI_PRODUCT_AGENT_GUIDE.md</code> inside the project root and ZIP archive.
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Modal */}
      <AdminAiApprovalModal
        proposal={pendingProposal}
        onConfirmApprove={handleModalApprove}
        onReject={handleModalReject}
        onCancel={handleModalCancel}
      />

      {/* Image Preview & Non-Destructive Extract/Edit Modal */}
      <AdminAiImageToolsModal
        mode={imageModalState.mode}
        draft={imageModalState.draft}
        onClose={() => setImageModalState({ mode: null, draft: null })}
        onRequestSaveImage={(result) => {
          const targetDraft = imageModalState.draft;
          setImageModalState({ mode: null, draft: null });
          if (!targetDraft) return;
          requestOwnerApproval({
            actionKey: result.actionKey,
            actionLabel: result.actionLabel,
            targetName: targetDraft.english.name || targetDraft.fileName,
            changesSummary: result.detailsSummary,
            affectsLiveWebsite: false,
            liveImpactNote: 'Saves processed image as a separate draft copy; original preserved untouched.',
            reversible: true,
            onApprove: async () => {
              const serverVariant =
                result.actionKey === 'extract_product_only' ? 'extracted' : 'edited';
              const up = await uploadAiAssetApi(adminToken, {
                dataUrl: result.dataUrl,
                key: targetDraft.english.seoSlug || targetDraft.id,
                variant: serverVariant,
              }).catch(() => ({ url: result.dataUrl, sizeBytes: result.sizeBytes }));

              patchLocalDraft(targetDraft.id, (prev) => ({
                ...prev,
                image: {
                  ...prev.image,
                  activeUrl: up.url,
                  activeVariant: serverVariant,
                  activeSizeBytes: up.sizeBytes,
                  hasAdOverlayDecision:
                    result.actionKey === 'extract_product_only'
                      ? 'extract_product_only'
                      : prev.image.hasAdOverlayDecision,
                },
              }));
              showToast('Processed product photo saved safely. Original preserved.');
            },
          });
        }}
      />
    </div>
  );
};
