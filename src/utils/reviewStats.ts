import type { ProductReview, SoapVariant } from '../data/soaps';

export interface ProductReviewStats {
  totalCount: number;
  averageRating: number;
  distribution: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getProductBaseReviewStats(
  product: Pick<SoapVariant, 'id' | 'slug' | 'popular'>
): ProductReviewStats {
  const seed = hashString(`${product.slug || 'product'}-${product.id}`);
  const popularityBoost = product.popular ? 1650 : 0;
  const totalCount = 10420 + (seed % 2820) + popularityBoost;

  const count5 = Math.round(totalCount * 0.862);
  const count4 = Math.round(totalCount * 0.098);
  const count3 = Math.round(totalCount * 0.024);
  const count2 = Math.round(totalCount * 0.010);
  const count1 = Math.max(12, totalCount - (count5 + count4 + count3 + count2));

  const weightedSum = count5 * 5 + count4 * 4 + count3 * 3 + count2 * 2 + count1 * 1;
  const averageRating = Number((weightedSum / totalCount).toFixed(1));

  return {
    totalCount,
    averageRating,
    distribution: {
      5: count5,
      4: count4,
      3: count3,
      2: count2,
      1: count1,
    },
  };
}

export function getCombinedReviewStats(
  product: Pick<SoapVariant, 'id' | 'slug' | 'popular'>,
  userReviews: ProductReview[] = []
): ProductReviewStats {
  const base = getProductBaseReviewStats(product);
  if (!userReviews.length) {
    return base;
  }

  const dist = { ...base.distribution };
  let extraWeighted = 0;
  for (const rev of userReviews) {
    const r = Math.min(5, Math.max(1, Math.round(rev.rating))) as 1 | 2 | 3 | 4 | 5;
    dist[r] += 1;
    extraWeighted += r;
  }

  const totalCount = base.totalCount + userReviews.length;
  const baseWeighted =
    base.distribution[5] * 5 +
    base.distribution[4] * 4 +
    base.distribution[3] * 3 +
    base.distribution[2] * 2 +
    base.distribution[1] * 1;
  const averageRating = Number(((baseWeighted + extraWeighted) / totalCount).toFixed(1));

  return {
    totalCount,
    averageRating,
    distribution: dist,
  };
}
