/**
 * ProductCard component for swipe interface
 * 
 * Large, centered card optimized for swipe interactions.
 * Shows drag state with rotation and translation.
 * 
 * Reference: Plan specification - swipe-based product card
 */

import { ProductCard as ShopifyProductCard } from '@shopify/shop-minis-react';
import type { Product } from '@shopify/shop-minis-react';

interface ProductCardProps {
  /** Product to display */
  product: Product;
  
  /** Drag offset X (for swipe animation) */
  dragX?: number;
  
  /** Drag offset Y (for swipe animation) */
  dragY?: number;
  
  /** Whether card is being dragged */
  isDragging?: boolean;
  
  /** Whether card is in stack (behind main card) */
  isStacked?: boolean;
  
  /** Exit direction for swipe-off animation */
  exitDirection?: 'left' | 'right' | null;
  
  /** Callback for Like button */
  onLike?: () => void;
  
  /** Callback for Skip button */
  onSkip?: () => void;
  
  /** Whether buttons are disabled */
  disabled?: boolean;
}

/**
 * ProductCard - Swipeable product card
 * 
 * Displays product image, title, and price in a large, centered card.
 * Supports drag state for swipe animations with rotation.
 */
export function ProductCard({
  product,
  dragX = 0,
  dragY = 0,
  isDragging = false,
  isStacked = false,
  exitDirection = null,
  onLike,
  onSkip,
  disabled = false,
}: ProductCardProps) {

  // Calculate rotation - natural slight tilt to right when not dragging
  const baseRotation = isStacked ? 0 : 2; // Slight tilt to right like image
  const dragRotation = isDragging ? Math.max(-8, Math.min(8, dragX * 0.06)) : 0;
  const rotation = isDragging ? dragRotation : baseRotation;
  
  // Calculate exit rotation (subtle rotation during exit)
  const exitRotation = exitDirection === 'right' ? 8 : exitDirection === 'left' ? -8 : 0;
  
  // Calculate opacity with smooth transitions
  let opacity = 1;
  if (isStacked) {
    opacity = 0.6;
  } else if (exitDirection) {
    opacity = 0;
  }
  
  // Calculate scale and position for stacked cards - exact like image
  const scale = isStacked ? 0.96 : 1;
  const stackTranslateY = isStacked ? 12 : 0;
  const stackTranslateX = isStacked ? -4 : 0; // Slight offset for depth

  // Transform style for drag, stack, and exit states
  let transform: string;
  if (exitDirection === 'right') {
    // Exit to right with subtle rotation and slight upward movement
    transform = `translateX(120%) translateY(-10px) rotate(${exitRotation}deg) scale(0.95)`;
  } else if (exitDirection === 'left') {
    // Exit to left with subtle rotation and slight upward movement  
    transform = `translateX(-120%) translateY(-10px) rotate(${exitRotation}deg) scale(0.95)`;
  } else if (isDragging) {
    // During drag with rotation
    transform = `translate(${dragX}px, ${dragY}px) rotate(${rotation}deg)`;
  } else {
    // Normal or stacked - exact like image with slight tilt
    transform = `scale(${scale}) translate(${stackTranslateX}px, ${stackTranslateY}px) rotate(${rotation}deg)`;
  }

  // Determine transition class with spring easing
  let transitionClass = '';
  if (exitDirection) {
    transitionClass = 'transition-all duration-400 ease-spring';
  } else if (isDragging) {
    transitionClass = 'transition-none';
  } else if (isStacked) {
    transitionClass = 'card-stack-spring';
  } else {
    transitionClass = 'card-enter-spring';
  }

  return (
    <>
      <div
        className={`
          absolute inset-0 flex flex-col 
          rounded-3xl overflow-hidden 
          gpu-accelerated
          ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}
          ${transitionClass}
          ${!isDragging && !exitDirection ? 'card-float' : ''}
        `}
        style={{
          background: 'rgba(255, 255, 255, 0.95)',
          border: '2px solid rgba(255, 244, 228, 0.5)',
          transform,
          opacity,
          touchAction: isDragging ? 'none' : 'auto',
          willChange: isDragging || exitDirection ? 'transform, opacity' : 'auto',
          boxShadow: isStacked 
            ? '0 4px 20px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.06)' 
            : '0 8px 32px rgba(0,0,0,0.12), 0 4px 16px rgba(0,0,0,0.08)',
        }}
      >
      {/* Shopify ProductCard */}
      <div className="">
        <ShopifyProductCard
          product={product}
          touchable={true}
          favoriteButtonDisabled={true}
          badgeVariant='secondary'
          variant="default"
        />
      </div>
    </div>

    {/* Action Buttons - Outside card container, below the card */}
    {!isStacked && (
      <div 
        className="absolute left-0 right-0 flex items-center gap-3 px-4"
        style={{ 
          position: 'absolute',
          top: '100%', // Position below the card
          marginTop: '16px',
          zIndex: 20,
          pointerEvents: 'auto',
        }}
      >
        {/* Skip Button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('Skip button clicked', { disabled, hasOnSkip: !!onSkip });
            if (!disabled && onSkip) {
              console.log('Calling onSkip');
              onSkip();
            } else {
              console.log('Skip prevented:', { disabled, hasOnSkip: !!onSkip });
            }
          }}
          onMouseDown={(e) => {
            e.stopPropagation();
          }}
          onTouchStart={(e) => {
            e.stopPropagation();
          }}
          disabled={disabled}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl active:scale-95 transition-all duration-200 ease-spring disabled:opacity-50"
          style={{ 
            minHeight: '48px',
            background: 'rgba(255, 244, 228, 0.8)',
            border: '1px solid rgba(240, 246, 238, 0.5)',
            pointerEvents: disabled ? 'none' : 'auto',
            zIndex: 20,
            position: 'relative',
            touchAction: 'manipulation',
          }}
        >
          <svg
            className="w-5 h-5"
            style={{ color: '#8b7355' }}
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
          <span className="font-medium text-sm" style={{ color: '#8b7355' }}>Skip</span>
        </button>

        {/* Like Button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('Like button clicked', { disabled, hasOnLike: !!onLike });
            if (!disabled && onLike) {
              console.log('Calling onLike');
              onLike();
            } else {
              console.log('Like prevented:', { disabled, hasOnLike: !!onLike });
            }
          }}
          onMouseDown={(e) => {
            e.stopPropagation();
          }}
          onTouchStart={(e) => {
            e.stopPropagation();
          }}
          disabled={disabled}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl hover:opacity-90 active:scale-95 transition-all duration-200 ease-spring shadow-md disabled:opacity-50"
          style={{ 
            minHeight: '48px',
            background: 'linear-gradient(135deg, rgba(240, 246, 238, 0.9) 0%, rgba(255, 244, 228, 0.9) 100%)',
            border: '1px solid rgba(240, 246, 238, 0.6)',
            pointerEvents: disabled ? 'none' : 'auto',
            zIndex: 20,
            position: 'relative',
            touchAction: 'manipulation',
          }}
        >
          <svg
            className="w-5 h-5"
            fill="currentColor"
            viewBox="0 0 24 24"
            style={{ color: '#6b8e6b' }}
          >
            <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
          </svg>
          <span className="font-medium text-sm" style={{ color: '#6b8e6b' }}>Like</span>
        </button>
      </div>
    )}
    </>
  );
}
