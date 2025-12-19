/**
 * Trip Kit Builder - Main App Component
 * 
 * State-based flow:
 * - Intro screen
 * - 4 question screens
 * - Results screen
 */

import { useState } from 'react';
import type { Answers } from './lib/types';
import { Intro } from './screens/Intro';
import { Questions } from './screens/Questions';
import { Results } from './screens/Results';

type Screen = 'intro' | 'question' | 'results';

const TOTAL_QUESTIONS = 5;

export function App() {
  const [screen, setScreen] = useState<Screen>('intro');
  const [currentQuestion, setCurrentQuestion] = useState(1);
  const [answers, setAnswers] = useState<Answers>({
    gender: null,
    destinationType: null,
    tripLength: null,
    climate: null,
    travelStyle: null,
  });

  const handleStart = () => {
    setScreen('question');
    setCurrentQuestion(1);
  };

  const handleAnswer = (key: keyof Answers, value: any) => {
    const newAnswers = {
      ...answers,
      [key]: value,
    };
    setAnswers(newAnswers);

    // Move to next question or results
    if (currentQuestion < TOTAL_QUESTIONS) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      // All questions answered - show results
      setScreen('results');
    }
  };

  const handleBack = () => {
    if (currentQuestion > 1) {
      setCurrentQuestion(currentQuestion - 1);
    } else {
      // Go back to intro screen
      setScreen('intro');
    }
  };

  const handleStartOver = () => {
    // Reset all state to start fresh
    setScreen('intro');
    setCurrentQuestion(1);
    setAnswers({
      gender: null,
      destinationType: null,
      tripLength: null,
      climate: null,
      travelStyle: null,
    });
  };

  // Check if all answers are complete
  const allAnswersComplete =
    answers.gender &&
    answers.destinationType &&
    answers.tripLength &&
    answers.climate &&
    answers.travelStyle;

  // Render current screen with animations
  if (screen === 'intro') {
    return (
      <div key="intro" className="h-full w-full screen-enter">
        <Intro onStart={handleStart} />
      </div>
    );
  }

  if (screen === 'question') {
    return (
      <div key={`question-${currentQuestion}`} className="h-full w-full screen-slide-enter-right">
        <Questions
          answers={answers}
          currentStep={currentQuestion}
          onAnswer={handleAnswer}
          onBack={handleBack}
        />
      </div>
    );
  }

  if (screen === 'results' && allAnswersComplete) {
    return (
      <div key="results" className="h-full w-full overflow-hidden screen-enter">
        <Results answers={answers} onStartOver={handleStartOver} />
      </div>
    );
  }

  // Fallback
  return (
    <div className="flex flex-col items-center justify-center h-full p-4">
      <p className="text-gray-600">Please complete all questions</p>
    </div>
  );
}
