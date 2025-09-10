import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface TodayStats {
  samplesProcessed: number;
  newSpecies: number;
  citizenContributions: number;
  queueSize: number;
}

export default function QuickStats() {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ["/api/dashboard/today"],
    refetchInterval: 60000, // Refresh every minute for real-time data
  });

  const getQueueStatusColor = (queueSize: number) => {
    if (queueSize === 0) return 'text-chart-2';
    if (queueSize < 5) return 'text-chart-3';
    return 'text-destructive';
  };

  const getQueueStatusText = (queueSize: number) => {
    if (queueSize === 0) return 'All caught up';
    if (queueSize < 5) return 'Low load';
    return 'High load';
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-card-foreground">
            Today's Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-card-foreground">
            Today's Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-2">
              <i className="fas fa-exclamation-triangle text-muted-foreground"></i>
            </div>
            <p className="text-sm text-muted-foreground">Failed to load stats</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const todayStats: TodayStats = stats || {
    samplesProcessed: 0,
    newSpecies: 0,
    citizenContributions: 0,
    queueSize: 0
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-card-foreground">
          Today's Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-sm">Samples Processed</span>
            <span 
              className="font-semibold text-card-foreground"
              data-testid="text-samples-processed"
            >
              {todayStats.samplesProcessed}
            </span>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-sm">New Species Found</span>
            <span 
              className="font-semibold text-card-foreground"
              data-testid="text-new-species"
            >
              {todayStats.newSpecies}
            </span>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-sm">Citizen Contributions</span>
            <span 
              className="font-semibold text-card-foreground"
              data-testid="text-citizen-contributions"
            >
              {todayStats.citizenContributions}
            </span>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-sm">Processing Queue</span>
            <div className="flex items-center space-x-2">
              <span 
                className="font-semibold text-card-foreground"
                data-testid="text-queue-size"
              >
                {todayStats.queueSize}
              </span>
              <span 
                className={`text-xs px-2 py-1 rounded ${
                  todayStats.queueSize === 0 ? 'bg-chart-2/10 text-chart-2' :
                  todayStats.queueSize < 5 ? 'bg-chart-3/10 text-chart-3' :
                  'bg-destructive/10 text-destructive'
                }`}
                data-testid="text-queue-status"
              >
                {getQueueStatusText(todayStats.queueSize)}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
