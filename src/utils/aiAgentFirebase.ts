import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  orderBy,
  query,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { AiApprovalLogEntry, AiProductDraft } from '../types/aiAgent';

function isPasswordAuthenticatedAdmin(): boolean {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  return user.providerData?.some((p) => p.providerId === 'password') ?? false;
}

function sanitizeFirestoreDocId(rawId: string, prefix: string): string {
  const cleaned = String(rawId || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  return cleaned || `${prefix}_${Date.now()}`;
}

export async function saveAiDraftToFirestore(draft: AiProductDraft): Promise<void> {
  if (!isPasswordAuthenticatedAdmin()) return;
  const user = auth.currentUser!;
  const draftId = sanitizeFirestoreDocId(draft.id, 'aidraft');
  const path = `aiDrafts/${draftId}`;
  try {
    const draftRef = doc(db, 'aiDrafts', draftId);
    const existingSnap = await getDoc(draftRef).catch(() => null);
    const createdByUid =
      existingSnap && existingSnap.exists() && existingSnap.data()?.createdByUid
        ? String(existingSnap.data()?.createdByUid)
        : user.uid;

    // Keep stored URLs well inside Firestore's 1 MB document size budget
    const compactOriginalUrl =
      draft.image.originalUrl && !draft.image.originalUrl.startsWith('data:')
        ? draft.image.originalUrl
        : draft.image.originalUrl.slice(0, 180000);
    const compactActiveUrl =
      draft.image.activeUrl && !draft.image.activeUrl.startsWith('data:')
        ? draft.image.activeUrl
        : draft.image.activeUrl.slice(0, 180000);

    const status = ['draft', 'approved', 'rejected', 'published'].includes(draft.status)
      ? draft.status
      : 'draft';

    const category = String(draft.english?.categoryId || 'soaps').slice(0, 80);
    const subcategory = String(draft.english?.subcategory || '').slice(0, 80);
    const slug = String(draft.english?.seoSlug || draftId).slice(0, 140);

    await setDoc(draftRef, {
      draftId,
      createdByUid,
      slug,
      category,
      subcategory,
      status,
      approved: status === 'approved' || status === 'published',
      payload: {
        id: draftId,
        fileName: String(draft.fileName || '').slice(0, 200),
        imageHash: String(draft.imageHash || '').slice(0, 64),
        queueState: draft.queueState || 'ready',
        status,
        duplicateReason: draft.duplicateReason || '',
        adOverlayWarning: Boolean(draft.adOverlayWarning),
        english: draft.english,
        urdu: draft.urdu,
        inspection: draft.inspection,
        ownerPricePkr: draft.ownerPricePkr ?? null,
        ownerRegularPricePkr: draft.ownerRegularPricePkr ?? null,
        ownerWeightOrSize: draft.ownerWeightOrSize || '',
        ownerInStock: draft.ownerInStock ?? true,
        ownerVerifiedIngredients: draft.ownerVerifiedIngredients || '',
        image: {
          originalUrl: compactOriginalUrl,
          activeUrl: compactActiveUrl,
          activeVariant: draft.image.activeVariant,
          imageApproved: Boolean(draft.image.imageApproved),
          originalMimeType: draft.image.originalMimeType,
          originalSizeBytes: draft.image.originalSizeBytes,
          originalWidth: draft.image.originalWidth,
          originalHeight: draft.image.originalHeight,
          activeSizeBytes: draft.image.activeSizeBytes,
          hasAdOverlayDecision: draft.image.hasAdOverlayDecision ?? null,
        },
        createdAt: draft.createdAt || Date.now(),
        updatedAt: Date.now(),
        updatedBy: user.email || '',
        publishedProductId: draft.publishedProductId ?? null,
      },
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadAiDraftsFromFirestore(): Promise<AiProductDraft[]> {
  if (!isPasswordAuthenticatedAdmin()) return [];
  try {
    const q = query(collection(db, 'aiDrafts'), orderBy('updatedAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as Record<string, any>;
        const payload = (data?.payload && typeof data.payload === 'object' ? data.payload : data) as Record<
          string,
          any
        >;
        if (!payload?.english || !payload?.image) return null;
        return {
          ...payload,
          id: String(payload.id || data.draftId || d.id),
          image: {
            ...payload.image,
            originalDataUrl: payload.image.originalUrl || '',
          },
          updatedAt:
            typeof data.updatedAt?.toMillis === 'function'
              ? data.updatedAt.toMillis()
              : Number(payload.updatedAt || Date.now()),
        } as AiProductDraft;
      })
      .filter((x): x is AiProductDraft => Boolean(x));
  } catch {
    return [];
  }
}

export async function deleteAiDraftFromFirestore(draftId: string): Promise<void> {
  if (!isPasswordAuthenticatedAdmin()) return;
  const cleanId = sanitizeFirestoreDocId(draftId, 'aidraft');
  const path = `aiDrafts/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'aiDrafts', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

function mapApprovalStatusForRules(
  raw: AiApprovalLogEntry['approvalStatus']
): 'approved' | 'rejected' | 'cancelled' | 'stopped' | 'blocked' {
  if (raw === 'approved' || raw === 'rejected' || raw === 'cancelled' || raw === 'blocked') {
    return raw;
  }
  return 'stopped';
}

function mapCompletionStatusForRules(
  raw: AiApprovalLogEntry['completionStatus']
): 'completed' | 'failed' | 'stopped' | 'pending' | 'blocked' {
  if (raw === 'interrupted') return 'stopped';
  if (raw === 'completed' || raw === 'failed' || raw === 'pending' || raw === 'blocked') {
    return raw;
  }
  return 'stopped';
}

export async function appendAiLogToFirestore(entry: AiApprovalLogEntry): Promise<void> {
  if (!isPasswordAuthenticatedAdmin()) return;
  const user = auth.currentUser!;
  const logId = sanitizeFirestoreDocId(entry.id, 'ailog');
  const path = `aiApprovalLogs/${logId}`;
  try {
    await setDoc(doc(db, 'aiApprovalLogs', logId), {
      logId,
      actorUid: user.uid,
      actorEmail: (user.email || entry.actorEmail || '').slice(0, 120),
      actionRequested: String(entry.actionRequested || 'AI Agent Action').slice(0, 120),
      targetName: String(entry.targetName || 'Workspace').slice(0, 200),
      approvalStatus: mapApprovalStatusForRules(entry.approvalStatus),
      completionStatus: mapCompletionStatusForRules(entry.completionStatus),
      details: String(entry.details || '').slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function loadAiLogsFromFirestore(): Promise<AiApprovalLogEntry[]> {
  if (!isPasswordAuthenticatedAdmin()) return [];
  try {
    const q = query(collection(db, 'aiApprovalLogs'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, any>;
      const rawTimestamp =
        typeof data.createdAt?.toMillis === 'function'
          ? data.createdAt.toMillis()
          : Number(data.timestamp || Date.now());
      const rawCompletion = String(data.completionStatus || 'completed');
      return {
        id: String(data.logId || data.id || d.id),
        actionRequested: String(data.actionRequested || 'AI Agent Action'),
        targetName: String(data.targetName || 'Workspace'),
        approvalStatus: (data.approvalStatus || 'approved') as AiApprovalLogEntry['approvalStatus'],
        completionStatus: (rawCompletion === 'stopped'
          ? 'interrupted'
          : rawCompletion) as AiApprovalLogEntry['completionStatus'],
        details: String(data.details || ''),
        actorEmail: String(data.actorEmail || ''),
        timestamp: rawTimestamp,
      };
    });
  } catch {
    return [];
  }
}
