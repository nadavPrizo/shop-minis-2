/**
 * Intro Screen
 * 
 * Welcome screen with "Build my kit" button
 */

import { Button, Image } from '@shopify/shop-minis-react';
import iconImage from '../icon-no-bg.svg';

interface IntroProps {
  onStart: () => void;
}

export function Intro({ onStart }: IntroProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full p-6 bg-white">
      {/* Logo/Illustration */}
      <div className="mb-4 flex justify-center">
        <Image 
          src={iconImage} 
          alt="Trip Kit Builder Logo" 
          className="w-68 h-68"
          objectFit="contain"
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
      <Button
        onClick={onStart}
        variant="default"
        size="lg"
        className="w-full max-w-xs"
      >
        Build my kit
      </Button>
    </div>
  );
}

