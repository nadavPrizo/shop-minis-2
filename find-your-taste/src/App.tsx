/**
 * Keep Or Skip - Main App Component
 * 
 * Swipe-based product discovery Mini:
 * 1. Load products and user history from Shop Minis hooks
 * 2. Initialize persona scores from buyer attributes and history
 * 3. Manage session state with swipe interactions
 * 4. Update preferences from Like actions (Skip is ignored)
 * 5. Display Results with personalized recommendations
 * 
 * Reference: Plan specification - swipe-based preference inference
 */

import { useState, useEffect, useMemo } from 'react';
import {
  usePopularProducts,
  useBuyerAttributes,
  useFollowedShops,
  useSavedProducts,
  useRecentProducts,
  useRecommendedProducts,
  Button,
} from '@shopify/shop-minis-react';
import type { Product } from '@shopify/shop-minis-react';
import { SwipeDeck } from './components/SwipeDeck';
import { Results } from './components/Results';
import {
  createInitialPersonaScores,
  updatePersonaScoresFromBuyerAttributes,
  updatePersonaScoresFromFollowedShops,
  updatePersonaScoresFromSavedProducts,
  updatePersonaScoresFromRecentProducts,
} from './lib/persona';
import { selectNextProduct } from './lib/feedLogic';
import {
  updatePreferencesFromLike,
  rankProducts,
} from './lib/scoring';
import {
  INITIAL_PREFERENCES,
  type SessionState,
  type PreferenceSignals,
} from './lib/types';

const DEFAULT_TOTAL_SWIPES = 10;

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

export function App() {
  // Product data hooks
  const popularProductsResult = usePopularProducts({ first: 50 });
  const products = popularProductsResult.products;
  const productsLoading = popularProductsResult.loading || false;
  const { products: recommendedProducts } = useRecommendedProducts();

  // User history hooks
  const { buyerAttributes } = useBuyerAttributes();
  const { shops: followedShops } = useFollowedShops();
  const { products: savedProducts } = useSavedProducts({ first: 20 });
  const { products: recentProducts } = useRecentProducts({ first: 20 });

  // Compute derived data
  const recentProductIds = useMemo(
    () => new Set(recentProducts?.map((p) => p.id) || []),
    [recentProducts]
  );


  // Get all product prices for bucket classification
  const allProductPrices = useMemo(() => {
    if (!products) return [];
    return products.map(extractPrice).filter(p => p > 0);
  }, [products]);

  // Initialize persona scores from hooks
  const initialPersonaScores = useMemo(() => {
    let scores = createInitialPersonaScores();

    // From buyer attributes
    if (buyerAttributes?.categoryAffinities) {
      // Convert TaxonomyCategory[] to string[]
      const categoryStrings = buyerAttributes.categoryAffinities.map(cat => 
        typeof cat === 'string' ? cat : String(cat)
      );
      scores = updatePersonaScoresFromBuyerAttributes(
        scores,
        categoryStrings
      );
    }

    // From followed shops
    if (followedShops) {
      scores = updatePersonaScoresFromFollowedShops(scores, followedShops.length);
    }

    // From saved products
    if (savedProducts) {
      scores = updatePersonaScoresFromSavedProducts(scores, savedProducts);
    }

    // From recent products
    scores = updatePersonaScoresFromRecentProducts(scores, recentProductIds);

    return scores;
  }, [buyerAttributes, followedShops, savedProducts, recentProductIds]);

  // Session state
  const [sessionState, setSessionState] = useState<SessionState>(() => ({
    currentSwipe: 1,
    totalSwipes: DEFAULT_TOTAL_SWIPES,
    swipes: [],
    preferences: {
      ...INITIAL_PREFERENCES,
      personaScores: initialPersonaScores,
    },
    shownProductIds: new Set(),
    likedProductIds: new Set(),
    isComplete: false,
  }));

  // Update persona scores when hooks data changes
  useEffect(() => {
    setSessionState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        personaScores: initialPersonaScores,
      },
    }));
  }, [initialPersonaScores]);

  // Calculate total swipes
  const totalSwipes = useMemo(() => {
    if (!products || products.length === 0) {
      return DEFAULT_TOTAL_SWIPES;
    }
    // Limit to available products
    return Math.min(DEFAULT_TOTAL_SWIPES, products.length);
  }, [products]);

  // Update total swipes if products change
  useEffect(() => {
    if (totalSwipes !== sessionState.totalSwipes) {
      setSessionState((prev) => ({
        ...prev,
        totalSwipes,
        currentSwipe: totalSwipes < prev.currentSwipe ? 1 : prev.currentSwipe,
        isComplete: false,
      }));
    }
  }, [totalSwipes, sessionState.totalSwipes]);

  // Get shown products array for diversity calculation
  const shownProducts = useMemo(() => {
    if (!products) return [];
    return products.filter(p => sessionState.shownProductIds.has(p.id));
  }, [products, sessionState.shownProductIds]);

  // Select current and next products using feed logic
  const currentProduct = useMemo(() => {
    if (!products || products.length === 0 || sessionState.isComplete) {
      return null;
    }
    return selectNextProduct(
      products,
      sessionState.shownProductIds,
      shownProducts,
      sessionState.preferences,
      sessionState.currentSwipe,
      sessionState.likedProductIds.size
    );
  }, [
    products,
    sessionState.shownProductIds,
    shownProducts,
    sessionState.preferences,
    sessionState.currentSwipe,
    sessionState.likedProductIds.size,
    sessionState.isComplete,
  ]);

  // Select next product for stack visualization
  const nextProduct = useMemo(() => {
    if (!products || !currentProduct || sessionState.isComplete) {
      return null;
    }
    const tempShownIds = new Set(sessionState.shownProductIds);
    tempShownIds.add(currentProduct.id);
    const tempShownProducts = [...shownProducts, currentProduct];
    
    return selectNextProduct(
      products,
      tempShownIds,
      tempShownProducts,
      sessionState.preferences,
      sessionState.currentSwipe + 1,
      sessionState.likedProductIds.size
    );
  }, [
    products,
    currentProduct,
    sessionState.shownProductIds,
    shownProducts,
    sessionState.preferences,
    sessionState.currentSwipe,
    sessionState.likedProductIds.size,
    sessionState.isComplete,
  ]);

  // Handle Like action
  const handleLike = () => {
    console.log('handleLike called in App', { hasProduct: !!currentProduct, isComplete: sessionState.isComplete });
    if (!currentProduct || sessionState.isComplete) {
      console.log('Like prevented in App:', { hasProduct: !!currentProduct, isComplete: sessionState.isComplete });
      return;
    }

    console.log('Processing like for product:', currentProduct.id);

    // Update preferences from like
    const updatedPreferences = updatePreferencesFromLike(
      sessionState.preferences,
      currentProduct,
      allProductPrices
    );

    // Create swipe result
    const swipeResult = {
      productId: currentProduct.id,
      action: 'like' as const,
      swipeNumber: sessionState.currentSwipe,
    };

    // Update shown and liked products
    const newShownProductIds = new Set(sessionState.shownProductIds);
    newShownProductIds.add(currentProduct.id);
    
    const newLikedProductIds = new Set(sessionState.likedProductIds);
    newLikedProductIds.add(currentProduct.id);

    // Check if we're done
    const nextSwipe = sessionState.currentSwipe + 1;
    const isComplete = nextSwipe > sessionState.totalSwipes;

    console.log('Updating state for like:', { nextSwipe, isComplete });

    setSessionState({
      currentSwipe: nextSwipe,
      totalSwipes: sessionState.totalSwipes,
      swipes: [...sessionState.swipes, swipeResult],
      preferences: updatedPreferences,
      shownProductIds: newShownProductIds,
      likedProductIds: newLikedProductIds,
      isComplete,
    });
  };

  // Handle Skip action
  const handleSkip = () => {
    console.log('handleSkip called in App', { hasProduct: !!currentProduct, isComplete: sessionState.isComplete });
    if (!currentProduct || sessionState.isComplete) {
      console.log('Skip prevented in App:', { hasProduct: !!currentProduct, isComplete: sessionState.isComplete });
      return;
    }

    console.log('Processing skip for product:', currentProduct.id);

    // Create swipe result (skip doesn't update preferences)
    const swipeResult = {
      productId: currentProduct.id,
      action: 'skip' as const,
      swipeNumber: sessionState.currentSwipe,
    };

    // Update shown products (but not liked)
    const newShownProductIds = new Set(sessionState.shownProductIds);
    newShownProductIds.add(currentProduct.id);

    // Update total swipes count
    const updatedPreferences: PreferenceSignals = {
      ...sessionState.preferences,
      totalSwipes: sessionState.preferences.totalSwipes + 1,
    };

    // Check if we're done
    const nextSwipe = sessionState.currentSwipe + 1;
    const isComplete = nextSwipe > sessionState.totalSwipes;

    console.log('Updating state for skip:', { nextSwipe, isComplete });

    setSessionState({
      currentSwipe: nextSwipe,
      totalSwipes: sessionState.totalSwipes,
      swipes: [...sessionState.swipes, swipeResult],
      preferences: updatedPreferences,
      shownProductIds: newShownProductIds,
      likedProductIds: sessionState.likedProductIds, // No change
      isComplete,
    });
  };

  // Calculate recommendations when complete
  const finalRecommendedProducts = useMemo(() => {
    if (!sessionState.isComplete) {
      return [];
    }

    // Prefer useRecommendedProducts if available
    if (recommendedProducts && recommendedProducts.length > 0) {
      // Filter out shown products and take top 20
      const filtered = recommendedProducts
        .filter((p) => !sessionState.shownProductIds.has(p.id))
        .slice(0, 20);
      if (filtered.length > 0) {
        return filtered;
      }
    }

    // Fallback: rank from product pool
    if (!products || products.length === 0) {
      return [];
    }

    const availableProducts = products.filter(
      (p) => !sessionState.shownProductIds.has(p.id)
    );

    const pool = availableProducts.length >= 20 ? availableProducts : products;
    return rankProducts(pool, sessionState.preferences, allProductPrices);
  }, [
    sessionState.isComplete,
    sessionState.shownProductIds,
    sessionState.preferences,
    recommendedProducts,
    products,
    allProductPrices,
  ]);

  // Handle restart
  const handleRestart = () => {
    setSessionState({
      currentSwipe: 1,
      totalSwipes,
      swipes: [],
      preferences: {
        ...INITIAL_PREFERENCES,
        personaScores: initialPersonaScores,
      },
      shownProductIds: new Set(),
      likedProductIds: new Set(),
      isComplete: false,
    });
  };

  // Loading state
  const isLoading = productsLoading || (products === null || products === undefined);
  const hasEnoughProducts = products && Array.isArray(products) && products.length >= 1;

  if (isLoading) {
    return (
      <div 
        className="flex flex-col items-center justify-center h-screen p-4"
        style={{
          backgroundImage: 'linear-gradient(174.2deg, rgba(255,244,228,1) 7.1%, rgba(240,246,238,1) 67.4%)',
        }}
      >
        <div 
          className="backdrop-blur-sm rounded-3xl p-8 shadow-2xl"
          style={{
            background: 'rgba(255, 255, 255, 0.95)',
            border: '2px solid rgba(255, 244, 228, 0.5)',
          }}
        >
          <h1 
            className="text-2xl font-bold mb-6 text-center"
            style={{ color: '#5a6b5a' }}
          >
            Keep Or Skip
          </h1>
          <div className="space-y-4">
            <div 
              className="w-full h-48 rounded-2xl shimmer-premium"
              style={{
                background: 'linear-gradient(90deg, rgba(240, 246, 238, 0.3) 0%, rgba(255, 244, 228, 0.3) 50%, rgba(240, 246, 238, 0.3) 100%)',
              }}
            />
            <div 
              className="w-full h-48 rounded-2xl shimmer-premium"
              style={{
                background: 'linear-gradient(90deg, rgba(240, 246, 238, 0.3) 0%, rgba(255, 244, 228, 0.3) 50%, rgba(240, 246, 238, 0.3) 100%)',
              }}
            />
          </div>
          <div className="flex justify-center mt-6">
            <div className="flex gap-2">
              <div 
                className="w-2 h-2 rounded-full loading-dot"
                style={{ backgroundColor: '#6b8e6b' }}
              />
              <div 
                className="w-2 h-2 rounded-full loading-dot"
                style={{ backgroundColor: '#6b8e6b' }}
              />
              <div 
                className="w-2 h-2 rounded-full loading-dot"
                style={{ backgroundColor: '#6b8e6b' }}
              />
            </div>
          </div>
          <p 
            className="text-sm text-center mt-4"
            style={{ color: '#8b9b8b' }}
          >
            Loading products...
          </p>
        </div>
      </div>
    );
  }

  // Error state - not enough products
  if (!hasEnoughProducts) {
    return (
      <div 
        className="flex flex-col items-center justify-center h-screen p-4"
        style={{
          backgroundImage: 'linear-gradient(174.2deg, rgba(255,244,228,1) 7.1%, rgba(240,246,238,1) 67.4%)',
        }}
      >
        <div 
          className="backdrop-blur-sm rounded-3xl p-8 shadow-2xl max-w-sm w-full"
          style={{
            background: 'rgba(255, 255, 255, 0.95)',
            border: '2px solid rgba(255, 244, 228, 0.5)',
          }}
        >
          <h1 
            className="text-2xl font-bold mb-4 text-center"
            style={{ color: '#5a6b5a' }}
          >
            Keep Or Skip
          </h1>
          <p 
            className="text-base text-center mb-6"
            style={{ color: '#6b8e6b' }}
          >
            {products && products.length > 0
              ? `Only ${products.length} product(s) available. Need at least 1.`
              : 'No products available. Please try again later.'}
          </p>
          <Button
            variant="default"
            size="lg"
            className="w-full premium-button"
            style={{
              background: 'linear-gradient(135deg, rgba(240, 246, 238, 0.9) 0%, rgba(255, 244, 228, 0.9) 100%)',
              border: '1px solid rgba(240, 246, 238, 0.6)',
              color: '#5a6b5a',
            }}
            onClick={handleRestart}
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  // Results screen
  if (sessionState.isComplete) {
    return (
      <Results
        recommendedProducts={finalRecommendedProducts}
        preferences={sessionState.preferences}
        onRestart={handleRestart}
      />
    );
  }

  // Swipe screen
  return (
    <div 
      className="h-screen flex flex-col overflow-hidden relative"
      style={{
        backgroundImage: 'linear-gradient(174.2deg, rgba(255,244,228,1) 7.1%, rgba(240,246,238,1) 67.4%)',
      }}
    >
      
      {/* Header */}
      <div className="relative z-10 px-4 pt-6 pb-2">
        <h1 
          className="text-2xl font-bold text-center mb-2 drop-shadow-sm"
          style={{ color: '#5a6b5a' }}
        >
        Keep Or Skip
        </h1>
      </div>
      
      {/* Main content */}
      <div className="relative z-10 flex-1">
        <SwipeDeck
          currentProduct={currentProduct}
          nextProduct={nextProduct}
          currentSwipe={sessionState.currentSwipe}
          totalSwipes={sessionState.totalSwipes}
          onLike={handleLike}
          onSkip={handleSkip}
          disabled={!currentProduct}
        />
      </div>
    </div>
  );
}
