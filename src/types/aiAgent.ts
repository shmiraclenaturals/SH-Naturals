export type AiDraftStatus = 'draft' | 'approved' | 'rejected' | 'published';

export type AiQueueState =
  | 'queued'
  | 'analyzing'
  | 'ready'
  | 'failed'
  | 'stopped'
  | 'duplicate';

export type AiImageActionType =
  | 'analyze_image'
  | 'generate_details'
  | 'extract_product_only'
  | 'optimize_size'
  | 'convert_webp'
  | 'edit_image'
  | 'replace_image'
  | 'preview_image'
  | 'approve_image'
  | 'restore_original';

export interface ProductBoundingBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
}

export interface AiEnglishProductData {
  name: string;
  shortDescription: string;
  longDescription: string;
  categoryId: string;
  categoryLabel: string;
  subcategory: string;
  tags: string[];
  searchKeywords: string[];
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string[];
  seoSlug: string;
  altText: string;
}

export interface AiUrduProductData {
  name: string;
  shortDescription: string;
  longDescription: string;
  altText: string;
}

export interface AiInspectionReport {
  visibleText: string[];
  detectedPackagingSizeOrText: string;
  hasTextOverlayOrAd: boolean;
  adWarningReason: string;
  productBoundingBox?: ProductBoundingBox | null;
  uncertainCategory: boolean;
  suggestedCategoryReason: string;
  missingInfo: string[];
  unverifiedClaims: string[];
}

export interface AiProductImageState {
  originalDataUrl: string;
  originalUrl: string;
  originalMimeType: string;
  originalSizeBytes: number;
  originalWidth: number;
  originalHeight: number;
  activeUrl: string;
  activeVariant: 'original' | 'optimized' | 'webp' | 'extracted' | 'edited' | 'replaced';
  activeSizeBytes: number;
  imageApproved: boolean;
  hasAdOverlayDecision?: 'keep_original' | 'extract_product_only' | null;
}

export interface AiProductDraft {
  id: string;
  fileName: string;
  imageHash: string;
  queueState: AiQueueState;
  status: AiDraftStatus;
  errorMessage?: string;
  duplicateReason?: string;
  adOverlayWarning?: boolean;
  image: AiProductImageState;
  english: AiEnglishProductData;
  urdu: AiUrduProductData;
  inspection: AiInspectionReport;
  // Manual owner-verified commercial fields (AI NEVER invents these)
  ownerPricePkr?: number;
  ownerRegularPricePkr?: number;
  ownerWeightOrSize?: string;
  ownerInStock?: boolean;
  ownerVerifiedIngredients?: string;
  createdAt: number;
  updatedAt: number;
  updatedBy?: string;
  publishedProductId?: string | number;
}

export interface AiApprovalLogEntry {
  id: string;
  actionRequested: string;
  targetName: string;
  approvalStatus: 'approved' | 'rejected' | 'cancelled' | 'blocked' | 'system';
  completionStatus: 'completed' | 'failed' | 'interrupted' | 'blocked' | 'pending';
  details?: string;
  actorEmail?: string;
  timestamp: number;
}

export interface MasterPermissionState {
  masterPermissionEnabled: boolean;
  emergencyStopActive: boolean;
  updatedAt: number;
  updatedBy: string;
}

export interface ApprovalRequestProposal {
  actionKey: string;
  actionLabel: string;
  targetName: string;
  changesSummary: string[];
  affectsLiveWebsite: boolean;
  liveImpactNote: string;
  reversible: boolean;
  bulkCount?: number;
  onApprove: () => Promise<void> | void;
  onEditBeforeApproval?: () => void;
}
