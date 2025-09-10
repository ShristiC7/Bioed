import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function BiodiversityMap() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const [filterType, setFilterType] = useState("all");
  const [markers, setMarkers] = useState<any[]>([]);

  // Fetch real sample data
  const { data: samples = [], isLoading, error, refetch } = useQuery<any[]>({
    queryKey: ["/api/samples"],
  });

  // Debug logging
  useEffect(() => {
    console.log("BiodiversityMap - Samples data:", samples);
    console.log("BiodiversityMap - Loading:", isLoading);
    console.log("BiodiversityMap - Error:", error);
  }, [samples, isLoading, error]);

  // Fetch citizen science data for additional map points
  const { data: citizenData = [] } = useQuery<any[]>({
    queryKey: ["/api/citizen/contributions"],
  });

  useEffect(() => {
    if (map.current || !mapContainer.current) return;

    // Initialize Mapbox map
    try {
      // @ts-ignore - Mapbox GL is loaded via CDN
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/satellite-v9',
        center: [-122.4194, 37.7749], // San Francisco Bay Area
        zoom: 8,
        accessToken: import.meta.env.VITE_MAPBOX_TOKEN || 'pk.your_token_here'
      });

      // Add layers when map loads
      map.current.on('load', () => {
        updateMapData();
      });

    } catch (error) {
      console.warn("Mapbox GL not loaded, showing placeholder");
    }

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, []);

  // Update markers when data or filter changes
  useEffect(() => {
    updateMapData();
  }, [samples, citizenData, filterType]);

  const updateMapData = () => {
    if (!map.current) return;
    
    // Always add markers (they don't need style to be loaded)
    clearMarkers();
    addSampleMarkers();
    
    // Only add biodiversity layer if style is fully loaded
    if (map.current.isStyleLoaded()) {
      addBiodiversityLayer();
    } else {
      // Retry when style loads
      map.current.once('styledata', () => {
        if (map.current && map.current.isStyleLoaded()) {
          addBiodiversityLayer();
        }
      });
    }
  };

  const clearMarkers = () => {
    markers.forEach(marker => marker.remove());
    setMarkers([]);
  };

  const addSampleMarkers = () => {
    if (!map.current) return;

    const newMarkers: any[] = [];

    // Add eDNA sample markers
    const filteredSamples = samples.filter((sample: any) => {
      if (!sample.latitude || !sample.longitude) return false;
      
      // Apply filter logic
      if (filterType === "all") return true;
      if (filterType === "endangered") {
        return sample.detectedSpecies?.some((species: any) => 
          species.conservationStatus === "Endangered" || 
          species.conservationStatus === "Critically Endangered"
        );
      }
      if (filterType === "invasive") {
        return sample.detectedSpecies?.some((species: any) => 
          species.species?.toLowerCase().includes("invasive")
        );
      }
      if (filterType === "native") {
        return sample.detectedSpecies?.some((species: any) => 
          !species.species?.toLowerCase().includes("invasive")
        );
      }
      return true;
    });

    filteredSamples.forEach((sample: any, index: number) => {
      const hasEndangered = sample.detectedSpecies?.some((species: any) => 
        species.conservationStatus === "Endangered" || 
        species.conservationStatus === "Critically Endangered"
      );
      const speciesCount = sample.detectedSpecies?.length || 0;
      
      // @ts-ignore
      const marker = new mapboxgl.Marker({
        color: hasEndangered ? '#ef4444' : speciesCount > 10 ? '#f59e0b' : '#22c55e'
      })
        .setLngLat([parseFloat(sample.longitude), parseFloat(sample.latitude)])
        .setPopup(
          // @ts-ignore
          new mapboxgl.Popup({ offset: 25 })
            .setHTML(`
              <div class="p-3 max-w-xs">
                <h4 class="font-semibold text-gray-900">${sample.sampleId}</h4>
                <p class="text-sm text-gray-600 mb-2">${speciesCount} species detected</p>
                ${sample.detectedSpecies?.slice(0, 3).map((species: any) => `
                  <div class="text-xs mb-1">
                    <span class="font-medium">${species.species}</span>
                    <span class="text-gray-500">(${species.confidence}% confidence)</span>
                    ${species.conservationStatus ? `<br><span class="text-red-600 text-xs">${species.conservationStatus}</span>` : ''}
                  </div>
                `).join('') || '<p class="text-xs text-gray-500">Processing...</p>'}
                ${sample.detectedSpecies?.length > 3 ? `<p class="text-xs text-gray-500 mt-1">+${sample.detectedSpecies.length - 3} more species</p>` : ''}
                <p class="text-xs text-gray-400 mt-2">Collected: ${new Date(sample.collectionDate).toLocaleDateString()}</p>
              </div>
            `)
        )
        .addTo(map.current);
      
      newMarkers.push(marker);
    });

    // Add citizen science markers
    citizenData.forEach((contribution: any) => {
      if (!contribution.latitude || !contribution.longitude) return;
      
      // @ts-ignore
      const marker = new mapboxgl.Marker({
        color: '#8b5cf6' // Purple for citizen science
      })
        .setLngLat([parseFloat(contribution.longitude), parseFloat(contribution.latitude)])
        .setPopup(
          // @ts-ignore
          new mapboxgl.Popup({ offset: 25 })
            .setHTML(`
              <div class="p-2">
                <h4 class="font-semibold text-purple-900">Citizen Science</h4>
                <p class="text-sm text-gray-600">${contribution.location || 'Field Observation'}</p>
                ${contribution.notes ? `<p class="text-xs text-gray-500 mt-1">${contribution.notes}</p>` : ''}
                <p class="text-xs text-gray-400 mt-2">${new Date(contribution.createdAt).toLocaleDateString()}</p>
              </div>
            `)
        )
        .addTo(map.current);
      
      newMarkers.push(marker);
    });

    setMarkers(newMarkers);
  };

  const addBiodiversityLayer = () => {
    if (!map.current) return;

    // Remove existing biodiversity layer if it exists
    if (map.current.getSource('biodiversity')) {
      map.current.removeLayer('biodiversity-heat');
      map.current.removeSource('biodiversity');
    }

    // Create GeoJSON features from real sample data
    const features: any[] = [];
    
    // Add eDNA sample points
    samples.forEach((sample: any) => {
      if (sample.latitude && sample.longitude) {
        const speciesCount = sample.detectedSpecies?.length || 0;
        features.push({
          type: 'Feature',
          properties: { 
            density: speciesCount > 20 ? 'high' : speciesCount > 10 ? 'medium' : 'low',
            weight: Math.min(speciesCount / 10, 3) // Normalize for heatmap
          },
          geometry: {
            type: 'Point',
            coordinates: [parseFloat(sample.longitude), parseFloat(sample.latitude)]
          }
        });
      }
    });

    // Add citizen science points with lower weight
    citizenData.forEach((contribution: any) => {
      if (contribution.latitude && contribution.longitude) {
        features.push({
          type: 'Feature',
          properties: { 
            density: 'low',
            weight: 0.5 // Lower weight for citizen science
          },
          geometry: {
            type: 'Point',
            coordinates: [parseFloat(contribution.longitude), parseFloat(contribution.latitude)]
          }
        });
      }
    });

    if (features.length === 0) return;

    // Double-check map style is loaded before adding sources
    if (!map.current.isStyleLoaded()) {
      console.warn('Map style not ready for biodiversity layer');
      return;
    }

    // Add biodiversity heatmap layer with real data
    map.current.addSource('biodiversity', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features
      }
    });

    map.current.addLayer({
      id: 'biodiversity-heat',
      type: 'heatmap',
      source: 'biodiversity',
      maxzoom: 12,
      paint: {
        'heatmap-weight': [
          'interpolate',
          ['linear'],
          ['get', 'weight'],
          0, 0,
          3, 1
        ],
        'heatmap-intensity': 1,
        'heatmap-color': [
          'interpolate',
          ['linear'],
          ['heatmap-density'],
          0, 'rgba(33,102,172,0)',
          0.2, 'rgb(103,169,207)',
          0.4, 'rgb(209,229,240)',
          0.6, 'rgb(253,219,199)',
          0.8, 'rgb(239,138,98)',
          1, 'rgb(178,24,43)'
        ],
        'heatmap-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          0, 20,
          12, 40
        ]
      }
    });
  };

  const handleRefresh = () => {
    refetch();
    if (map.current) {
      // Auto-center map based on available data
      if (samples.length > 0 || citizenData.length > 0) {
        const allPoints = [
          ...samples.filter((s: any) => s.latitude && s.longitude).map((s: any) => [parseFloat(s.longitude), parseFloat(s.latitude)]),
          ...citizenData.filter((c: any) => c.latitude && c.longitude).map((c: any) => [parseFloat(c.longitude), parseFloat(c.latitude)])
        ];
        
        if (allPoints.length > 0) {
          // Calculate bounds
          const lngs = allPoints.map(p => p[0]);
          const lats = allPoints.map(p => p[1]);
          const bounds = [
            [Math.min(...lngs), Math.min(...lats)],
            [Math.max(...lngs), Math.max(...lats)]
          ];
          // @ts-ignore
          map.current.fitBounds(bounds, { padding: 50 });
        }
      } else {
        map.current.flyTo({
          center: [-122.4194, 37.7749],
          zoom: 8,
          essential: true
        });
      }
    }
  };

  const handleExport = () => {
    const exportData = {
      samples: samples.map((sample: any) => ({
        id: sample.sampleId,
        latitude: sample.latitude,
        longitude: sample.longitude,
        speciesCount: sample.detectedSpecies?.length || 0,
        collectionDate: sample.collectionDate,
        status: sample.status
      })),
      citizenScience: citizenData.map((contribution: any) => ({
        latitude: contribution.latitude,
        longitude: contribution.longitude,
        location: contribution.location,
        date: contribution.createdAt
      })),
      exportDate: new Date().toISOString(),
      totalPoints: samples.length + citizenData.length
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `biodiversity-map-data-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-semibold text-card-foreground">
            Biodiversity Hotspot Mapping
          </CardTitle>
          <div className="flex items-center space-x-2">
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-40" data-testid="select-map-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Species</SelectItem>
                <SelectItem value="endangered">Endangered Only</SelectItem>
                <SelectItem value="invasive">Invasive Species</SelectItem>
                <SelectItem value="native">Native Species</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="ghost" size="sm" data-testid="button-expand-map">
              <i className="fas fa-expand text-primary"></i>
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Map Container */}
        <div className="map-container rounded-lg h-96 relative overflow-hidden" data-testid="map-container">
          {isLoading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/80 backdrop-blur-sm">
              <div className="text-center">
                <Skeleton className="h-12 w-12 rounded-full mx-auto mb-4" />
                <p className="text-sm text-muted-foreground">Loading biodiversity data...</p>
              </div>
            </div>
          )}
          <div ref={mapContainer} className="w-full h-full" />
          
          {/* Fallback content when Mapbox is not available */}
          {!map.current && (
            <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-green-50 dark:from-blue-900/20 dark:to-green-900/20">
              {/* List of sample locations when map fails */}
              <div className="h-full overflow-y-auto p-4">
                <div className="text-center mb-6">
                  <i className="fas fa-map-marked-alt text-3xl text-muted-foreground mb-2"></i>
                  <p className="text-lg font-medium">Biodiversity Sample Locations</p>
                  <p className="text-sm text-muted-foreground">Map visualization unavailable - showing data list</p>
                </div>
                
                {isLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map(i => (
                      <Skeleton key={i} className="h-24 w-full" />
                    ))}
                  </div>
                ) : samples.length > 0 ? (
                  <div className="space-y-3 max-w-md mx-auto">
                    {samples.filter((sample: any) => sample.latitude && sample.longitude).map((sample: any) => {
                      const speciesCount = sample.detectedSpecies?.length || 0;
                      const hasEndangered = sample.detectedSpecies?.some((species: any) => 
                        species.iucnStatus?.includes("Endangered") || species.iucnStatus?.includes("Critically Endangered")
                      );
                      
                      return (
                        <div 
                          key={sample.id} 
                          className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-border shadow-sm"
                          data-testid={`sample-location-${sample.id}`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium">{sample.sampleId}</h4>
                            <div className={`w-3 h-3 rounded-full ${hasEndangered ? 'bg-red-500' : speciesCount > 10 ? 'bg-yellow-500' : 'bg-green-500'}`}></div>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            📍 {parseFloat(sample.latitude).toFixed(4)}, {parseFloat(sample.longitude).toFixed(4)}
                          </p>
                          <p className="text-sm font-medium mt-1">
                            🧬 {speciesCount} species detected
                          </p>
                          {sample.detectedSpecies?.slice(0, 2).map((species: any) => (
                            <p key={species.id} className="text-xs text-muted-foreground mt-1">
                              • {species.speciesName} ({(species.confidence * 100).toFixed(0)}%)
                            </p>
                          ))}
                          {speciesCount > 2 && (
                            <p className="text-xs text-muted-foreground mt-1">
                              +{speciesCount - 2} more species
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground mt-2">
                            {new Date(sample.collectionDate).toLocaleDateString()}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground">
                    <p>No sample locations available</p>
                    <p className="text-sm mt-1">Upload and analyze samples to see locations</p>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {/* Original map fallback overlay */}
          {map.current && (
            <div className="absolute inset-0 flex items-center justify-center text-white pointer-events-none">
              <div className="text-center bg-black/50 p-6 rounded-lg backdrop-blur-sm">
                <i className="fas fa-map-marked-alt text-4xl mb-4 opacity-80"></i>
                <p className="text-lg font-medium">Interactive Biodiversity Map</p>
                <p className="text-sm opacity-80">Powered by Mapbox GL JS</p>
              </div>
            </div>
          )}

          {/* Map Legend */}
          <div className="absolute bottom-4 left-4 bg-card/90 backdrop-blur rounded-lg p-4 border border-border">
            <h4 className="text-sm font-semibold text-card-foreground mb-2">Species Density</h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-chart-1 rounded"></div>
                <span className="text-card-foreground">High (&gt;100 species)</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-chart-3 rounded"></div>
                <span className="text-card-foreground">Medium (50-100)</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-chart-2 rounded"></div>
                <span className="text-card-foreground">Low (&lt;50)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Map Statistics */}
        <div className="mt-4 flex items-center justify-between text-sm">
          <div className="flex items-center space-x-4">
            {isLoading ? (
              <Skeleton className="h-4 w-32" />
            ) : (
              <>
                <span className="text-muted-foreground">
                  <span className="font-medium">{samples.length}</span> eDNA samples
                </span>
                <span className="text-muted-foreground">
                  <span className="font-medium">{citizenData.length}</span> citizen observations
                </span>
                <span className="text-muted-foreground">
                  Total species: <span className="font-medium text-primary" data-testid="text-species-count">
                    {samples.reduce((total: number, sample: any) => 
                      total + (sample.detectedSpecies?.length || 0), 0
                    )}
                  </span>
                </span>
              </>
            )}
          </div>
          <div className="flex items-center space-x-2">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleRefresh}
              data-testid="button-refresh-map"
            >
              <i className="fas fa-sync-alt mr-1"></i> Refresh
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleExport}
              data-testid="button-export-map"
            >
              <i className="fas fa-download mr-1"></i> Export
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
