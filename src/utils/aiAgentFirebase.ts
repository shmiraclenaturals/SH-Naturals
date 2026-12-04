import {
  collection,
  doc,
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

export async function saveAiDraftToFirestore(draft: AiProductDraft): Promise<void> {
  if (!isPasswordAuthenticatedAdmin()) return;
  const user = auth.currentUser!;
  const path = `aiDrafts/${draft.id}`;
  try {
    // Strip multi-MB base64 originalDataUrl if activeUrl is already hosted under /uploads/ or compact
    const compactOriginalUrl =
      draft.image.originalUrl && !draft.image.originalUrl.startsWith('data:')
        ? draft.image.originalUrl
        : draft.image.originalUrl.slice(0, 120000);
    const compactActiveUrl =
      draft.image.activeUrl && !draft.image.activeUrl.startsWith('data:')
        ? draft.image.activeUrl
        : draft.image.activeUrl.slice(0, 120000);

    await setDoc(doc(db, 'aiDrafts', draft.id), {
      id: draft.id,
      fileName: draft.fileName,
      imageHash: draft.imageHash,
      status: draft.status,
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
        imageApproved: draft.image.imageApproved,
        originalMimeType: draft.image.originalMimeType,
        originalSizeBytes: draft.image.originalSizeBytes,
        activeSizeBytes: draft.image.activeSizeBytes,
      },
      createdAt: draft.createdAt,
      updatedAt: serverTimestamp(),
      updatedBy: user.email || '',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteAiDraftFromFirestore(draftId: string): Promise<void> {
  if (!isPasswordAuthenticatedAdmin()) return;
  const path = `aiDrafts/${draftId}`;
  try {
    await deleteDoc(doc(db, 'aiDrafts', draftId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function appendAiLogToFirestore(entry: AiApprovalLogEntry): Promise<void> {
  if (!isPasswordAuthenticatedAdmin()) return;
  const user = auth.currentUser!;
  const path = `aiApprovalLogs/${entry.id}`;
  try {
    await setDoc(doc(db, 'aiApprovalLogs', entry.id), {
      id: entry.id,
      actionRequested: entry.actionRequested.slice(0, 120),
      targetName: entry.targetName.slice(0, 160),
      approvalStatus: entry.approvalStatus,
      completionStatus: entry.completionStatus,
      details: (entry.details || '').slice(0, 500),
      actorUid: user.uid,
      actorEmail: user.email || entry.actorEmail || '',
      timestamp: entry.timestamp,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function loadAiLogsFromFirestore(): Promise<AiApprovalLogEntry[]> {
  if (!isPasswordAuthenticatedAdmin()) return [];
  try {
    const q = query(
      collection(db, 'aiApprovalLogs'),
      orderBy('timestamp', 'desc'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AiApprovalLogEntry);
  } catch {
    return [];
  }
}
