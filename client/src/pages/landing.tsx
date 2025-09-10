import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Landing() {
  const handleSignIn = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/10">
      {/* Header */}
      <header className="bg-card/80 backdrop-blur-sm shadow-sm border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <i className="fas fa-dna text-primary text-2xl"></i>
              <h1 className="text-xl font-semibold text-card-foreground">eDNA Platform</h1>
            </div>
            <Button 
              onClick={handleSignIn} 
              className="flex items-center space-x-2"
              data-testid="button-signin"
            >
              <i className="fab fa-google"></i>
              <span>Sign in with Google</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-6xl font-bold text-foreground mb-6">
            Biodiversity Through
            <span className="text-primary"> eDNA Analysis</span>
          </h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto">
            Advanced environmental DNA analysis platform for marine biodiversity research, 
            conservation alerts, and citizen science contributions.
          </p>
          <Button 
            onClick={handleSignIn}
            size="lg"
            className="text-lg px-8 py-3"
            data-testid="button-get-started"
          >
            Get Started Today
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-vial text-primary text-xl"></i>
              </div>
              <CardTitle className="text-lg">Sample Upload</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                Upload eDNA samples with GPS coordinates for comprehensive biodiversity analysis
              </p>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto w-12 h-12 bg-chart-2/10 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-map-marked-alt text-chart-2 text-xl"></i>
              </div>
              <CardTitle className="text-lg">Interactive Mapping</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                Real-time biodiversity hotspot mapping with species diversity visualization
              </p>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto w-12 h-12 bg-destructive/10 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-exclamation-triangle text-destructive text-xl"></i>
              </div>
              <CardTitle className="text-lg">Conservation Alerts</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                Automatic alerts for endangered and invasive species using IUCN Red List data
              </p>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto w-12 h-12 bg-chart-3/10 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-brain text-chart-3 text-xl"></i>
              </div>
              <CardTitle className="text-lg">AI Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                Advanced machine learning models for species identification and prediction
              </p>
            </CardContent>
          </Card>
        </div>

        {/* File Conversion Feature */}
        <Card className="mb-16">
          <CardHeader>
            <CardTitle className="text-2xl text-center">File Conversion & Processing</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row items-center justify-between">
              <div className="flex-1 mb-6 md:mb-0">
                <h4 className="text-lg font-semibold mb-2">Seamless Data Processing</h4>
                <p className="text-muted-foreground">
                  Our platform automatically converts .tar.gz files to .fasta format using optimized 
                  Python bioinformatics tools, making your data ready for analysis in seconds.
                </p>
              </div>
              <div className="flex items-center space-x-4 text-2xl text-muted-foreground">
                <i className="fas fa-file-archive"></i>
                <i className="fas fa-arrow-right text-primary"></i>
                <i className="fas fa-dna"></i>
                <i className="fas fa-arrow-right text-primary"></i>
                <i className="fas fa-chart-line"></i>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Call to Action */}
        <div className="text-center">
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="pt-6">
              <h3 className="text-2xl font-bold mb-4">Ready to Start Your Analysis?</h3>
              <p className="text-muted-foreground mb-6">
                Join researchers worldwide in advancing marine conservation through eDNA analysis
              </p>
              <Button 
                onClick={handleSignIn}
                size="lg" 
                className="mr-4"
                data-testid="button-join-platform"
              >
                Join the Platform
              </Button>
              <Button 
                variant="outline" 
                size="lg"
                data-testid="button-learn-more"
              >
                Learn More
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
