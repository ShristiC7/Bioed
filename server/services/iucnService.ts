interface IUCNResponse {
  category: string;
  isEndangered: boolean;
  description?: string;
}

// IUCN Red List categories
const endangeredCategories = ['CR', 'EN', 'VU']; // Critically Endangered, Endangered, Vulnerable

export async function checkIUCNStatus(scientificName: string): Promise<IUCNResponse> {
  try {
    // IUCN API endpoint - using version 3
    const apiUrl = `https://apiv3.iucnredlist.org/api/v3/species/${encodeURIComponent(scientificName)}`;
    const apiKey = process.env.IUCN_API_KEY || process.env.IUCN_KEY;
    
    if (!apiKey) {
      console.warn("IUCN API key not provided, using mock data");
      return getMockIUCNStatus(scientificName);
    }
    
    const response = await fetch(`${apiUrl}?token=${apiKey}`);
    
    if (!response.ok) {
      console.warn(`IUCN API request failed: ${response.status}`);
      return getMockIUCNStatus(scientificName);
    }
    
    const data = await response.json();
    const result = data.result?.[0];
    
    if (!result) {
      return {
        category: 'NE', // Not Evaluated
        isEndangered: false,
        description: 'Species not found in IUCN database'
      };
    }
    
    const category = result.category;
    const isEndangered = endangeredCategories.includes(category);
    
    return {
      category,
      isEndangered,
      description: result.category_description || getCategoryDescription(category)
    };
    
  } catch (error) {
    console.error("Error checking IUCN status:", error);
    return getMockIUCNStatus(scientificName);
  }
}

function getMockIUCNStatus(scientificName: string): IUCNResponse {
  // Mock data for known species when API is unavailable
  const knownEndangeredSpecies: { [key: string]: string } = {
    'Thunnus orientalis': 'CR', // Pacific Bluefin Tuna
    'Chelonia mydas': 'EN', // Green Sea Turtle
    'Physeter macrocephalus': 'VU', // Sperm Whale
    'Hippocampus reidi': 'VU', // Longsnout Seahorse
  };
  
  const knownInvasiveSpecies = [
    'Carcinus maenas', // European Green Crab
    'Mnemiopsis leidyi', // Comb Jelly
    'Caulerpa taxifolia', // Killer Algae
  ];
  
  const category = knownEndangeredSpecies[scientificName] || 'LC';
  const isEndangered = endangeredCategories.includes(category);
  
  return {
    category,
    isEndangered,
    description: getCategoryDescription(category)
  };
}

function getCategoryDescription(category: string): string {
  const descriptions: { [key: string]: string } = {
    'CR': 'Critically Endangered - extremely high risk of extinction',
    'EN': 'Endangered - very high risk of extinction',
    'VU': 'Vulnerable - high risk of extinction',
    'NT': 'Near Threatened - likely to become endangered in the near future',
    'LC': 'Least Concern - relatively stable population',
    'DD': 'Data Deficient - inadequate information to make assessment',
    'NE': 'Not Evaluated - has not yet been evaluated'
  };
  
  return descriptions[category] || 'Unknown conservation status';
}

export async function getSpeciesInformation(scientificName: string): Promise<any> {
  try {
    // Additional species information from IUCN
    const apiKey = process.env.IUCN_API_KEY || process.env.IUCN_KEY;
    
    if (!apiKey) {
      return null;
    }
    
    const response = await fetch(
      `https://apiv3.iucnredlist.org/api/v3/species/narrative/${encodeURIComponent(scientificName)}?token=${apiKey}`
    );
    
    if (response.ok) {
      const data = await response.json();
      return data.result?.[0];
    }
    
    return null;
  } catch (error) {
    console.error("Error fetching species information:", error);
    return null;
  }
}
