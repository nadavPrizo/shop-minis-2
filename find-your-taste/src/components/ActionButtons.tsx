/**
 * ActionButtons component - Premium swipe buttons
 * 
 * Spring-animated Like and Skip buttons matching the premium design.
 * Optimized for mobile touch with haptic-like feedback.
 */

import { useState } from 'react';

interface ActionButtonsProps {
  /** Callback when Like button is pressed */
  onLike: () => void;
  
  /** Callback when Skip button is pressed */
  onSkip: () => void;
  
  /** Whether buttons are disabled */
  disabled?: boolean;
}

/**
 * ActionButtons - Premium animated button controls
 * 
 * Features spring animations, subtle shadows, and premium styling
 * that matches the overall card design aesthetic.
 */
export function ActionButtons({
  onLike,
  onSkip,
  disabled = false,
}: ActionButtonsProps) {
  const [likePressed, setLikePressed] = useState(false);
  const [skipPressed, setSkipPressed] = useState(false);

  const handleLikePress = () => {
    if (disabled) return;
    setLikePressed(true);
    setTimeout(() => {
      setLikePressed(false);
      onLike();
    }, 180);
  };

  const handleSkipPress = () => {
    if (disabled) return;
    setSkipPressed(true);
    setTimeout(() => {
      setSkipPressed(false);
      onSkip();
    }, 180);
  };

  return (
    <div className="flex items-center justify-center gap-8 px-6 py-8">
      {/* Skip Button */}
      <button
        onClick={handleSkipPress}
        disabled={disabled}
        className={`
          premium-button skip-button
          relative flex items-center justify-center gap-3
          px-8 py-4 rounded-full
          bg-white/90 backdrop-blur-sm
          border border-gray-200/50
          shadow-lg shadow-gray-900/10
          transition-all duration-300 ease-spring
          active:scale-95 hover:scale-105
          disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100
          ${skipPressed ? 'scale-95 shadow-md' : ''}
        `}
        style={{
          transform: skipPressed ? 'scale(0.95) translateY(1px)' : 'scale(1) translateY(0px)',
        }}
        aria-label="Skip this product"
      >
        <svg
          className={`w-5 h-5 text-gray-600 transition-transform duration-200 ease-spring ${
            skipPressed ? 'scale-90' : 'scale-100'
          }`}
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
        <span className="text-gray-700 font-medium text-base">Skip</span>
      </button>

      {/* Like Button */}
      <button
        onClick={handleLikePress}
        disabled={disabled}
        className={`
          premium-button like-button
          relative flex items-center justify-center gap-3
          px-8 py-4 rounded-full
          bg-gradient-to-r from-pink-500 to-coral-500
          border border-pink-400/30
          shadow-lg shadow-pink-500/25
          transition-all duration-300 ease-spring
          active:scale-95 hover:scale-105 hover:shadow-xl hover:shadow-pink-500/30
          disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100
          ${likePressed ? 'scale-95 shadow-md' : ''}
        `}
        style={{
          background: 'linear-gradient(135deg, #ec4899 0%, #f97316 100%)',
          transform: likePressed ? 'scale(0.95) translateY(1px)' : 'scale(1) translateY(0px)',
        }}
        aria-label="Like this product"
      >
        <svg
          className={`w-5 h-5 text-white transition-all duration-200 ease-spring ${
            likePressed ? 'scale-110 drop-shadow-lg' : 'scale-100'
          }`}
          fill="currentColor"
          stroke="none"
          viewBox="0 0 24 24"
        >
          <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
        </svg>
        <span className="text-white font-medium text-base">Like</span>
      </button>
    </div>
  );
}

