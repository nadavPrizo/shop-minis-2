/**
 * Progress component
 * 
 * Animated progress bar with micro-copy for swipe flow.
 * Shows current progress with easing animations.
 * 
 * Reference: Plan specification - progress bar with micro-copy
 */

interface ProgressProps {
  /** Current swipe number (1-indexed) */
  current: number;
  
  /** Total number of swipes */
  total: number;
}

/**
 * Progress - Animated progress indicator
 * 
 * Displays progress bar with percentage.
 * Uses smooth easing for value transitions.
 */
export function Progress({
  current,
  total,
}: ProgressProps) {
  const progress = Math.min(100, (current / total) * 100);

  return (
    <div className="px-6 pt-4 pb-6">
      {/* Progress Bar */}
      <div 
        className="relative w-full h-2 rounded-full overflow-hidden"
        style={{
          background: 'rgba(139, 115, 85, 0.2)',
          border: '1px solid rgba(139, 115, 85, 0.3)',
        }}
      >
        <div
          className="absolute top-0 left-0 h-full rounded-full transition-spring shadow-sm"
          style={{
            width: `${progress}%`,
            background: 'linear-gradient(90deg, rgba(107, 142, 107, 0.9) 0%, rgba(90, 107, 90, 0.9) 100%)',
            transform: `scaleY(${progress > 0 ? 1 : 0})`,
            transformOrigin: 'left center',
          }}
        />
        {/* Shimmer effect on progress bar */}
        <div 
          className="absolute top-0 left-0 h-full w-8 shimmer-premium"
          style={{ 
            width: `${Math.min(progress + 20, 100)}%`,
            opacity: progress > 5 ? 0.4 : 0,
            background: 'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.4), transparent)',
          }}
        />
      </div>
    </div>
  );
}

