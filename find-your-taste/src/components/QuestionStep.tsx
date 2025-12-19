/**
 * QuestionStep component
 * 
 * Reusable component for questionnaire steps with single-choice selection
 * Uses SDK Button components for mobile-first design
 */

import { Button, Image, Touchable } from '@shopify/shop-minis-react';
import { ProgressIndicator } from './ProgressIndicator';
import cityCard from '../cards/City.png';
import natureCard from '../cards/Nature.png';
import beachCard from '../cards/Beach.png';
import snowCard from '../cards/Snow.png';
import trip12Card from '../cards/1-2.png';
import trip35Card from '../cards/3-5.png';
import trip6PlusCard from '../cards/6+.png';
import hotCard from '../cards/Hot.png';
import pleasantCard from '../cards/Pleasant.png';
import coldCard from '../cards/Cold.png';
import rainyCard from '../cards/Rainy.png';
import maleCard from '../cards/male.png';
import femaleCard from '../cards/female.png';
import lightCard from '../cards/Light.png';
import balancedCard from '../cards/Balanced.png';
import equippedCard from '../cards/Equipped.png';

interface QuestionStepProps {
  /** Step number (1-4) */
  stepNumber: number;
  /** Total number of steps */
  totalSteps: number;
  /** Question text */
  question: string;
  /** Available options */
  options: string[];
  /** Currently selected option (if any) */
  selectedOption: string | null;
  /** Callback when option is selected */
  onSelect: (option: string) => void;
  /** Callback when back button is clicked */
  onBack: () => void;
}

// Map option names to card PNGs
const cardMap: Record<string, string> = {
  'Male': maleCard,
  'Female': femaleCard,
  'City': cityCard,
  'Nature': natureCard,
  'Beach': beachCard,
  'Cold destination': snowCard,
  '1–2 days': trip12Card,
  '3–5 days': trip35Card,
  '6+ days': trip6PlusCard,
  'Hot': hotCard,
  'Mild': pleasantCard,
  'Cold': coldCard,
  'Rainy': rainyCard,
  'Travel light': lightCard,
  'Balanced': balancedCard,
  'Bring everything': equippedCard,
};

export function QuestionStep({
  stepNumber,
  totalSteps,
  question,
  options,
  selectedOption,
  onSelect,
  onBack,
}: QuestionStepProps) {
  // Check if this is a question that should show cards (all questions now use cards)
  const isGenderQuestion = stepNumber === 1;
  const isDestinationQuestion = stepNumber === 2;
  const isTripLengthQuestion = stepNumber === 3;
  const isWeatherQuestion = stepNumber === 4;
  const isPackingStyleQuestion = stepNumber === 5;
  const shouldShowCards = isGenderQuestion || isDestinationQuestion || isTripLengthQuestion || isWeatherQuestion || isPackingStyleQuestion;
  
  return (
    <div className={`flex flex-col h-full ${shouldShowCards ? 'p-4' : 'p-4'}`}>
      {/* Back button */}
      {stepNumber > 1 && (
        <Touchable
          onClick={onBack}
        >
          <div className="self-start mb-2 flex items-center gap-2 text-gray-600 active:text-gray-900 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span className="text-base font-medium">Back</span>
          </div>
        </Touchable>
      )}
      
      {/* Progress indicator */}
      <ProgressIndicator currentStep={stepNumber} totalSteps={totalSteps} />

      {/* Question */}
      <h2 className={`text-2xl font-bold text-center text-gray-900 ${shouldShowCards ? 'mb-3' : 'mb-8'}`}>
        {question}
      </h2>

      {/* Options */}
      <div className={`flex-1 flex flex-col ${shouldShowCards ? 'gap-3 justify-start' : 'gap-4'}`}>
        {options.map((option) => {
          const cardImage = cardMap[option];
          
          if (shouldShowCards && cardImage) {
            // Show card for destination, trip length, or weather question
            const cardHeight = isTripLengthQuestion ? 'h-[160px]' : 'h-[120px]';
            return (
              <Touchable
                key={option}
                onClick={() => onSelect(option)}
              >
                <div className={`relative w-full transition-all duration-200 ${
                  selectedOption === option 
                    ? 'ring-3 ring-blue-500 ring-offset-1 scale-[1.01] z-10' 
                    : 'opacity-85'
                }`}>
                  <div className={`w-full ${cardHeight} overflow-hidden rounded-xl shadow-sm`}>
                    <Image 
                      src={cardImage} 
                      alt={option}
                      className="w-full h-full"
                      aspectRatio={16/9}
                      objectFit="cover"
                    />
                  </div>
                  {selectedOption === option && (
                    <div className="absolute -top-1 -right-1 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center shadow-md z-20">
                      <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  )}
                </div>
              </Touchable>
            );
          }
          
          // Show regular button for other questions
          return (
            <Button
              key={option}
              variant={selectedOption === option ? 'default' : 'secondary'}
              size="lg"
              className="w-full min-h-[48px]"
              onClick={() => onSelect(option)}
            >
              {option}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

