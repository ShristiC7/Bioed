import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardStats() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">Unable to load statistics</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted-foreground text-sm">Total Samples</p>
              <p className="text-2xl font-semibold text-card-foreground" data-testid="text-total-samples">
                {stats.totalSamples.toLocaleString()}
              </p>
            </div>
            <div className="bg-primary/10 p-3 rounded-lg">
              <i className="fas fa-vial text-primary"></i>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted-foreground text-sm">Species Detected</p>
              <p className="text-2xl font-semibold text-card-foreground" data-testid="text-species-detected">
                {stats.speciesDetected.toLocaleString()}
              </p>
            </div>
            <div className="bg-chart-2/10 p-3 rounded-lg">
              <i className="fas fa-fish text-chart-2"></i>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted-foreground text-sm">Endangered Found</p>
              <p className="text-2xl font-semibold text-destructive" data-testid="text-endangered-species">
                {stats.endangeredSpecies}
              </p>
            </div>
            <div className="bg-destructive/10 p-3 rounded-lg">
              <i className="fas fa-exclamation-triangle text-destructive"></i>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted-foreground text-sm">Biodiversity Index</p>
              <p className="text-2xl font-semibold text-card-foreground" data-testid="text-biodiversity-index">
                {stats.biodiversityIndex}
              </p>
            </div>
            <div className="bg-chart-3/10 p-3 rounded-lg">
              <i className="fas fa-leaf text-chart-3"></i>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
