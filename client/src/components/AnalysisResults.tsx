import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface DetectedSpecies {
  id: string;
  speciesName: string;
  scientificName: string;
  confidence: number;
  readCount: number;
  abundance: string;
  iucnStatus: string;
  isEndangered: boolean;
  isInvasive: boolean;
}

export default function AnalysisResults() {
  const { data: samples = [], isLoading } = useQuery({
    queryKey: ["/api/samples"],
  });

  // Get the most recent completed sample for display
  const recentSample = samples.find((sample: any) => 
    sample.status === 'completed' && sample.detectedSpecies?.length > 0
  );

  const detectedSpecies: DetectedSpecies[] = recentSample?.detectedSpecies || [];

  const getSpeciesIcon = (species: DetectedSpecies) => {
    if (species.speciesName.toLowerCase().includes('kelp') || 
        species.speciesName.toLowerCase().includes('algae')) {
      return 'fas fa-seedling';
    }
    if (species.speciesName.toLowerCase().includes('crab') || 
        species.speciesName.toLowerCase().includes('crustacean')) {
      return 'fas fa-bug';
    }
    return 'fas fa-fish';
  };

  const getSpeciesIconColor = (species: DetectedSpecies) => {
    if (species.isEndangered) return 'text-destructive';
    if (species.isInvasive) return 'text-chart-3';
    return 'text-chart-2';
  };

  const getStatusBadge = (species: DetectedSpecies) => {
    if (species.isEndangered) {
      return (
        <span className="px-2 py-1 bg-destructive/10 text-destructive text-xs rounded">
          {species.iucnStatus === 'CR' ? 'Critically Endangered' :
           species.iucnStatus === 'EN' ? 'Endangered' : 'Vulnerable'}
        </span>
      );
    }
    if (species.isInvasive) {
      return (
        <span className="px-2 py-1 bg-chart-3/10 text-chart-3 text-xs rounded">
          Invasive Species
        </span>
      );
    }
    return (
      <span className="px-2 py-1 bg-chart-2/10 text-chart-2 text-xs rounded">
        Native
      </span>
    );
  };

  const getAbundanceText = (abundance: string) => {
    const abundanceMap: { [key: string]: string } = {
      'low': 'Low',
      'medium': 'Medium',
      'high': 'High',
      'very_high': 'Very High'
    };
    return abundanceMap[abundance] || 'Unknown';
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>AI Analysis Results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!recentSample || detectedSpecies.length === 0) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-xl font-semibold text-card-foreground">
              AI Analysis Results
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-microscope text-muted-foreground text-xl"></i>
            </div>
            <p className="text-card-foreground font-medium">No Analysis Results Yet</p>
            <p className="text-muted-foreground text-sm">
              Upload and process a sample to see AI-powered species identification results
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Calculate overall confidence
  const avgConfidence = detectedSpecies.reduce((sum, species) => sum + species.confidence, 0) / detectedSpecies.length;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-semibold text-card-foreground">
            AI Analysis Results
          </CardTitle>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded">
              ML Confidence: {(avgConfidence * 100).toFixed(1)}%
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Species Detection Results */}
        <div className="space-y-4">
          {detectedSpecies.map((species, index) => (
            <div
              key={species.id || index}
              className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border border-border"
              data-testid={`species-result-${index}`}
            >
              <div className="flex items-center space-x-4">
                <div className={`w-12 h-12 bg-opacity-20 rounded-lg flex items-center justify-center ${
                  species.isEndangered ? 'bg-destructive/20' : 
                  species.isInvasive ? 'bg-chart-3/20' : 'bg-chart-2/20'
                }`}>
                  <i className={`${getSpeciesIcon(species)} ${getSpeciesIconColor(species)}`}></i>
                </div>
                <div>
                  <h4 className="font-medium text-card-foreground" data-testid={`text-species-name-${index}`}>
                    {species.speciesName}
                  </h4>
                  <p className="text-sm text-muted-foreground italic" data-testid={`text-scientific-name-${index}`}>
                    {species.scientificName}
                  </p>
                  <div className="flex items-center space-x-2 mt-1">
                    {getStatusBadge(species)}
                    <span className="text-xs text-muted-foreground" data-testid={`text-confidence-${index}`}>
                      {(species.confidence * 100).toFixed(1)}% match
                    </span>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-semibold text-card-foreground" data-testid={`text-read-count-${index}`}>
                  {species.readCount.toLocaleString()} reads
                </p>
                <p className="text-sm text-muted-foreground" data-testid={`text-abundance-${index}`}>
                  Abundance: {getAbundanceText(species.abundance)}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t border-border">
          <Button 
            variant="ghost" 
            className="text-primary hover:text-primary/80"
            data-testid="button-detailed-results"
          >
            View Detailed Analysis Report <i className="fas fa-arrow-right ml-1"></i>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
