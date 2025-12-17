/**
 * Persona model and scoring logic for Find Your Taste
 * 
 * Implements deterministic persona inference from preference signals.
 * Reference: Plan specification - 5 personas with specific trigger signals
 */

import { Persona, type PreferenceSignals, type PersonaScores } from './types';
import type { Product } from '@shopify/shop-minis-react';

/**
 * Persona labels for display
 */
export const PERSONA_LABELS: Record<Persona, string> = {
  [Persona.VALUE_HUNTER]: 'Value Hunter',
  [Persona.PREMIUM_CURATOR]: 'Premium Curator',
  [Persona.FAST_CONVENIENCE]: 'Fast & Convenient',
  [Persona.TREND_EXPLORER]: 'Trend Explorer',
  [Persona.BRAND_LOYALIST]: 'Brand Loyalist',
};

/**
 * Persona explanations (one-line descriptions)
 */
export const PERSONA_EXPLANATIONS: Record<Persona, string> = {
  [Persona.VALUE_HUNTER]: 'You prioritize great deals and smart spending',
  [Persona.PREMIUM_CURATOR]: 'You seek quality and premium experiences',
  [Persona.FAST_CONVENIENCE]: 'You value quick, reliable shopping',
  [Persona.TREND_EXPLORER]: 'You love discovering new brands and styles',
  [Persona.BRAND_LOYALIST]: 'You stick with brands you know and trust',
};

/**
 * Initialize persona scores to zero
 */
export function createInitialPersonaScores(): PersonaScores {
  return {
    [Persona.VALUE_HUNTER]: 0,
    [Persona.PREMIUM_CURATOR]: 0,
    [Persona.FAST_CONVENIENCE]: 0,
    [Persona.TREND_EXPLORER]: 0,
    [Persona.BRAND_LOYALIST]: 0,
  };
}

/**
 * Update persona scores from buyer attributes
 * Reference: useBuyerAttributes hook - categoryAffinities seed data
 * 
 * @param personaScores - Current persona scores
 * @param categoryAffinities - Category affinities from useBuyerAttributes
 * @returns Updated persona scores
 */
export function updatePersonaScoresFromBuyerAttributes(
  personaScores: PersonaScores,
  categoryAffinities: string[] | undefined
): PersonaScores {
  if (!categoryAffinities || categoryAffinities.length === 0) {
    return personaScores;
  }

  // Having diverse category affinities suggests TREND_EXPLORER
  if (categoryAffinities.length > 2) {
    return {
      ...personaScores,
      [Persona.TREND_EXPLORER]: personaScores[Persona.TREND_EXPLORER] + 5,
    };
  }

  return personaScores;
}

/**
 * Update persona scores from followed shops
 * Reference: useFollowedShops hook - boosts BRAND_LOYALIST
 * 
 * @param personaScores - Current persona scores
 * @param followedShopCount - Number of shops the user follows
 * @returns Updated persona scores
 */
export function updatePersonaScoresFromFollowedShops(
  personaScores: PersonaScores,
  followedShopCount: number
): PersonaScores {
  if (followedShopCount === 0) {
    return personaScores;
  }

  // Following shops indicates brand loyalty
  const loyaltyBoost = Math.min(followedShopCount * 3, 15);
  return {
    ...personaScores,
    [Persona.BRAND_LOYALIST]: personaScores[Persona.BRAND_LOYALIST] + loyaltyBoost,
  };
}

/**
 * Update persona scores from saved products
 * Reference: useSavedProducts hook - analyze price distribution
 * 
 * @param personaScores - Current persona scores
 * @param savedProducts - User's saved products
 * @returns Updated persona scores
 */
export function updatePersonaScoresFromSavedProducts(
  personaScores: PersonaScores,
  savedProducts: Product[] | null | undefined
): PersonaScores {
  if (!savedProducts || savedProducts.length === 0) {
    return personaScores;
  }

  // Extract prices from saved products
  const prices = savedProducts
    .map((p) => {
      if (p.price?.amount) {
        return parseFloat(p.price.amount);
      }
      return null;
    })
    .filter((p): p is number => p !== null);

  if (prices.length === 0) {
    return personaScores;
  }

  const avgPrice = prices.reduce((sum, p) => sum + p, 0) / prices.length;

  // If saved products have high average price, boost PREMIUM_CURATOR
  if (avgPrice > 100) {
    return {
      ...personaScores,
      [Persona.PREMIUM_CURATOR]: personaScores[Persona.PREMIUM_CURATOR] + 5,
    };
  }

  // If saved products have low average price, boost VALUE_HUNTER
  if (avgPrice < 50) {
    return {
      ...personaScores,
      [Persona.VALUE_HUNTER]: personaScores[Persona.VALUE_HUNTER] + 5,
    };
  }

  return personaScores;
}

/**
 * Update persona scores from recent products
 * Reference: useRecentProducts hook - identify familiar products
 * 
 * @param personaScores - Current persona scores
 * @param recentProductIds - Set of recently viewed product IDs
 * @returns Updated persona scores
 */
export function updatePersonaScoresFromRecentProducts(
  personaScores: PersonaScores,
  recentProductIds: Set<string>
): PersonaScores {
  // Having many recent products suggests active exploration
  if (recentProductIds.size > 10) {
    return {
      ...personaScores,
      [Persona.TREND_EXPLORER]: personaScores[Persona.TREND_EXPLORER] + 3,
    };
  }

  return personaScores;
}

/**
 * Update persona scores from a duel selection
 * 
 * CRITICAL: Only update personas based on the signal relevant to the current round.
 * Each round measures ONLY ONE dimension, so only update personas affected by that dimension.
 * 
 * Reference: Plan specification - single dimension measurement
 * 
 * @param personaScores - Current persona scores
 * @param preferences - Updated preference signals after duel
 * @param selectedProduct - Product that was selected
 * @param rejectedProduct - Product that was rejected
 * @param round - Round number (1-5) - determines which signal was measured
 * @param isRecentProduct - Whether selected product was recently viewed
 * @param isFollowedShop - Whether selected product's shop is followed
 * @returns Updated persona scores
 */
export function updatePersonaScoresFromDuel(
  personaScores: PersonaScores,
  preferences: PreferenceSignals,
  selectedProduct: Product,
  _rejectedProduct: Product,
  round: number,
  _isRecentProduct: boolean,
  _isFollowedShop: boolean
): PersonaScores {
  const updated = { ...personaScores };

  // Round 1: Price preference ONLY
  // Signal: pricePreference (lower vs higher)
  // Personas affected: VALUE_HUNTER, PREMIUM_CURATOR
  if (round === 1) {
    if (preferences.pricePreference === 'lower') {
      updated[Persona.VALUE_HUNTER] += 10;
    } else if (preferences.pricePreference === 'higher') {
      updated[Persona.PREMIUM_CURATOR] += 10;
    }
    // Do NOT update other personas from this round
    return updated;
  }

  // Round 2: Brand preference ONLY
  // Signal: brandAffinity (which shop/brand selected)
  // Personas affected: BRAND_LOYALIST
  if (round === 2) {
    const selectedShop = selectedProduct.shop?.name;
    if (selectedShop) {
      // Boost loyalty if shop was already preferred
      if (preferences.brandAffinity[selectedShop] > 1) {
        updated[Persona.BRAND_LOYALIST] += 8;
      } else {
        updated[Persona.BRAND_LOYALIST] += 5;
      }
    }
    // Do NOT update other personas from this round
    return updated;
  }

  // Round 3: Category preference ONLY
  // Signal: categoryAffinity (which category selected)
  // LIMITATION: Category detection from title is unreliable
  // Personas affected: TREND_EXPLORER (if new category)
  if (round === 3) {
    const selectedCategory = Object.keys(preferences.categoryAffinity).find(
      (cat) => preferences.categoryAffinity[cat] > 0
    );
    // If this is a new category (not previously selected), boost explorer
    if (selectedCategory && preferences.categoryAffinity[selectedCategory] === 1) {
      updated[Persona.TREND_EXPLORER] += 5;
    }
    // Do NOT update other personas from this round
    return updated;
  }

  // Round 4: Novelty preference ONLY
  // Signal: noveltyPreference (familiar vs explore)
  // Personas affected: BRAND_LOYALIST (familiar), TREND_EXPLORER (explore)
  if (round === 4) {
    if (preferences.noveltyPreference === 'familiar') {
      updated[Persona.BRAND_LOYALIST] += 5;
    } else if (preferences.noveltyPreference === 'explore') {
      updated[Persona.TREND_EXPLORER] += 8;
    }
    // Do NOT update other personas from this round
    return updated;
  }

  // Round 5: Refinement - measure weakest signal again
  // Update based on which signal is being refined (determined by buildRefinementPair)
  // For now, default to price if round 5
  if (round === 5) {
    if (preferences.pricePreference === 'lower') {
      updated[Persona.VALUE_HUNTER] += 5;
    } else if (preferences.pricePreference === 'higher') {
      updated[Persona.PREMIUM_CURATOR] += 5;
    }
    return updated;
  }

  return updated;
}

/**
 * Determine the top persona from scores
 * 
 * @param personaScores - Persona scores
 * @returns The persona with the highest score, or null if all are zero
 */
export function getTopPersona(personaScores: PersonaScores): Persona | null {
  const entries = Object.entries(personaScores) as [Persona, number][];
  const sorted = entries.sort(([, a], [, b]) => b - a);
  
  if (sorted.length === 0 || sorted[0][1] === 0) {
    return null;
  }

  return sorted[0][0];
}

/**
 * Get explanation text for a persona based on strongest signals
 * 
 * @param persona - The top persona
 * @param preferences - Preference signals
 * @returns Explanation text
 */
export function getPersonaExplanation(
  persona: Persona | null,
  preferences: PreferenceSignals
): string {
  if (!persona) {
    return 'Based on what you liked';
  }

  const baseExplanation = PERSONA_EXPLANATIONS[persona];

  // Add specific signal details if available
  const dominantCategory = Object.entries(preferences.categoryAffinity)
    .sort(([, a], [, b]) => b - a)[0];
  const dominantBrand = Object.entries(preferences.brandAffinity)
    .sort(([, a], [, b]) => b - a)[0];

  if (dominantCategory && dominantCategory[1] > 1) {
    return `${baseExplanation} — especially ${dominantCategory[0]}`;
  }

  if (dominantBrand && dominantBrand[1] > 1) {
    return `${baseExplanation} — especially ${dominantBrand[0]}`;
  }

  return baseExplanation;
}

