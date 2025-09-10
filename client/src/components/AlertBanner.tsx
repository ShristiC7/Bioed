import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

export default function AlertBanner() {
  const [dismissed, setDismissed] = useState(false);
  
  const { data: alerts = [] } = useQuery({
    queryKey: ["/api/alerts"],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const criticalAlerts = alerts.filter((alert: any) => 
    alert.severity === 'high' || alert.severity === 'critical'
  );

  if (dismissed || criticalAlerts.length === 0) {
    return null;
  }

  const firstAlert = criticalAlerts[0];

  return (
    <div className="bg-destructive text-destructive-foreground px-4 py-2 alert-pulse" data-testid="alert-banner">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <i className="fas fa-exclamation-triangle"></i>
          <span className="text-sm font-medium" data-testid="text-alert-message">
            🚨 Alert: {firstAlert.title} - {firstAlert.description}
          </span>
        </div>
        <button 
          className="text-destructive-foreground hover:text-destructive-foreground/80"
          onClick={() => setDismissed(true)}
          data-testid="button-dismiss-alert"
        >
          <i className="fas fa-times"></i>
        </button>
      </div>
    </div>
  );
}
