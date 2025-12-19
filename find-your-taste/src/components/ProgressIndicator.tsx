/**
 * ProgressIndicator component
 * 
 * Shows step progress during questionnaire (e.g., "Step 1 of 4")
 */

interface ProgressIndicatorProps {
  /** Current step number (1-4) */
  currentStep: number;
  /** Total number of steps */
  totalSteps: number;
}

export function ProgressIndicator({ currentStep, totalSteps }: ProgressIndicatorProps) {
  return (
    <div className="flex items-center justify-center gap-2 mb-6">
      <span className="text-sm font-medium text-gray-600">
        Step {currentStep} of {totalSteps}
      </span>
      {/* Simple progress bar */}
      <div className="flex-1 max-w-xs h-1 bg-gray-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-500 transition-all duration-300"
          style={{
            width: `${(currentStep / totalSteps) * 100}%`,
          }}
        />
      </div>
    </div>
  );
}

