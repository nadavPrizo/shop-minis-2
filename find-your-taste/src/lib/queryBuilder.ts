/**
 * Query Builder
 * 
 * Builds search queries for each category based on user answers
 */

import type { Answers, CategoryQueries } from './types';

/**
 * Build search queries for each category based on answers
 */
export function buildQueries(answers: Answers): CategoryQueries {
  // Base keywords per category
  const baseKeywords = {
    clothing: ['travel apparel', 'clothing', 'garment'],
    essentials: ['passport holder', 'travel organizer', 'travel wallet'],
    toiletries: ['toiletry kit', 'travel size'],
    tech: ['power bank', 'universal travel adapter'],
  };

  // Build queries by combining base + context keywords
  // Apply context keywords to relevant categories based on answers

  // Clothing context: gender, destination and climate affect clothing choices
  const clothingContext: string[] = [];
  // Gender-specific clothing
  if (answers.gender === 'male') {
    clothingContext.push('men', "men's", 'male');
  } else if (answers.gender === 'female') {
    clothingContext.push('women', "women's", 'female');
  }
  if (answers.destinationType === 'beach') {
    if (answers.gender === 'male') {
      clothingContext.push('swimwear', 'swim trunks', 'board shorts', 'beachwear', 'quick dry');
    } else if (answers.gender === 'female') {
      clothingContext.push('swimwear', 'bikini', 'swimsuit', 'beachwear', 'cover-up', 'quick dry');
    } else {
      clothingContext.push('swimwear', 'swimsuit', 'beachwear', 'cover-up', 'quick dry');
    }
  } else if (answers.destinationType === 'nature') {
    clothingContext.push('hiking', 'outdoor', 'hiking pants', 'hiking shirt', 'trail running');
  } else if (answers.destinationType === 'city') {
    clothingContext.push('comfortable', 'casual wear', 'city style', 'urban clothing');
  }
  if (answers.destinationType === 'cold' || answers.climate === 'cold') {
    clothingContext.push('thermal', 'warm', 'winter jacket', 'warm coat', 'fleece', 'thermal underwear');
  }
  if (answers.climate === 'rainy') {
    clothingContext.push('rain', 'waterproof', 'rain jacket', 'raincoat', 'waterproof pants');
  }
  // Hot climate: add specific clothing items
  if (answers.climate === 'hot') {
    if (answers.gender === 'male') {
      clothingContext.push('t-shirt', 'shorts', 'lightweight shirt', 'breathable', 'tank top', 'linen shirt');
    } else if (answers.gender === 'female') {
      clothingContext.push('t-shirt', 'shorts', 'lightweight shirt', 'breathable', 'tank top', 'sundress', 'linen dress');
    } else {
      clothingContext.push('t-shirt', 'shorts', 'lightweight shirt', 'breathable', 'tank top', 'sundress', 'linen');
    }
  }
  // Travel style affects clothing choices
  if (answers.travelStyle === 'light') {
    clothingContext.push('packable clothing', 'wrinkle-free', 'minimalist', 'compact');
  } else if (answers.travelStyle === 'balanced') {
    clothingContext.push('versatile', 'mix and match', 'multi-purpose');
  } else if (answers.travelStyle === 'fully-prepared') {
    clothingContext.push('complete kit', 'full set');
  }

  // Essentials context: destination, climate, tripLength, and travel style affect essentials
  const essentialsContext: string[] = [];
  // Destination-based essentials
  if (answers.destinationType === 'beach') {
    essentialsContext.push('beach towel', 'beach bag');
  } else if (answers.destinationType === 'nature') {
    essentialsContext.push('backpack', 'hiking gear');
  } else if (answers.destinationType === 'city') {
    essentialsContext.push('daypack', 'crossbody bag', 'city bag', 'wallet');
  }
  if (answers.destinationType === 'cold' || answers.climate === 'cold') {
    essentialsContext.push('gloves', 'warm hat', 'scarf');
  }
  if (answers.climate === 'hot') {
    essentialsContext.push('sun hat', 'sunglasses');
  }
  if (answers.climate === 'rainy') {
    essentialsContext.push('umbrella', 'rain cover');
  }
  // TripLength-based essentials (organizer size)
  if (answers.tripLength === '1-2 days') {
    essentialsContext.push('minimal essentials', 'weekend bag', 'small organizer');
  } else if (answers.tripLength === '3-5 days') {
    essentialsContext.push('medium organizer', 'travel packing');
  } else if (answers.tripLength === '6+ days') {
    essentialsContext.push('large organizer', 'packing cubes', 'travel storage', 'extended travel');
  }
  // Travel style affects essentials
  if (answers.travelStyle === 'light') {
    essentialsContext.push('minimalist organizer', 'compact wallet');
  } else if (answers.travelStyle === 'balanced') {
    essentialsContext.push('versatile organizer');
  } else if (answers.travelStyle === 'fully-prepared') {
    essentialsContext.push('complete organizer', 'full travel kit');
  }

  // Toiletries context: destination, climate, and travel style affect toiletries
  const toiletriesContext: string[] = [];
  if (answers.destinationType === 'beach' || answers.climate === 'hot') {
    toiletriesContext.push('sunscreen', 'sun protection', 'SPF');
  }
  if (answers.destinationType === 'beach') {
    toiletriesContext.push('after sun');
  }
  if (answers.destinationType === 'nature') {
    toiletriesContext.push('insect repellent', 'bug spray');
  }
  if (answers.travelStyle === 'light') {
    toiletriesContext.push('compact', 'mini', 'minimalist');
  } else if (answers.travelStyle === 'balanced') {
    toiletriesContext.push('versatile', 'multi-purpose');
  } else if (answers.travelStyle === 'fully-prepared') {
    toiletriesContext.push('kit', 'set', 'complete kit', 'full set');
  }

  // Tech context: destination, climate, tripLength, and travel style affect tech choices
  const techContext: string[] = [];
  // Destination-based tech
  if (answers.destinationType === 'beach') {
    techContext.push('waterproof case', 'waterproof phone case', 'sand-proof', 'beach tech');
  } else if (answers.destinationType === 'nature') {
    techContext.push('rugged', 'durable', 'outdoor tech', 'GPS', 'outdoor charger');
  } else if (answers.destinationType === 'city') {
    techContext.push('portable charger', 'wireless charger', 'city tech');
  }
  if (answers.destinationType === 'cold' || answers.climate === 'cold') {
    techContext.push('cold-resistant', 'battery warmer', 'winter tech');
  }
  // Climate-based tech
  if (answers.climate === 'hot') {
    techContext.push('heat-resistant', 'cooling', 'overheating protection');
  }
  if (answers.climate === 'rainy') {
    techContext.push('waterproof', 'water-resistant', 'IPX rated');
  }
  if (answers.climate === 'cold') {
    techContext.push('cold-resistant', 'low temperature');
  }
  // TripLength-based tech (power bank size)
  if (answers.tripLength === '1-2 days') {
    techContext.push('small power bank', 'portable', 'lightweight charger');
  } else if (answers.tripLength === '3-5 days') {
    techContext.push('medium power bank', 'mid capacity');
  } else if (answers.tripLength === '6+ days') {
    techContext.push('large power bank', 'high capacity', 'extended battery');
  }
  // Travel style affects tech choices
  if (answers.travelStyle === 'light') {
    techContext.push('compact', 'mini', 'minimalist');
  } else if (answers.travelStyle === 'balanced') {
    techContext.push('versatile', 'multi-purpose');
  } else if (answers.travelStyle === 'fully-prepared') {
    techContext.push('complete kit', 'full set');
  }

  // TripLength context: affects all categories
  const tripLengthContext: string[] = [];
  if (answers.tripLength === '1-2 days') {
    tripLengthContext.push('weekend', 'short trip');
  } else if (answers.tripLength === '3-5 days') {
    tripLengthContext.push('mid trip');
  } else if (answers.tripLength === '6+ days') {
    tripLengthContext.push('long trip', 'extended');
  }

  return {
    clothing: [...baseKeywords.clothing, ...clothingContext, ...tripLengthContext].join(' '),
    essentials: [...baseKeywords.essentials, ...essentialsContext, ...tripLengthContext].join(' '),
    toiletries: [...baseKeywords.toiletries, ...toiletriesContext, ...tripLengthContext].join(' '),
    tech: [...baseKeywords.tech, ...techContext, ...tripLengthContext].join(' '),
  };
}

/**
 * Get fallback queries (simpler terms)
 */
export function getFallbackQueries(): CategoryQueries {
  return {
    clothing: 'clothing apparel garment',
    essentials: 'passport holder travel organizer',
    toiletries: 'toiletry kit travel size',
    tech: 'power bank travel adapter',
  };
}

