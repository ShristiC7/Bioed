import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import AlertBanner from "@/components/AlertBanner";
import DashboardStats from "@/components/DashboardStats";
import SampleUpload from "@/components/SampleUpload";
import BiodiversityMap from "@/components/BiodiversityMap";
import AnalysisResults from "@/components/AnalysisResults";
import CitizenScience from "@/components/CitizenScience";
import FileConverter from "@/components/FileConverter";
import ActiveAlerts from "@/components/ActiveAlerts";
import QuickStats from "@/components/QuickStats";
import PredictiveAnalytics from "@/components/PredictiveAnalytics";

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const handleSignOut = () => {
    window.location.href = "/api/logout";
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      {/* Header */}
      <header className="bg-card shadow-sm border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <i className="fas fa-dna text-primary text-2xl"></i>
                <h1 className="text-xl font-semibold text-card-foreground">eDNA Platform</h1>
              </div>
              <nav className="hidden md:flex space-x-6">
                <a href="#dashboard" className="text-card-foreground hover:text-primary px-3 py-2 text-sm font-medium">Dashboard</a>
                <a href="#samples" className="text-muted-foreground hover:text-primary px-3 py-2 text-sm font-medium">Samples</a>
                <a href="#mapping" className="text-muted-foreground hover:text-primary px-3 py-2 text-sm font-medium">Mapping</a>
                <a href="#alerts" className="text-muted-foreground hover:text-primary px-3 py-2 text-sm font-medium">Alerts</a>
                <a href="#citizen" className="text-muted-foreground hover:text-primary px-3 py-2 text-sm font-medium">Citizen Science</a>
              </nav>
            </div>
            <div className="flex items-center space-x-4">
              <button 
                onClick={handleSignOut}
                className="flex items-center space-x-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
                data-testid="button-signout"
              >
                <span className="text-sm font-medium">Sign Out</span>
              </button>
              {user?.profileImageUrl && (
                <img 
                  src={user.profileImageUrl} 
                  alt="Profile" 
                  className="w-8 h-8 rounded-full object-cover"
                  data-testid="img-profile"
                />
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Alert Banner */}
      <AlertBanner />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Dashboard Overview */}
        <DashboardStats />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content Area */}
          <div className="lg:col-span-2 space-y-8">
            <SampleUpload />
            <BiodiversityMap />
            <AnalysisResults />
            <CitizenScience />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <FileConverter />
            <ActiveAlerts />
            <QuickStats />
            <PredictiveAnalytics />
          </div>
        </div>
      </main>
    </div>
  );
}
