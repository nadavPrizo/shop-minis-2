/**
 * Type definitions for Find Your Taste Shop Mini
 * 
 * Note: Product type is imported from @shopify/shop-minis-react
 * Fields like vendor, tags, and productType may not be available
 * on all products - the scoring logic handles this gracefully.
 */

// Product type from Shop Minis SDK (we'll use it as-is from the hook)
// Based on Shop Minis docs, products have at minimum: id, title, image
// Price data is available (used by ProductCard component)
// vendor, tags, productType may or may not be available
// shop.name is available as a proxy for brand/vendor

/**
 * Shopping personality personas
 * Reference: Plan specification - 5 personas for preference inference
 */
export enum Persona {
  VALUE_HUNTER = 'VALUE_HUNTER',
  PREMIUM_CURATOR = 'PREMIUM_CURATOR',
  FAST_CONVENIENCE = 'FAST_CONVENIENCE',
  TREND_EXPLORER = 'TREND_EXPLORER',
  BRAND_LOYALIST = 'BRAND_LOYALIST',
}

/**
 * Persona scores for each shopping personality
 * Higher score = stronger match to that persona
 */
export type PersonaScores = Record<Persona, number>;

/**
 * Preference signals inferred from user swipe actions
 */
export interface PreferenceSignals {
  /** Price preference: 'lower' if user tends to pick cheaper items, 'higher' for expensive */
  pricePreference: 'lower' | 'higher' | null;
  
  /** Novelty preference: 'familiar' if user prefers known products, 'explore' for new ones */
  noveltyPreference: 'familiar' | 'explore' | null;
  
  /** Map of category (inferred from title) to like count */
  categoryAffinity: Record<string, number>;
  
  /** Map of shop name (brand proxy) to like count */
  brandAffinity: Record<string, number>;
  
  /** Price bucket preference: distribution of liked products by price range */
  priceBucketDistribution: Record<PriceBucket, number>;
  
  /** Average price of liked products */
  averagePrice: number;
  
  /** Total number of likes (not skips) */
  likeCount: number;
  
  /** Total number of swipes (likes + skips) */
  totalSwipes: number;
  
  /** Persona scores computed from all signals */
  personaScores: PersonaScores;
}

/**
 * Swipe action type
 */
export type SwipeAction = 'like' | 'skip';

/**
 * Result of a single swipe action
 */
export interface SwipeResult {
  /** ID of the product that was swiped */
  productId: string;
  
  /** Action taken (like or skip) */
  action: SwipeAction;
  
  /** Swipe number (1-indexed) */
  swipeNumber: number;
}

/**
 * Price bucket classification
 */
export type PriceBucket = 'low' | 'mid' | 'high';

/**
 * Session state for the Find Your Taste swipe flow
 */
export interface SessionState {
  /** Current swipe number (1-indexed) */
  currentSwipe: number;
  
  /** Total number of swipes before showing results */
  totalSwipes: number;
  
  /** Array of completed swipe results */
  swipes: SwipeResult[];
  
  /** Accumulated preference signals */
  preferences: PreferenceSignals;
  
  /** IDs of products that have been shown (to avoid repeats) */
  shownProductIds: Set<string>;
  
  /** IDs of products that were liked */
  likedProductIds: Set<string>;
  
  /** Whether the session is complete */
  isComplete: boolean;
}

/**
 * Initial preference signals (empty state)
 */
export const INITIAL_PREFERENCES: PreferenceSignals = {
  pricePreference: null,
  noveltyPreference: null,
  categoryAffinity: {},
  brandAffinity: {},
  priceBucketDistribution: {
    low: 0,
    mid: 0,
    high: 0,
  },
  averagePrice: 0,
  likeCount: 0,
  totalSwipes: 0,
  personaScores: {
    [Persona.VALUE_HUNTER]: 0,
    [Persona.PREMIUM_CURATOR]: 0,
    [Persona.FAST_CONVENIENCE]: 0,
    [Persona.TREND_EXPLORER]: 0,
    [Persona.BRAND_LOYALIST]: 0,
  },
};

