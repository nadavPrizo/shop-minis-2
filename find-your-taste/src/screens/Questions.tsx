/**
 * Questions Screen
 * 
 * Handles all 4 question steps
 */

import { QuestionStep } from '../components/QuestionStep';
import type { Answers } from '../lib/types';

interface QuestionsProps {
  answers: Answers;
  currentStep: number;
  onAnswer: (key: keyof Answers, value: any) => void;
  onBack: () => void;
}

const QUESTIONS = [
  {
    stepNumber: 1,
    question: 'Who is this trip kit for?',
    options: ['Male', 'Female'],
    answerKey: 'gender' as const,
    mapValue: (option: string): Answers['gender'] => {
      const map: Record<string, Answers['gender']> = {
        'Male': 'male',
        'Female': 'female',
      };
      return map[option] || null;
    },
  },
  {
    stepNumber: 2,
    question: 'Where are you going?',
    options: ['City', 'Nature', 'Beach', 'Cold destination'],
    answerKey: 'destinationType' as const,
    mapValue: (option: string): Answers['destinationType'] => {
      const map: Record<string, Answers['destinationType']> = {
        'City': 'city',
        'Nature': 'nature',
        'Beach': 'beach',
        'Cold destination': 'cold',
      };
      return map[option] || null;
    },
  },
  {
    stepNumber: 3,
    question: 'How long is your trip?',
    options: ['1–2 days', '3–5 days', '6+ days'],
    answerKey: 'tripLength' as const,
    mapValue: (option: string): Answers['tripLength'] => {
      return option as Answers['tripLength'];
    },
  },
  {
    stepNumber: 4,
    question: "What's the weather like?",
    options: ['Hot', 'Mild', 'Cold', 'Rainy'],
    answerKey: 'climate' as const,
    mapValue: (option: string): Answers['climate'] => {
      const map: Record<string, Answers['climate']> = {
        'Hot': 'hot',
        'Mild': 'mild',
        'Cold': 'cold',
        'Rainy': 'rainy',
      };
      return map[option] || null;
    },
  },
  {
    stepNumber: 5,
    question: 'Packing style',
    options: ['Travel light', 'Balanced', 'Bring everything'],
    answerKey: 'travelStyle' as const,
    mapValue: (option: string): Answers['travelStyle'] => {
      const map: Record<string, Answers['travelStyle']> = {
        'Travel light': 'light',
        'Balanced': 'balanced',
        'Bring everything': 'fully-prepared',
      };
      return map[option] || null;
    },
  },
];

export function Questions({ answers, currentStep, onAnswer, onBack }: QuestionsProps) {
  const currentQuestion = QUESTIONS[currentStep - 1];
  
  if (!currentQuestion) {
    return null;
  }

  const selectedOption = currentQuestion.options.find(
    (opt) => currentQuestion.mapValue(opt) === answers[currentQuestion.answerKey]
  ) || null;

  const handleSelect = (option: string) => {
    const mappedValue = currentQuestion.mapValue(option);
    onAnswer(currentQuestion.answerKey, mappedValue);
  };

  return (
    <QuestionStep
      stepNumber={currentQuestion.stepNumber}
      totalSteps={QUESTIONS.length}
      question={currentQuestion.question}
      options={currentQuestion.options}
      selectedOption={selectedOption}
      onSelect={handleSelect}
      onBack={onBack}
    />
  );
}

