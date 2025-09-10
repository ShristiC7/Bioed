import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";

export default function FileConverter() {
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const { toast } = useToast();

  const convertMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/convert', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Conversion failed');
      }
      
      return await response.json();
    },
    onMutate: () => {
      setProgress(0);
      // Simulate progress
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) {
            clearInterval(interval);
            return prev;
          }
          return prev + 10;
        });
      }, 200);
    },
    onSuccess: (data) => {
      setProgress(100);
      toast({
        title: "Conversion Complete",
        description: "File has been successfully converted to FASTA format",
      });
      setFile(null);
      setTimeout(() => setProgress(0), 2000);
    },
    onError: (error: Error) => {
      setProgress(0);
      toast({
        title: "Conversion Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (selectedFile: File) => {
    if (selectedFile.name.endsWith('.tar.gz')) {
      setFile(selectedFile);
      toast({
        title: "File Ready",
        description: `${selectedFile.name} ready for conversion`,
      });
    } else {
      toast({
        title: "Invalid File",
        description: "Please select a .tar.gz file",
        variant: "destructive",
      });
    }
  };

  const handleConvert = () => {
    if (!file) {
      toast({
        title: "No File Selected",
        description: "Please select a .tar.gz file first",
        variant: "destructive",
      });
      return;
    }

    convertMutation.mutate(file);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-card-foreground">
          File Converter
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <Label className="text-sm font-medium text-card-foreground mb-2 block">
              Convert .tar.gz to .fasta
            </Label>
            <div
              className="border-2 border-dashed border-border rounded-lg p-4 text-center hover:border-primary/50 transition-colors cursor-pointer"
              onClick={() => {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = '.tar.gz';
                input.onchange = (e) => {
                  const selectedFile = (e.target as HTMLInputElement).files?.[0];
                  if (selectedFile) handleFileSelect(selectedFile);
                };
                input.click();
              }}
              data-testid="file-converter-zone"
            >
              {file ? (
                <>
                  <i className="fas fa-check text-chart-2 mb-2 text-xl"></i>
                  <p className="text-sm text-card-foreground font-medium">{file.name}</p>
                  <p className="text-xs text-muted-foreground">Click to select different file</p>
                </>
              ) : (
                <>
                  <i className="fas fa-file-archive text-muted-foreground mb-2"></i>
                  <p className="text-sm text-muted-foreground">Drop .tar.gz file here</p>
                </>
              )}
            </div>
          </div>

          <Button
            onClick={handleConvert}
            disabled={!file || convertMutation.isPending}
            className="w-full"
            data-testid="button-convert-file"
          >
            <i className="fas fa-cog mr-2"></i>
            {convertMutation.isPending ? 'Converting...' : 'Convert File'}
          </Button>

          {/* Conversion Status */}
          {convertMutation.isPending && (
            <div className="bg-muted/30 rounded-lg p-3" data-testid="conversion-progress">
              <div className="flex items-center space-x-2 mb-2">
                <div className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full"></div>
                <span className="text-sm text-card-foreground">Converting...</span>
              </div>
              <Progress value={progress} className="h-2" />
              <p className="text-xs text-muted-foreground mt-1">{progress}% complete</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
