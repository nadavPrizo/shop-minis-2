/**
 * Type definitions for Trip Kit Builder Shop Mini
 */

export type DestinationType = 'city' | 'nature' | 'beach' | 'cold';
export type TripLength = '1-2 days' | '3-5 days' | '6+ days';
export type Climate = 'hot' | 'mild' | 'cold' | 'rainy';
export type TravelStyle = 'light' | 'balanced' | 'fully-prepared';
export type Gender = 'male' | 'female';

export type Category = 'Clothing' | 'Essentials' | 'Toiletries' | 'Tech';

export interface Answers {
  gender: Gender | null;
  destinationType: DestinationType | null;
  tripLength: TripLength | null;
  climate: Climate | null;
  travelStyle: TravelStyle | null;
}

export interface CategoryQueries {
  clothing: string;
  essentials: string;
  toiletries: string;
  tech: string;
}
