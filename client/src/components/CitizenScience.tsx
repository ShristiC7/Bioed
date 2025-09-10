import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function CitizenScience() {
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    latitude: "",
    longitude: "",
    location: "",
    notes: "",
  });

  const { data: contributions = [], isLoading: contributionsLoading } = useQuery({
    queryKey: ["/api/citizen/contributions"],
  });

  const { data: leaderboard = [], isLoading: leaderboardLoading } = useQuery({
    queryKey: ["/api/citizen/leaderboard"],
  });

  const contributionMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const payload = {
        latitude: data.latitude, // Send as string - Drizzle numeric fields expect strings
        longitude: data.longitude, // Send as string - Drizzle numeric fields expect strings
        location: data.location || null,
        notes: data.notes || null,
      };
      return await apiRequest("POST", "/api/citizen/contribute", payload);
    },
    onSuccess: () => {
      toast({
        title: "Contribution Submitted!",
        description: "Thank you for contributing to citizen science. You earned 10 points!",
      });
      setFormData({ latitude: "", longitude: "", location: "", notes: "" });
      setShowForm(false);
      queryClient.invalidateQueries({ queryKey: ["/api/citizen/contributions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/citizen/leaderboard"] });
    },
    onError: () => {
      toast({
        title: "Submission Failed",
        description: "Please check your location coordinates and try again.",
        variant: "destructive",
      });
    },
  });

  const handleGetMobileApp = () => {
    // This would typically open a modal or redirect to app store
    console.log("Get mobile app");
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData({
            ...formData,
            latitude: position.coords.latitude.toString(),
            longitude: position.coords.longitude.toString(),
          });
          toast({
            title: "Location Found",
            description: "Your current location has been added to the form.",
          });
        },
        () => {
          toast({
            title: "Location Error",
            description: "Could not get your location. Please enter coordinates manually.",
            variant: "destructive",
          });
        }
      );
    }
  };

  const handleSubmitContribution = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.latitude || !formData.longitude) {
      toast({
        title: "Location Required",
        description: "Please provide latitude and longitude coordinates.",
        variant: "destructive",
      });
      return;
    }

    contributionMutation.mutate(formData);
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    
    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${Math.floor(diffHours / 24)}d ago`;
  };

  const getTrophyColor = (index: number) => {
    switch (index) {
      case 0: return 'text-yellow-500'; // Gold
      case 1: return 'text-gray-400'; // Silver  
      case 2: return 'text-amber-600'; // Bronze
      default: return 'text-chart-3';
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-semibold text-card-foreground">
            Citizen Science Contributions
          </CardTitle>
          <div className="flex items-center space-x-2">
            <Button 
              onClick={() => setShowForm(!showForm)}
              variant={showForm ? "outline" : "default"}
              className="flex items-center space-x-2"
              data-testid="button-add-contribution"
            >
              <i className={`fas ${showForm ? 'fa-eye' : 'fa-plus'}`}></i>
              <span>{showForm ? 'View Contributions' : 'Add Observation'}</span>
            </Button>
            <Button 
              onClick={handleGetMobileApp}
              variant="outline"
              className="flex items-center space-x-2"
              data-testid="button-mobile-app"
            >
              <i className="fas fa-mobile-alt"></i>
              <span>Get Mobile App</span>
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Contribution Form */}
        {showForm && (
          <div className="mb-6 p-4 border border-border rounded-lg bg-muted/20">
            <h3 className="text-lg font-medium mb-4 text-card-foreground">Add New Observation</h3>
            <form onSubmit={handleSubmitContribution} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="latitude">Latitude *</Label>
                  <Input
                    id="latitude"
                    type="number"
                    step="0.000001"
                    placeholder="37.7749"
                    value={formData.latitude}
                    onChange={(e) => setFormData({...formData, latitude: e.target.value})}
                    data-testid="input-latitude"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="longitude">Longitude *</Label>
                  <Input
                    id="longitude"
                    type="number"
                    step="0.000001"
                    placeholder="-122.4194"
                    value={formData.longitude}
                    onChange={(e) => setFormData({...formData, longitude: e.target.value})}
                    data-testid="input-longitude"
                    required
                  />
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <Button
                  type="button"
                  onClick={getCurrentLocation}
                  variant="outline"
                  size="sm"
                  data-testid="button-get-location"
                >
                  <i className="fas fa-map-marker-alt mr-2"></i>
                  Use Current Location
                </Button>
              </div>

              <div>
                <Label htmlFor="location">Location Name</Label>
                <Input
                  id="location"
                  type="text"
                  placeholder="e.g., Golden Gate Park, San Francisco"
                  value={formData.location}
                  onChange={(e) => setFormData({...formData, location: e.target.value})}
                  data-testid="input-location"
                />
              </div>

              <div>
                <Label htmlFor="notes">Observations & Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Describe what you observed: species, behavior, environmental conditions, etc."
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  data-testid="textarea-notes"
                  rows={4}
                />
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <Button
                  type="submit"
                  disabled={contributionMutation.isPending}
                  data-testid="button-submit-contribution"
                >
                  {contributionMutation.isPending ? (
                    <>
                      <div className="animate-spin w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full mr-2"></div>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-paper-plane mr-2"></i>
                      Submit Observation
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Recent Submissions */}
          <div>
            <h3 className="font-medium text-card-foreground mb-4">Recent Submissions</h3>
            <div className="space-y-3">
              {contributionsLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))
              ) : (contributions as any[]).length === 0 ? (
                <div className="text-center py-4">
                  <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-2">
                    <i className="fas fa-camera text-muted-foreground"></i>
                  </div>
                  <p className="text-sm text-muted-foreground">No submissions yet</p>
                </div>
              ) : (
                (contributions as any[]).slice(0, 3).map((submission: any, index: number) => (
                  <div 
                    key={submission.id || index}
                    className="flex items-center space-x-3 p-3 bg-muted/30 rounded-lg"
                    data-testid={`citizen-submission-${index}`}
                  >
                    <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center">
                      <i className="fas fa-camera text-primary text-sm"></i>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-card-foreground" data-testid={`text-submission-location-${index}`}>
                        {submission.location || `${submission.latitude?.toFixed(4)}, ${submission.longitude?.toFixed(4)}`}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        by Citizen Scientist
                      </p>
                    </div>
                    <span className="text-xs text-muted-foreground" data-testid={`text-submission-time-${index}`}>
                      {formatTimeAgo(submission.createdAt)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Leaderboard */}
          <div>
            <h3 className="font-medium text-card-foreground mb-4">Top Contributors</h3>
            <div className="space-y-3">
              {leaderboardLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))
              ) : (leaderboard as any[]).length === 0 ? (
                <div className="text-center py-4">
                  <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-2">
                    <i className="fas fa-trophy text-muted-foreground"></i>
                  </div>
                  <p className="text-sm text-muted-foreground">No contributors yet</p>
                </div>
              ) : (
                (leaderboard as any[]).map((user: any, index: number) => (
                  <div 
                    key={index}
                    className="flex items-center space-x-3"
                    data-testid={`leaderboard-user-${index}`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium text-white ${
                      index === 0 ? 'bg-yellow-500' :
                      index === 1 ? 'bg-gray-400' :
                      index === 2 ? 'bg-amber-600' : 'bg-chart-1'
                    }`}>
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-card-foreground" data-testid={`text-user-name-${index}`}>
                        {user.name}
                      </p>
                      <p className="text-xs text-muted-foreground" data-testid={`text-user-samples-${index}`}>
                        {user.samples} samples
                      </p>
                    </div>
                    <div className="flex items-center space-x-1">
                      <i className={`fas fa-trophy text-sm ${getTrophyColor(index)}`}></i>
                      <span className="text-sm font-medium text-card-foreground" data-testid={`text-user-points-${index}`}>
                        {user.points.toLocaleString()} pts
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
