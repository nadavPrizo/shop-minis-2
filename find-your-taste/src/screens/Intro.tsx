/**
 * Intro Screen
 * 
 * Welcome screen with "Build my kit" button
 */

import iconImage from '../icon-no-bg.svg';

interface IntroProps {
  onStart: () => void;
}

export function Intro({ onStart }: IntroProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full p-6 bg-white">
      {/* Logo/Illustration */}
      <div className="mb-4 flex justify-center">
        <img 
          src={iconImage} 
          alt="Trip Kit Builder Logo" 
          className="w-68 h-68 object-contain"
        />
      </div>

      {/* Welcome Text */}
      <div className="text-center mb-4">
        <p className="text-2xl text-gray-900 mb-2">
          Welcome to your
        </p>
        <h1 className="text-2xl text-gray-900">
          Trip Kit Builder
        </h1>
      </div>

      {/* Description */}
      <p className="text-base text-gray-500 mb-8 text-center max-w-md">
        Answer a few questions and get<br />
        a personalized packing checklist
      </p>

      {/* CTA Button */}
      <button
        onClick={onStart}
        className="w-full max-w-xs bg-blue-600 text-white font-semibold py-4 px-6 rounded-lg hover:bg-blue-700 active:bg-blue-800 transition-colors text-lg"
      >
        Build my kit
      </button>
    </div>
  );
}

