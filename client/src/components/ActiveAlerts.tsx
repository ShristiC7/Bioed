import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface Alert {
  id: string;
  title: string;
  description: string;
  alertType: 'endangered' | 'invasive' | 'new_discovery';
  severity: 'low' | 'medium' | 'high' | 'critical';
  isActive: boolean;
  createdAt: string;
}

export default function ActiveAlerts() {
  const { data: alerts = [], isLoading, error } = useQuery({
    queryKey: ["/api/alerts"],
    refetchInterval: 30000, // Refresh every 30 seconds for real-time alerts
  });

  const activeAlerts = alerts.filter((alert: Alert) => alert.isActive);

  const getAlertIcon = (alertType: string) => {
    switch (alertType) {
      case 'endangered':
        return 'fas fa-exclamation-triangle';
      case 'invasive':
        return 'fas fa-bug';
      case 'new_discovery':
        return 'fas fa-star';
      default:
        return 'fas fa-info-circle';
    }
  };

  const getAlertColor = (alertType: string, severity: string) => {
    if (severity === 'critical' || alertType === 'endangered') {
      return {
        bg: 'bg-destructive/10',
        border: 'border-destructive/20',
        icon: 'text-destructive'
      };
    }
    if (alertType === 'invasive') {
      return {
        bg: 'bg-chart-3/10',
        border: 'border-chart-3/20',
        icon: 'text-chart-3'
      };
    }
    return {
      bg: 'bg-primary/10',
      border: 'border-primary/20',
      icon: 'text-primary'
    };
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes} minutes ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    return `${Math.floor(diffHours / 24)} day${Math.floor(diffHours / 24) > 1 ? 's' : ''} ago`;
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-card-foreground">
            Active Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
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
            Active Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-2">
              <i className="fas fa-exclamation-triangle text-muted-foreground"></i>
            </div>
            <p className="text-sm text-muted-foreground">Failed to load alerts</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-card-foreground">
            Active Alerts
          </CardTitle>
          {activeAlerts.length > 0 && (
            <span 
              className="px-2 py-1 bg-destructive/10 text-destructive text-xs rounded"
              data-testid="text-alert-count"
            >
              {activeAlerts.length} New
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {activeAlerts.length === 0 ? (
            <div className="text-center py-4">
              <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-2">
                <i className="fas fa-check-circle text-chart-2"></i>
              </div>
              <p className="text-sm text-card-foreground font-medium">No Active Alerts</p>
              <p className="text-xs text-muted-foreground">All systems monitoring normally</p>
            </div>
          ) : (
            activeAlerts.slice(0, 5).map((alert: Alert, index: number) => {
              const colors = getAlertColor(alert.alertType, alert.severity);
              return (
                <div
                  key={alert.id}
                  className={`${colors.bg} border ${colors.border} rounded-lg p-3`}
                  data-testid={`alert-item-${index}`}
                >
                  <div className="flex items-start space-x-2">
                    <i className={`${getAlertIcon(alert.alertType)} ${colors.icon} text-sm mt-1`}></i>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-card-foreground" data-testid={`text-alert-title-${index}`}>
                        {alert.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1" data-testid={`text-alert-description-${index}`}>
                        {alert.description}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1" data-testid={`text-alert-time-${index}`}>
                        {formatTimeAgo(alert.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}
