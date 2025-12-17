/**
 * Results Component
 * 
 * Displays personalized product recommendations based on user persona.
 * Shows "Taste Profile" with top persona and explanation.
 * Uses Shop Minis List component for virtualized scrolling.
 * 
 * Reference: Plan specification - Taste Profile screen with persona
 */

import { useState, useEffect, useRef } from 'react';
import { List, ProductCard, Button } from '@shopify/shop-minis-react';
import type { Product } from '@shopify/shop-minis-react';
import { getDominantPreference } from '../lib/scoring';
import type { PreferenceSignals } from '../lib/types';

interface ResultsProps {
  /** Ranked list of recommended products (top 20) */
  recommendedProducts: Product[];
  
  /** User's preference signals for explanation */
  preferences: PreferenceSignals;
  
  /** Callback to restart the session */
  onRestart: () => void;
}

/**
 * Results - Personalized recommendations display
 * 
 * Shows "Taste Profile" with top persona, explanation, and top 20
 * recommended products in a virtualized list with restart button.
 */
export function Results({
  recommendedProducts,
  preferences,
  onRestart,
}: ResultsProps) {
  const listContainerRef = useRef<HTMLDivElement>(null);
  const [listHeight, setListHeight] = useState(800);

  // Calculate dynamic height for the list based on viewport
  useEffect(() => {
    const updateHeight = () => {
      // Use viewport height minus approximate header (200px) and button area (120px)
      const calculatedHeight = Math.max(600, window.innerHeight - 320);
      setListHeight(calculatedHeight);
    };

    updateHeight();
    const resizeObserver = new ResizeObserver(updateHeight);
    if (listContainerRef.current) {
      resizeObserver.observe(listContainerRef.current);
    }
    window.addEventListener('resize', updateHeight);
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateHeight);
    };
  }, []);

  // Format products into rows of 2 for grid display
  const productRows = Array.from(
    { length: Math.ceil(recommendedProducts.length / 2) },
    (_, i) => recommendedProducts.slice(i * 2, i * 2 + 2)
  );

  // Get explanation based on strongest signal
  const dominantPreference = getDominantPreference(preferences);
  let explanationText = 'Based on what you liked';
  
  if (dominantPreference.type === 'brand' && dominantPreference.value) {
    explanationText = `You're drawn to ${dominantPreference.value}`;
  } else if (dominantPreference.type === 'category' && dominantPreference.value) {
    explanationText = `You love ${dominantPreference.value}`;
  } else if (dominantPreference.type === 'price' && dominantPreference.value === 'higher') {
    explanationText = 'You prefer premium quality';
  } else if (dominantPreference.type === 'price' && dominantPreference.value === 'lower') {
    explanationText = 'You value great deals';
  }

  return (
    <div 
      className="flex flex-col h-full relative overflow-hidden"
      style={{
        backgroundImage: 'linear-gradient(174.2deg, rgba(255,244,228,1) 7.1%, rgba(240,246,238,1) 67.4%)',
      }}
    >
      {/* Results Header */}
      <div className="relative z-10 px-6 pt-8 pb-6">
        <div 
          className="backdrop-blur-sm rounded-3xl p-6 shadow-xl"
          style={{
            background: 'rgba(255, 255, 255, 0.95)',
            border: '2px solid rgba(255, 244, 228, 0.5)',
          }}
        >
          <h1 
            className="text-2xl font-bold mb-3 text-center"
            style={{ color: '#5a6b5a' }}
          >
            We've got your taste
          </h1>
          <p 
            className="text-base text-center leading-relaxed"
            style={{ color: '#6b8e6b' }}
          >
            {explanationText}
          </p>
        </div>
      </div>

      {/* Product list */}
      <div ref={listContainerRef} className="relative z-10 flex-1 px-4 pb-32 min-h-0">
        {productRows.length > 0 ? (
          <div 
            className="backdrop-blur-sm rounded-t-3xl shadow-xl h-full overflow-hidden"
            style={{
              background: 'rgba(255, 255, 255, 0.9)',
              border: '2px solid rgba(240, 246, 238, 0.5)',
              borderBottom: 'none',
            }}
          >
            <List
              items={productRows}
              height={listHeight}
              showScrollbar={true}
              renderItem={(productRow) => (
                <div className="grid grid-cols-2 gap-4 p-4">
                  {productRow.map((product) => (
                    <div key={product.id} className="product-reveal">
                      <ProductCard product={product} />
                    </div>
                  ))}
                </div>
              )}
            />
          </div>
        ) : (
          <div className="flex items-center justify-center h-full">
            <div 
              className="backdrop-blur-sm rounded-2xl p-8 shadow-lg"
              style={{
                background: 'rgba(255, 255, 255, 0.95)',
                border: '2px solid rgba(255, 244, 228, 0.5)',
              }}
            >
              <p 
                className="text-center"
                style={{ color: '#8b9b8b' }}
              >
                No recommendations available
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Sticky Start Over button - Always visible at bottom */}
      <div 
        className="fixed bottom-0 left-0 right-0 z-50 px-6 pb-6 pt-4 pointer-events-none"
        style={{
          background: 'linear-gradient(to top, rgba(255,244,228,1) 0%, rgba(255,244,228,0.95) 70%, transparent 100%)',
        }}
      >
        <div className="pointer-events-auto">
          <Button
            variant="default"
            size="lg"
            className="w-full premium-button shadow-lg backdrop-blur-sm"
            style={{
              background: 'linear-gradient(135deg, rgba(240, 246, 238, 0.9) 0%, rgba(255, 244, 228, 0.9) 100%)',
              border: '1px solid rgba(240, 246, 238, 0.6)',
              color: '#5a6b5a',
              minHeight: '56px',
              fontSize: '18px',
              fontWeight: '600',
            }}
            onClick={() => {
              console.log('Start Over button clicked');
              onRestart();
            }}
          >
            Start Over
          </Button>
        </div>
      </div>
    </div>
  );
}

