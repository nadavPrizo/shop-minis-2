/**
 * SwipeDeck component
 * 
 * Main swipe container with gesture handling, card stack visualization,
 * and swipe animations. Manages the swipeable product card stack.
 * 
 * Reference: Plan specification - swipe deck with gestures and animations
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import type { Product } from '@shopify/shop-minis-react';
import { ProductCard } from './ProductCard';
import { Progress } from './Progress';

interface SwipeDeckProps {
  /** Current product to display */
  currentProduct: Product | null;
  
  /** Next product (for stack visualization) */
  nextProduct: Product | null;
  
  /** Current swipe number (1-indexed) */
  currentSwipe: number;
  
  /** Total number of swipes */
  totalSwipes: number;
  
  /** Callback when product is liked */
  onLike: () => void;
  
  /** Callback when product is skipped */
  onSkip: () => void;
  
  /** Whether interactions are disabled */
  disabled?: boolean;
}

const SWIPE_THRESHOLD = 100; // Minimum distance to trigger swipe
const SWIPE_VELOCITY_THRESHOLD = 0.5; // Minimum velocity for quick swipe

/**
 * SwipeDeck - Swipeable product card container
 * 
 * Handles drag gestures, card stack visualization, and swipe animations.
 * Supports both touch and mouse interactions.
 */
export function SwipeDeck({
  currentProduct,
  nextProduct,
  currentSwipe,
  totalSwipes,
  onLike,
  onSkip,
  disabled = false,
}: SwipeDeckProps) {
  const [dragX, setDragX] = useState(0);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(null);
  const [showLikeIndicator, setShowLikeIndicator] = useState(false);
  const [showSkipIndicator, setShowSkipIndicator] = useState(false);
  const [showSwipeHints, setShowSwipeHints] = useState(true);
  
  const dragStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // Reset drag state when product changes
  useEffect(() => {
    if (currentProduct) {
      setDragX(0);
      setDragY(0);
      setIsDragging(false);
      setIsAnimating(false);
      setExitDirection(null);
      setShowLikeIndicator(false);
      setShowSkipIndicator(false);
      dragStartRef.current = null;
    }
  }, [currentProduct]);

  const handleMove = useCallback((clientX: number, clientY: number) => {
    if (!isDragging || !dragStartRef.current || disabled || isAnimating) return;
    
    const deltaX = clientX - dragStartRef.current.x;
    const deltaY = clientY - dragStartRef.current.y;
    
    setDragX(deltaX);
    setDragY(deltaY);
    
    // Hide hints when user starts dragging
    if (showSwipeHints) {
      setShowSwipeHints(false);
    }
  }, [isDragging, disabled, isAnimating, showSwipeHints]);

  const handleEnd = useCallback(() => {
    // Always reset dragging state, even if conditions aren't met
    if (!isDragging) return;
    
    // If we're already animating or disabled, just reset
    if (disabled || isAnimating) {
      setIsDragging(false);
      setDragX(0);
      setDragY(0);
      dragStartRef.current = null;
      return;
    }
    
    if (!dragStartRef.current) {
      setIsDragging(false);
      return;
    }
    
    const currentDragX = dragX;
    const currentDragY = dragY;
    const distance = Math.sqrt(currentDragX * currentDragX + currentDragY * currentDragY);
    const time = Date.now() - dragStartRef.current.time;
    const velocity = distance / Math.max(time, 1);
    
    // Determine swipe direction and threshold
    const isRightSwipe = currentDragX > SWIPE_THRESHOLD || (currentDragX > 50 && velocity > SWIPE_VELOCITY_THRESHOLD);
    const isLeftSwipe = currentDragX < -SWIPE_THRESHOLD || (currentDragX < -50 && velocity > SWIPE_VELOCITY_THRESHOLD);
    
    // Clear drag start ref
    dragStartRef.current = null;
    
    if (isRightSwipe) {
      // Swipe right = Like - animate off to the right with fade
      // Keep isDragging true momentarily, set exit direction immediately
      setIsAnimating(true);
      setExitDirection('right');
      // Delay isDragging reset to allow exit animation to use drag values
      setTimeout(() => setIsDragging(false), 10);
      setTimeout(() => {
        onLike();
      }, 350);
    } else if (isLeftSwipe) {
      // Swipe left = Skip - animate off to the left with fade
      // Keep isDragging true momentarily, set exit direction immediately
      setIsAnimating(true);
      setExitDirection('left');
      // Delay isDragging reset to allow exit animation to use drag values
      setTimeout(() => setIsDragging(false), 10);
      setTimeout(() => {
        onSkip();
      }, 350);
    } else {
      // Snap back to center
      setIsDragging(false);
      setIsAnimating(true);
      setDragX(0);
      setDragY(0);
      setTimeout(() => {
        setIsAnimating(false);
      }, 200);
    }
  }, [isDragging, disabled, isAnimating, dragX, dragY, onLike, onSkip]);

  // Cleanup: Add document-level mouse listeners during drag
  useEffect(() => {
    if (!isDragging) return;

    const handleDocumentMouseMove = (e: MouseEvent) => {
      if (dragStartRef.current) {
        handleMove(e.clientX, e.clientY);
      }
    };

    const handleDocumentMouseUp = () => {
      handleEnd();
    };

    // Safety timeout: reset if drag state gets stuck for more than 5 seconds
    const safetyTimeout = setTimeout(() => {
      if (isDragging) {
        setIsDragging(false);
        setDragX(0);
        setDragY(0);
        dragStartRef.current = null;
        setIsAnimating(false);
      }
    }, 5000);

    document.addEventListener('mousemove', handleDocumentMouseMove);
    document.addEventListener('mouseup', handleDocumentMouseUp);

    return () => {
      clearTimeout(safetyTimeout);
      document.removeEventListener('mousemove', handleDocumentMouseMove);
      document.removeEventListener('mouseup', handleDocumentMouseUp);
    };
  }, [isDragging, handleMove, handleEnd]);

  const handleStart = (clientX: number, clientY: number) => {
    if (disabled || isAnimating || !currentProduct) return;
    
    dragStartRef.current = { x: clientX, y: clientY, time: Date.now() };
    setIsDragging(true);
    
    // Hide hints when user starts interacting
    if (showSwipeHints) {
      setShowSwipeHints(false);
    }
  };

  // Touch handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    handleStart(touch.clientX, touch.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    e.preventDefault();
    const touch = e.touches[0];
    handleMove(touch.clientX, touch.clientY);
  };

  const handleTouchEnd = () => {
    handleEnd();
  };

  // Mouse handlers (for desktop testing)
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    handleStart(e.clientX, e.clientY);
  };

  // Note: Mouse move/up are handled at document level via useEffect
  const handleMouseUp = () => {
    handleEnd();
  };

  // Button handlers
  const handleLikePress = () => {
    console.log('handleLikePress called', { disabled, isAnimating, hasProduct: !!currentProduct });
    if (disabled || isAnimating || !currentProduct) {
      console.log('Like prevented:', { disabled, isAnimating, hasProduct: !!currentProduct });
      return;
    }
    console.log('Setting like animation');
    // Hide hints when button is clicked
    setShowSwipeHints(false);
    // Show like indicator immediately
    setShowLikeIndicator(true);
    setIsAnimating(true);
    // Small delay to show indicator, then start exit animation
    setTimeout(() => {
      setExitDirection('right');
      setTimeout(() => {
        console.log('Calling onLike callback');
        onLike();
      }, 350);
    }, 100);
  };

  const handleSkipPress = () => {
    console.log('handleSkipPress called', { disabled, isAnimating, hasProduct: !!currentProduct });
    if (disabled || isAnimating || !currentProduct) {
      console.log('Skip prevented:', { disabled, isAnimating, hasProduct: !!currentProduct });
      return;
    }
    console.log('Setting skip animation');
    // Hide hints when button is clicked
    setShowSwipeHints(false);
    // Show skip indicator immediately
    setShowSkipIndicator(true);
    setIsAnimating(true);
    // Small delay to show indicator, then start exit animation
    setTimeout(() => {
      setExitDirection('left');
      setTimeout(() => {
        console.log('Calling onSkip callback');
        onSkip();
      }, 350);
    }, 100);
  };

  if (!currentProduct) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-gray-500">No products available</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <Progress current={currentSwipe} total={totalSwipes} />
      
      {/* Card Container - Centered exactly like image */}
      <div className="flex-1 relative flex items-center justify-center px-4 py-4 min-h-0">
        <div
          ref={cardRef}
          className="relative w-full max-w-sm aspect-[3/4]"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
        >
          {/* Next card (stacked) */}
          {nextProduct && (
            <ProductCard
              product={nextProduct}
              isStacked={true}
            />
          )}
          
          {/* Current card (swipeable) */}
          <ProductCard
            product={currentProduct}
            dragX={dragX}
            dragY={dragY}
            isDragging={isDragging}
            isStacked={false}
            exitDirection={exitDirection}
            onLike={handleLikePress}
            onSkip={handleSkipPress}
            disabled={disabled || isAnimating}
          />
          
          {/* Like indicator (when swiping right OR button clicked) */}
          {(dragX > 50 || showLikeIndicator) && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 transition-all duration-200 ease-spring">
              <div 
                className="flex flex-col items-center gap-3 like-heart-beat"
                style={{
                  transform: showLikeIndicator 
                    ? 'scale(1.2)' 
                    : `scale(${Math.min(1 + (dragX - 50) * 0.002, 1.3)})`,
                  opacity: showLikeIndicator 
                    ? 1 
                    : Math.min((dragX - 50) / 100, 1),
                }}
              >
                <div 
                  className="w-20 h-20 rounded-full backdrop-blur-sm flex items-center justify-center shadow-lg"
                  style={{
                    background: 'rgba(240, 246, 238, 0.9)',
                    border: '2px solid rgba(255, 244, 228, 0.6)',
                  }}
                >
                  <svg
                    className="w-10 h-10 drop-shadow-sm"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                    style={{ color: '#6b8e6b' }}
                  >
                    <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
                  </svg>
                </div>
                <div 
                  className="backdrop-blur-sm px-4 py-2 rounded-full shadow-lg"
                  style={{
                    background: 'rgba(255, 255, 255, 0.95)',
                    border: '1px solid rgba(240, 246, 238, 0.6)',
                  }}
                >
                  <p className="font-semibold text-sm" style={{ color: '#6b8e6b' }}>Like</p>
                </div>
              </div>
            </div>
          )}
          
          {/* Skip indicator (when swiping left OR button clicked) */}
          {(dragX < -50 || showSkipIndicator) && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 transition-all duration-200 ease-spring">
              <div 
                className="flex flex-col items-center gap-3"
                style={{
                  transform: showSkipIndicator 
                    ? 'scale(1.2)' 
                    : `scale(${Math.min(1 + (Math.abs(dragX) - 50) * 0.002, 1.3)})`,
                  opacity: showSkipIndicator 
                    ? 1 
                    : Math.min((Math.abs(dragX) - 50) / 100, 1),
                }}
              >
                <div 
                  className="w-20 h-20 rounded-full backdrop-blur-sm flex items-center justify-center shadow-lg"
                  style={{
                    background: 'rgba(255, 244, 228, 0.9)',
                    border: '2px solid rgba(240, 246, 238, 0.6)',
                    position: 'relative',
                  }}
                >
                  <svg
                    className="w-10 h-10 drop-shadow-sm"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={3}
                    viewBox="0 0 24 24"
                    style={{ 
                      color: '#8b7355',
                      display: 'block',
                      position: 'relative',
                      zIndex: 1,
                    }}
                    preserveAspectRatio="xMidYMid meet"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </div>
                <div 
                  className="backdrop-blur-sm px-4 py-2 rounded-full shadow-lg"
                  style={{
                    background: 'rgba(255, 255, 255, 0.95)',
                    border: '1px solid rgba(255, 244, 228, 0.6)',
                  }}
                >
                  <p className="font-semibold text-sm" style={{ color: '#8b7355' }}>Skip</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Swipe Hints - Left and Right sides, positioned higher */}
      {showSwipeHints && !isDragging && !isAnimating && currentProduct && (
        <>
          {/* Left Side - Swipe Left */}
          <div 
            className="absolute left-0 top-[36%] flex flex-col items-center gap-2 pointer-events-none z-30"
            style={{ 
              opacity: 0.7,
              animation: 'gentle-pulse 2s ease-in-out infinite'
            }}
          >
            <div className="flex items-center -space-x-4">
              <svg
                className="w-8 h-8"
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                viewBox="0 0 24 24"
                style={{ color: '#8b7355' }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              <svg
                className="w-8 h-8"
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                viewBox="0 0 24 24"
                style={{ color: '#8b7355' }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              <svg
                className="w-8 h-8"
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                viewBox="0 0 24 24"
                style={{ color: '#8b7355' }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </div>
            <p className="text-sm font-semibold" style={{ color: '#8b7355' }}>Swipe</p>
          </div>
          
          {/* Right Side - Swipe Right */}
          <div 
            className="absolute right-0 top-[36%] flex flex-col items-center gap-2 pointer-events-none z-30"
            style={{ 
              opacity: 0.7,
              animation: 'gentle-pulse 2s ease-in-out infinite'
            }}
          >
            <div className="flex items-center -space-x-4">
              <svg
                className="w-8 h-8"
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                viewBox="0 0 24 24"
                style={{ color: '#6b8e6b' }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
              <svg
                className="w-8 h-8"
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                viewBox="0 0 24 24"
                style={{ color: '#6b8e6b' }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
              <svg
                className="w-8 h-8"
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                viewBox="0 0 24 24"
                style={{ color: '#6b8e6b' }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </div>
            <p className="text-sm font-semibold" style={{ color: '#6b8e6b' }}>Swipe</p>
          </div>
        </>
      )}
      
    </div>
  );
}

