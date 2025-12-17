/**
 * Product ranking logic based on persona preferences
 * 
 * Deterministic ranking algorithm that scores products based on
 * the user's top persona and preference signals.
 * Reference: Plan specification - rank products using affinities and persona
 */

import type { Product } from '@shopify/shop-minis-react';
import { Persona, type PreferenceSignals } from './types';
import { getTopPersona } from './persona';

/**
 * Extract numeric price from product
 * Handles price.amount string format from Shop Minis
 */
function extractPrice(product: Product): number {
  if (product.price?.amount) {
    const parsed = parseFloat(product.price.amount);
    return isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

/**
 * Score a product for VALUE_HUNTER persona
 * Prefers lower prices, good value
 */
function scoreForValueHunter(
  product: Product,
  preferences: PreferenceSignals
): number {
  let score = 50; // Base score
  const productPrice = extractPrice(product);

  if (productPrice === 0 || preferences.averagePrice === 0) {
    return score;
  }

  // Prefer products below average price
  if (productPrice < preferences.averagePrice) {
    const discount = (preferences.averagePrice - productPrice) / preferences.averagePrice;
    score += 40 * Math.min(discount, 0.5); // Up to +20 points
  } else {
    const premium = (productPrice - preferences.averagePrice) / preferences.averagePrice;
    score -= 30 * Math.min(premium, 0.5); // Penalty for higher prices
  }

  // Boost if matches preferred categories
  const shopName = product.shop?.name || '';
  if (shopName && preferences.categoryAffinity[shopName] > 0) {
    score += 10;
  }

  return Math.max(0, Math.min(100, score));
}

/**
 * Score a product for PREMIUM_CURATOR persona
 * Prefers higher prices, quality indicators
 */
function scoreForPremiumCurator(
  product: Product,
  preferences: PreferenceSignals
): number {
  let score = 50; // Base score
  const productPrice = extractPrice(product);

  if (productPrice === 0 || preferences.averagePrice === 0) {
    return score;
  }

  // Prefer products above average price
  if (productPrice > preferences.averagePrice) {
    const premium = (productPrice - preferences.averagePrice) / preferences.averagePrice;
    score += 40 * Math.min(premium, 0.5); // Up to +20 points
  } else {
    const discount = (preferences.averagePrice - productPrice) / preferences.averagePrice;
    score -= 20 * Math.min(discount, 0.5); // Smaller penalty for lower prices
  }

  // Boost if matches preferred brands/shops
  const shopName = product.shop?.name || '';
  if (shopName && preferences.brandAffinity[shopName] > 0) {
    score += 15;
  }

  return Math.max(0, Math.min(100, score));
}

/**
 * Score a product for FAST_CONVENIENCE persona
 * Prefers popular shops, reliable brands
 */
function scoreForFastConvenience(
  product: Product,
  preferences: PreferenceSignals
): number {
  let score = 50; // Base score
  const shopName = product.shop?.name || '';

  // Boost if shop is in brand affinity (indicates preference)
  if (shopName && preferences.brandAffinity[shopName] > 0) {
    score += 25;
  }

  // Prefer products in familiar categories
  if (shopName && preferences.categoryAffinity[shopName] > 0) {
    score += 15;
  }

  // Slight preference for mid-range prices (not too cheap, not too expensive)
  const productPrice = extractPrice(product);
  if (preferences.averagePrice > 0) {
    const priceRatio = productPrice / preferences.averagePrice;
    if (priceRatio >= 0.8 && priceRatio <= 1.2) {
      score += 10; // Sweet spot around average
    }
  }

  return Math.max(0, Math.min(100, score));
}

/**
 * Score a product for TREND_EXPLORER persona
 * Prefers new shops, diverse categories, exploration
 */
function scoreForTrendExplorer(
  product: Product,
  preferences: PreferenceSignals
): number {
  let score = 50; // Base score
  const shopName = product.shop?.name || '';

  // Prefer products from shops NOT in brand affinity (new exploration)
  if (shopName && !preferences.brandAffinity[shopName]) {
    score += 20;
  }

  // Prefer products from shops NOT in category affinity (new categories)
  if (shopName && !preferences.categoryAffinity[shopName]) {
    score += 15;
  }

  // Slight preference for diverse price range
  const productPrice = extractPrice(product);
  if (preferences.averagePrice > 0) {
    const priceDiff = Math.abs(productPrice - preferences.averagePrice) / preferences.averagePrice;
    if (priceDiff > 0.2) {
      score += 10; // Different price point = exploration
    }
  }

  return Math.max(0, Math.min(100, score));
}

/**
 * Score a product for BRAND_LOYALIST persona
 * Prefers familiar shops, repeated brands
 */
function scoreForBrandLoyalist(
  product: Product,
  preferences: PreferenceSignals
): number {
  let score = 50; // Base score
  const shopName = product.shop?.name || '';

  // Strong boost for preferred shops
  if (shopName && preferences.brandAffinity[shopName] > 0) {
    const affinity = preferences.brandAffinity[shopName];
    score += 30 * Math.min(affinity / 3, 1); // Up to +30 points
  }

  // Boost for familiar categories
  if (shopName && preferences.categoryAffinity[shopName] > 0) {
    score += 15;
  }

  // Prefer price range similar to previous selections
  const productPrice = extractPrice(product);
  if (preferences.averagePrice > 0) {
    const priceRatio = productPrice / preferences.averagePrice;
    if (priceRatio >= 0.7 && priceRatio <= 1.3) {
      score += 10; // Similar price range
    }
  }

  return Math.max(0, Math.min(100, score));
}

/**
 * Score a product based on the top persona
 * 
 * @param product - Product to score
 * @param preferences - User's preference signals
 * @param topPersona - Top persona (or null)
 * @returns Score from 0-100 (higher is better)
 */
export function scoreProductForPersona(
  product: Product,
  preferences: PreferenceSignals,
  topPersona: Persona | null
): number {
  if (!topPersona) {
    // Fallback: generic scoring based on affinities
    let score = 50;
    const shopName = product.shop?.name || '';
    
    if (shopName && preferences.brandAffinity[shopName] > 0) {
      score += 20;
    }
    if (shopName && preferences.categoryAffinity[shopName] > 0) {
      score += 15;
    }
    
    return Math.max(0, Math.min(100, score));
  }

  switch (topPersona) {
    case Persona.VALUE_HUNTER:
      return scoreForValueHunter(product, preferences);
    case Persona.PREMIUM_CURATOR:
      return scoreForPremiumCurator(product, preferences);
    case Persona.FAST_CONVENIENCE:
      return scoreForFastConvenience(product, preferences);
    case Persona.TREND_EXPLORER:
      return scoreForTrendExplorer(product, preferences);
    case Persona.BRAND_LOYALIST:
      return scoreForBrandLoyalist(product, preferences);
    default:
      return 50;
  }
}

/**
 * Rank products deterministically based on persona
 * 
 * @param products - Products to rank
 * @param preferences - User's preference signals
 * @returns Top 20 products sorted by score (highest first)
 */
export function rankProductsByPersona(
  products: Product[],
  preferences: PreferenceSignals
): Product[] {
  const topPersona = getTopPersona(preferences.personaScores);

  // Calculate scores for all products
  const scored = products.map((product) => ({
    product,
    score: scoreProductForPersona(product, preferences, topPersona),
  }));

  // Sort by score (descending), then by title for deterministic tie-breaking
  scored.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return (a.product.title || '').localeCompare(b.product.title || '');
  });

  // Return top 20
  return scored.slice(0, 20).map((item) => item.product);
}

