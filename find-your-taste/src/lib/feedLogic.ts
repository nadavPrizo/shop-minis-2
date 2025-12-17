/**
 * Feed Logic - Two-phase product selection for swipe flow
 * 
 * Phase 1 (first 5 swipes): Show diverse products
 * Phase 2 (after 3+ likes): Bias toward liked categories/brands
 * 
 * Reference: Plan specification - two-phase feed logic
 */

import type { Product } from '@shopify/shop-minis-react';
import type { PreferenceSignals } from './types';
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
 * Uses percentiles: low < 33rd, mid 33rd-66th, high > 66th
 */
function classifyPriceBucket(
  price: number,
  allPrices: number[]
): 'low' | 'mid' | 'high' {
  if (allPrices.length === 0) return 'mid';
  
  const sorted = [...allPrices].sort((a, b) => a - b);
  const p33 = sorted[Math.floor(sorted.length * 0.33)];
  const p66 = sorted[Math.floor(sorted.length * 0.66)];
  
  if (price <= p33) return 'low';
  if (price <= p66) return 'mid';
  return 'high';
}

/**
 * Calculate diversity score for a product
 * Higher score = more diverse from already shown products
 */
function calculateDiversityScore(
  product: Product,
  _shownProductIds: Set<string>,
  shownProducts: Product[]
): number {
  let score = 100; // Start with max diversity
  
  const productShop = getShopName(product);
  const productCategory = detectCategoryFromTitle(product.title);
  const productPrice = extractPrice(product);
  
  // Check shop diversity
  const shownShops = shownProducts
    .map(p => getShopName(p))
    .filter(shop => shop !== 'unknown');
  if (shownShops.includes(productShop)) {
    score -= 30; // Penalty for same shop
  }
  
  // Check category diversity
  const shownCategories = shownProducts
    .map(p => detectCategoryFromTitle(p.title))
    .filter(cat => cat !== 'unknown');
  if (shownCategories.includes(productCategory)) {
    score -= 20; // Penalty for same category
  }
  
  // Check price diversity (prefer different price ranges)
  if (shownProducts.length > 0) {
    const shownPrices = shownProducts.map(extractPrice).filter(p => p > 0);
    if (shownPrices.length > 0) {
      const avgShownPrice = shownPrices.reduce((a, b) => a + b, 0) / shownPrices.length;
      const priceDiff = Math.abs(productPrice - avgShownPrice) / Math.max(avgShownPrice, 1);
      if (priceDiff < 0.2) {
        score -= 15; // Penalty for similar price
      }
    }
  }
  
  return Math.max(0, score);
}

/**
 * Calculate preference score for a product based on current preferences
 * Higher score = better match to user preferences
 */
function calculatePreferenceScore(
  product: Product,
  preferences: PreferenceSignals
): number {
  let score = 50; // Base score
  
  const productShop = getShopName(product);
  const productCategory = detectCategoryFromTitle(product.title);
  const productPrice = extractPrice(product);
  
  // Brand affinity boost
  if (productShop && preferences.brandAffinity[productShop] > 0) {
    const affinity = preferences.brandAffinity[productShop];
    score += 30 * Math.min(affinity / 3, 1); // Up to +30 points
  }
  
  // Category affinity boost
  if (productCategory !== 'unknown' && preferences.categoryAffinity[productCategory] > 0) {
    const affinity = preferences.categoryAffinity[productCategory];
    score += 25 * Math.min(affinity / 3, 1); // Up to +25 points
  }
  
  // Price bucket preference
  if (preferences.averagePrice > 0 && productPrice > 0) {
    const allPrices = [productPrice, preferences.averagePrice];
    const bucket = classifyPriceBucket(productPrice, allPrices);
    const bucketCount = preferences.priceBucketDistribution[bucket];
    const totalLikes = preferences.likeCount;
    
    if (totalLikes > 0) {
      const bucketRatio = bucketCount / totalLikes;
      if (bucketRatio > 0.3) {
        // User likes this price bucket, boost it
        score += 20;
      }
    }
  }
  
  return Math.max(0, Math.min(100, score));
}

/**
 * Select next product for swipe based on phase and preferences
 * 
 * @param products - Available products pool
 * @param shownProductIds - Products already shown
 * @param shownProducts - Array of shown products (for diversity calculation)
 * @param preferences - Current preference signals
 * @param currentSwipe - Current swipe number (1-indexed)
 * @param likeCount - Number of likes so far
 * @returns Next product to show, or null if none available
 */
export function selectNextProduct(
  products: Product[],
  shownProductIds: Set<string>,
  shownProducts: Product[],
  preferences: PreferenceSignals,
  currentSwipe: number,
  likeCount: number
): Product | null {
  const available = products.filter(p => !shownProductIds.has(p.id));
  
  if (available.length === 0) {
    return null;
  }
  
  const isPhase1 = currentSwipe <= 5;
  const isPhase2 = likeCount >= 3;
  
  // Phase 1: Prioritize diversity
  if (isPhase1) {
    const scored = available.map(product => ({
      product,
      score: calculateDiversityScore(product, shownProductIds, shownProducts),
    }));
    
    scored.sort((a, b) => b.score - a.score);
    return scored[0]?.product || null;
  }
  
  // Phase 2: Balance preference and diversity
  if (isPhase2) {
    const scored = available.map(product => {
      const diversityScore = calculateDiversityScore(product, shownProductIds, shownProducts);
      const preferenceScore = calculatePreferenceScore(product, preferences);
      // Weight: 60% preference, 40% diversity (to avoid too much repetition)
      const combinedScore = preferenceScore * 0.6 + diversityScore * 0.4;
      
      return {
        product,
        score: combinedScore,
      };
    });
    
    scored.sort((a, b) => b.score - a.score);
    return scored[0]?.product || null;
  }
  
  // Transition phase: Mix of both
  const scored = available.map(product => {
    const diversityScore = calculateDiversityScore(product, shownProductIds, shownProducts);
    const preferenceScore = calculatePreferenceScore(product, preferences);
    // Weight: 40% preference, 60% diversity
    const combinedScore = preferenceScore * 0.4 + diversityScore * 0.6;
    
    return {
      product,
      score: combinedScore,
    };
  });
  
  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.product || null;
}

