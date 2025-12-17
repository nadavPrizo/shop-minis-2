/**
 * Product Pair Builder - Strict Single-Dimension Pairing Logic
 * 
 * CRITICAL: Each pair must differ in ONLY ONE dimension.
 * All other dimensions must be as similar as possible.
 * 
 * This ensures valid preference signals by isolating the measured dimension.
 * 
 * Reference: Plan specification - single dimension measurement
 */

import type { Product } from '@shopify/shop-minis-react';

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
 * Detect category from product title using keyword matching
 * 
 * LIMITATION: This is unreliable and language-dependent.
 * Category field is NOT available in Shop Minis Product type.
 * 
 * Returns a simple category string or 'unknown' if no match.
 */
export function detectCategoryFromTitle(title: string): string {
  const lowerTitle = title.toLowerCase();
  
  // Common category keywords (English only - limitation)
  const categoryKeywords: Record<string, string[]> = {
    'clothing': ['shirt', 'dress', 'jacket', 'pants', 'jeans', 'sweater', 'hoodie', 't-shirt'],
    'shoes': ['shoe', 'sneaker', 'boot', 'sandal', 'heel'],
    'accessories': ['bag', 'wallet', 'watch', 'jewelry', 'necklace', 'ring', 'bracelet'],
    'electronics': ['phone', 'tablet', 'laptop', 'headphone', 'speaker', 'camera'],
    'home': ['pillow', 'blanket', 'lamp', 'vase', 'decor', 'furniture', 'candle'],
    'beauty': ['makeup', 'lipstick', 'perfume', 'skincare', 'cream', 'serum'],
    'books': ['book', 'novel', 'magazine'],
    'toys': ['toy', 'game', 'puzzle', 'doll'],
  };

  for (const [category, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some(keyword => lowerTitle.includes(keyword))) {
      return category;
    }
  }

  return 'unknown';
}

/**
 * Validate that two products are similar in all dimensions except the ignored one
 * 
 * @param product1 - First product
 * @param product2 - Second product
 * @param ignoreDimension - Dimension that is allowed to differ ('price' | 'brand' | 'category' | 'novelty')
 * @returns true if products are similar enough, false otherwise
 */
export function validatePairSimilarity(
  product1: Product,
  product2: Product,
  ignoreDimension: 'price' | 'brand' | 'category' | 'novelty'
): boolean {
  const price1 = extractPrice(product1);
  const price2 = extractPrice(product2);
  const shop1 = getShopName(product1);
  const shop2 = getShopName(product2);
  const category1 = detectCategoryFromTitle(product1.title);
  const category2 = detectCategoryFromTitle(product2.title);

  // Price similarity check (within 20% unless price is the differing dimension)
  if (ignoreDimension !== 'price') {
    if (price1 > 0 && price2 > 0) {
      const priceDiff = Math.abs(price1 - price2) / Math.max(price1, price2);
      if (priceDiff > 0.2) {
        return false; // Price difference too large
      }
    }
  }

  // Brand similarity check (must match unless brand is the differing dimension)
  if (ignoreDimension !== 'brand') {
    if (shop1 !== shop2) {
      return false; // Different brands when they should match
    }
  }

  // Category similarity check (must match unless category is the differing dimension)
  if (ignoreDimension !== 'category') {
    if (category1 !== 'unknown' && category2 !== 'unknown' && category1 !== category2) {
      return false; // Different categories when they should match
    }
  }

  // Novelty is handled separately (not a product property)
  // So we don't check it here

  return true;
}

/**
 * Build a price preference pair
 * 
 * Requirements:
 * - Same shop (brand) - CRITICAL
 * - Large price difference (>30%)
 * - Both products must have valid prices
 * 
 * This isolates price as the ONLY differing dimension.
 */
export function buildPricePair(
  products: Product[],
  shownProductIds: Set<string>
): [Product | null, Product | null] {
  const available = products.filter(p => !shownProductIds.has(p.id));
  
  if (available.length < 2) {
    return [null, null];
  }

  // Group by shop
  const byShop = new Map<string, Product[]>();
  for (const product of available) {
    const shop = getShopName(product);
    if (!byShop.has(shop)) {
      byShop.set(shop, []);
    }
    byShop.get(shop)!.push(product);
  }

  // Find shops with at least 2 products
  for (const [, shopProducts] of byShop.entries()) {
    if (shopProducts.length < 2) continue;

    // Filter products with valid prices
    const withPrices = shopProducts
      .map(p => ({ product: p, price: extractPrice(p) }))
      .filter(({ price }) => price > 0)
      .sort((a, b) => a.price - b.price);

    if (withPrices.length < 2) continue;

    // Find pair with large price difference (>30%)
    for (let i = 0; i < withPrices.length; i++) {
      for (let j = i + 1; j < withPrices.length; j++) {
        const low = withPrices[i];
        const high = withPrices[j];
        const priceDiff = (high.price - low.price) / low.price;

        if (priceDiff > 0.3) {
          // Validate similarity (price is the differing dimension)
          if (validatePairSimilarity(low.product, high.product, 'price')) {
            return [low.product, high.product];
          }
        }
      }
    }
  }

  return [null, null];
}

/**
 * Build a brand preference pair
 * 
 * Requirements:
 * - Different shops (brands) - CRITICAL
 * - Similar price range (<20% difference)
 * - Both products must have valid prices
 * 
 * This isolates brand as the ONLY differing dimension.
 */
export function buildBrandPair(
  products: Product[],
  shownProductIds: Set<string>
): [Product | null, Product | null] {
  const available = products.filter(p => !shownProductIds.has(p.id));
  
  if (available.length < 2) {
    return [null, null];
  }

  // Filter products with valid prices
  const withPrices = available
    .map(p => ({ product: p, price: extractPrice(p), shop: getShopName(p) }))
    .filter(({ price }) => price > 0);

  if (withPrices.length < 2) {
    return [null, null];
  }

  // Find pairs from different shops with similar prices
  for (let i = 0; i < withPrices.length; i++) {
    for (let j = i + 1; j < withPrices.length; j++) {
      const p1 = withPrices[i];
      const p2 = withPrices[j];

      // Must be different shops
      if (p1.shop === p2.shop) continue;

      // Price difference must be <20%
      const priceDiff = Math.abs(p1.price - p2.price) / Math.max(p1.price, p2.price);
      if (priceDiff > 0.2) continue;

      // Validate similarity (brand is the differing dimension)
      if (validatePairSimilarity(p1.product, p2.product, 'brand')) {
        return [p1.product, p2.product];
      }
    }
  }

  return [null, null];
}

/**
 * Build a category preference pair
 * 
 * Requirements:
 * - Different categories (detected from title keywords) - CRITICAL
 * - Similar price range (<20% difference)
 * - LIMITATION: Category detection is unreliable (no category field in Product type)
 * 
 * This attempts to isolate category as the ONLY differing dimension.
 * May return null if categories cannot be reliably detected.
 */
export function buildCategoryPair(
  products: Product[],
  shownProductIds: Set<string>
): [Product | null, Product | null] {
  const available = products.filter(p => !shownProductIds.has(p.id));
  
  if (available.length < 2) {
    return [null, null];
  }

  // Filter products with valid prices and detectable categories
  const withCategory = available
    .map(p => ({
      product: p,
      price: extractPrice(p),
      category: detectCategoryFromTitle(p.title),
    }))
    .filter(({ price, category }) => price > 0 && category !== 'unknown');

  if (withCategory.length < 2) {
    // Not enough products with detectable categories
    return [null, null];
  }

  // Group by category
  const byCategory = new Map<string, typeof withCategory>();
  for (const item of withCategory) {
    if (!byCategory.has(item.category)) {
      byCategory.set(item.category, []);
    }
    byCategory.get(item.category)!.push(item);
  }

  if (byCategory.size < 2) {
    // Not enough category diversity
    return [null, null];
  }

  const categories = Array.from(byCategory.keys());

  // Find pairs from different categories with similar prices
  for (let i = 0; i < categories.length; i++) {
    for (let j = i + 1; j < categories.length; j++) {
      const cat1 = categories[i];
      const cat2 = categories[j];
      const products1 = byCategory.get(cat1)!;
      const products2 = byCategory.get(cat2)!;

      for (const p1 of products1) {
        for (const p2 of products2) {
          // Price difference must be <20%
          const priceDiff = Math.abs(p1.price - p2.price) / Math.max(p1.price, p2.price);
          if (priceDiff > 0.2) continue;

          // Validate similarity (category is the differing dimension)
          if (validatePairSimilarity(p1.product, p2.product, 'category')) {
            return [p1.product, p2.product];
          }
        }
      }
    }
  }

  return [null, null];
}

/**
 * Build a novelty preference pair
 * 
 * Requirements:
 * - One product from recent products (familiar)
 * - One product not in recent products (novel)
 * - Similar price range (<20% difference)
 * - Same shop if possible (to isolate novelty signal)
 * 
 * LIMITATION: Cannot ensure same category (no category field).
 * This isolates novelty as the PRIMARY differing dimension.
 */
export function buildNoveltyPair(
  products: Product[],
  shownProductIds: Set<string>,
  recentProductIds: Set<string>
): [Product | null, Product | null] {
  const available = products.filter(p => !shownProductIds.has(p.id));
  
  if (available.length < 2) {
    return [null, null];
  }

  // Separate into recent and novel
  const recent = available.filter(p => recentProductIds.has(p.id));
  const novel = available.filter(p => !recentProductIds.has(p.id));

  if (recent.length === 0 || novel.length === 0) {
    return [null, null];
  }

  // Filter by valid prices
  const recentWithPrices = recent
    .map(p => ({ product: p, price: extractPrice(p), shop: getShopName(p) }))
    .filter(({ price }) => price > 0);

  const novelWithPrices = novel
    .map(p => ({ product: p, price: extractPrice(p), shop: getShopName(p) }))
    .filter(({ price }) => price > 0);

  if (recentWithPrices.length === 0 || novelWithPrices.length === 0) {
    return [null, null];
  }

  // Try to find pairs with similar prices, prefer same shop
  for (const recentItem of recentWithPrices) {
    // First try same shop
    for (const novelItem of novelWithPrices) {
      if (recentItem.shop === novelItem.shop) {
        const priceDiff = Math.abs(recentItem.price - novelItem.price) / Math.max(recentItem.price, novelItem.price);
        if (priceDiff <= 0.2) {
          return [recentItem.product, novelItem.product];
        }
      }
    }

    // Fallback: different shop but similar price
    for (const novelItem of novelWithPrices) {
      const priceDiff = Math.abs(recentItem.price - novelItem.price) / Math.max(recentItem.price, novelItem.price);
      if (priceDiff <= 0.2) {
        return [recentItem.product, novelItem.product];
      }
    }
  }

  return [null, null];
}

/**
 * Build a refinement pair for Round 5
 * 
 * Identifies the weakest signal and generates another pair measuring ONLY that signal.
 * 
 * @param products - Available products
 * @param shownProductIds - Products already shown
 * @param recentProductIds - Recently viewed product IDs
 * @param preferenceSignals - Current preference signals to identify weakest
 * @returns Pair of products or [null, null] if no valid pair
 */
export function buildRefinementPair(
  products: Product[],
  shownProductIds: Set<string>,
  _recentProductIds: Set<string>,
  preferenceSignals: {
    pricePreference: 'lower' | 'higher' | null;
    brandAffinity: Record<string, number>;
    categoryAffinity: Record<string, number>;
    selectionCount: number;
  }
): [Product | null, Product | null, string] {
  // Identify weakest signal
  let weakestSignal: 'price' | 'brand' | 'category' | null = null;

  // Price signal is weak if null or selectionCount is low
  if (!preferenceSignals.pricePreference || preferenceSignals.selectionCount < 2) {
    weakestSignal = 'price';
  }
  // Brand signal is weak if no strong brand affinity
  else if (Object.keys(preferenceSignals.brandAffinity).length === 0) {
    weakestSignal = 'brand';
  }
  // Category signal is weak if no strong category affinity
  else if (Object.keys(preferenceSignals.categoryAffinity).length === 0) {
    weakestSignal = 'category';
  }
  // Default: refine price
  else {
    weakestSignal = 'price';
  }

  // Build pair for weakest signal
  switch (weakestSignal) {
    case 'price':
      return [...buildPricePair(products, shownProductIds), 'price'];
    case 'brand':
      return [...buildBrandPair(products, shownProductIds), 'brand'];
    case 'category':
      return [...buildCategoryPair(products, shownProductIds), 'category'];
    default:
      return [null, null, 'unknown'];
  }
}

