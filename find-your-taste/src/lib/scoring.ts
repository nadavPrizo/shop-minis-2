/**
 * Preference scoring logic for swipe-based Find Your Taste
 * 
 * Updates preferences from Like actions (Skip is ignored).
 * Calculates product match scores based on accumulated preferences.
 * 
 * Reference: Plan specification - swipe-based preference tracking
 */

import type { PreferenceSignals, PriceBucket } from './types';
import type { Product } from '@shopify/shop-minis-react';
import { detectCategoryFromTitle } from './pairBuilder';

/**
 * Extract numeric price from product
 */
function extractPrice(product: Product): number {
  if (product.price?.amount) {
    const parsed = parseFloat(product.price.amount);
    return isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

/**
 * Get shop name from product (brand proxy)
 */
function getShopName(product: Product): string {
  return product.shop?.name || 'unknown';
}

/**
 * Classify price into bucket (low/mid/high)
 * Uses percentiles based on all product prices in pool
 */
function classifyPriceBucket(
  price: number,
  allPrices: number[]
): PriceBucket {
  if (allPrices.length === 0) return 'mid';
  
  const sorted = [...allPrices].sort((a, b) => a - b);
  const p33 = sorted[Math.floor(sorted.length * 0.33)];
  const p66 = sorted[Math.floor(sorted.length * 0.66)];
  
  if (price <= p33) return 'low';
  if (price <= p66) return 'mid';
  return 'high';
}

/**
 * Update preference signals from a Like action
 * 
 * CRITICAL: Only updates on Like. Skip actions are ignored (no penalty).
 * 
 * @param preferences - Current preference signals
 * @param likedProduct - Product that was liked
 * @param allProductPrices - All product prices in pool (for bucket classification)
 * @returns Updated preference signals
 */
export function updatePreferencesFromLike(
  preferences: PreferenceSignals,
  likedProduct: Product,
  allProductPrices: number[]
): PreferenceSignals {
  const productPrice = extractPrice(likedProduct);
  const shopName = getShopName(likedProduct);
  const category = detectCategoryFromTitle(likedProduct.title);
  
  // Update average price (only from likes)
  const totalPrice = preferences.averagePrice * preferences.likeCount + productPrice;
  const newLikeCount = preferences.likeCount + 1;
  const newAveragePrice = newLikeCount > 0 ? totalPrice / newLikeCount : 0;
  
  // Update brand affinity (from shop.name)
  const brandAffinity = { ...preferences.brandAffinity };
  if (shopName && shopName !== 'unknown') {
    brandAffinity[shopName] = (brandAffinity[shopName] || 0) + 1;
  }
  
  // Update category affinity (from title keywords)
  const categoryAffinity = { ...preferences.categoryAffinity };
  if (category !== 'unknown') {
    categoryAffinity[category] = (categoryAffinity[category] || 0) + 1;
  }
  
  // Update price bucket distribution
  const priceBucketDistribution = { ...preferences.priceBucketDistribution };
  if (productPrice > 0 && allProductPrices.length > 0) {
    const bucket = classifyPriceBucket(productPrice, allProductPrices);
    priceBucketDistribution[bucket] = (priceBucketDistribution[bucket] || 0) + 1;
  }
  
  // Update price preference (infer from average)
  // If user likes products consistently above/below average, infer preference
  let pricePreference = preferences.pricePreference;
  if (newLikeCount >= 3 && newAveragePrice > 0 && allProductPrices.length > 0) {
    const poolAverage = allProductPrices.reduce((a, b) => a + b, 0) / allProductPrices.length;
    if (newAveragePrice > poolAverage * 1.1) {
      pricePreference = 'higher';
    } else if (newAveragePrice < poolAverage * 0.9) {
      pricePreference = 'lower';
    }
  }
  
  return {
    ...preferences,
    brandAffinity,
    categoryAffinity,
    priceBucketDistribution,
    averagePrice: newAveragePrice,
    likeCount: newLikeCount,
    totalSwipes: preferences.totalSwipes + 1,
    pricePreference,
  };
}

/**
 * Calculate a match score for a product based on preferences
 * Higher score = better match
 * 
 * @param product - Product to score
 * @param preferences - User's preference signals
 * @param allProductPrices - All product prices in pool (for bucket classification)
 * @returns Match score (0-100, higher is better)
 */
export function scoreProduct(
  product: Product,
  preferences: PreferenceSignals,
  allProductPrices: number[] = []
): number {
  let score = 50; // Base score
  
  const productPrice = extractPrice(product);
  const shopName = getShopName(product);
  const category = detectCategoryFromTitle(product.title);
  
  // Brand affinity (weight: 30 points)
  if (shopName && shopName !== 'unknown' && preferences.brandAffinity[shopName] > 0) {
    const affinity = preferences.brandAffinity[shopName];
    const maxAffinity = Math.max(...Object.values(preferences.brandAffinity), 1);
    score += 30 * Math.min(affinity / Math.max(maxAffinity, 1), 1);
  }
  
  // Category affinity (weight: 25 points)
  if (category !== 'unknown' && preferences.categoryAffinity[category] > 0) {
    const affinity = preferences.categoryAffinity[category];
    const maxAffinity = Math.max(...Object.values(preferences.categoryAffinity), 1);
    score += 25 * Math.min(affinity / Math.max(maxAffinity, 1), 1);
  }
  
  // Price bucket preference (weight: 20 points)
  if (productPrice > 0 && allProductPrices.length > 0 && preferences.likeCount > 0) {
    const bucket = classifyPriceBucket(productPrice, allProductPrices);
    const bucketCount = preferences.priceBucketDistribution[bucket];
    const bucketRatio = bucketCount / preferences.likeCount;
    
    if (bucketRatio > 0.3) {
      // User likes this price bucket
      score += 20 * Math.min(bucketRatio, 1);
    }
  }
  
  // Price preference matching (weight: 25 points)
  if (preferences.pricePreference && productPrice > 0 && preferences.averagePrice > 0) {
    const priceDiff = Math.abs(productPrice - preferences.averagePrice) / preferences.averagePrice;
    
    if (preferences.pricePreference === 'higher') {
      if (productPrice > preferences.averagePrice) {
        score += 25 * (1 - Math.min(priceDiff, 0.5));
      } else {
        score -= 15 * priceDiff;
      }
    } else if (preferences.pricePreference === 'lower') {
      if (productPrice < preferences.averagePrice) {
        score += 25 * (1 - Math.min(priceDiff, 0.5));
      } else {
        score -= 15 * priceDiff;
      }
    }
  }
  
  // Clamp score between 0 and 100
  return Math.max(0, Math.min(100, score));
}

/**
 * Rank products by their match scores
 * 
 * @param products - Array of products to rank
 * @param preferences - User's preference signals
 * @param allProductPrices - All product prices in pool (for bucket classification)
 * @returns Array of products sorted by score (highest first)
 */
export function rankProducts(
  products: Product[],
  preferences: PreferenceSignals,
  allProductPrices: number[] = []
): Product[] {
  // Calculate scores for all products
  const scored = products.map(product => ({
    product,
    score: scoreProduct(product, preferences, allProductPrices),
  }));
  
  // Sort by score (descending), then by title for deterministic tie-breaking
  scored.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return (a.product.title || '').localeCompare(b.product.title || '');
  });
  
  // Return top 20 products
  return scored.slice(0, 20).map(item => item.product);
}

/**
 * Get the dominant preference (brand or category)
 * Useful for displaying explanation text on results screen
 */
export function getDominantPreference(preferences: PreferenceSignals): {
  type: 'category' | 'brand' | 'price' | null;
  value: string | null;
} {
  const maxCategory = Object.entries(preferences.categoryAffinity)
    .sort(([, a], [, b]) => b - a)[0];
  const maxBrand = Object.entries(preferences.brandAffinity)
    .sort(([, a], [, b]) => b - a)[0];
  
  const maxes = [
    { type: 'category' as const, value: maxCategory?.[0] || null, count: maxCategory?.[1] || 0 },
    { type: 'brand' as const, value: maxBrand?.[0] || null, count: maxBrand?.[1] || 0 },
  ].filter(item => item.value !== null && item.count > 0);
  
  if (maxes.length === 0) {
    // Fallback to price preference if available
    if (preferences.pricePreference) {
      return { type: 'price', value: preferences.pricePreference };
    }
    return { type: null, value: null };
  }
  
  const dominant = maxes.sort((a, b) => b.count - a.count)[0];
  return { type: dominant.type, value: dominant.value };
}
