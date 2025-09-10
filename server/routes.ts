import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import fs from "fs/promises";
import fsSync from "fs";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertSampleSchema, insertCitizenContributionSchema } from "@shared/schema";
import { ZodError } from "zod";
import { convertTarGzToFasta, validateFastaFile } from "./services/fileConverter";
import { analyzeSpecies } from "./services/openai";
import { checkIUCNStatus } from "./services/iucnService";

const upload = multer({ 
  dest: "uploads/",
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB limit
    files: 1
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.tar.gz', '.fasta', '.fastq', '.gz'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext) || file.originalname.endsWith('.tar.gz')) {
      cb(null, true);
    } else {
      cb(new Error('Only .tar.gz, .fasta, and .fastq files are allowed'));
    }
  }
});

// Strict upload for quick-upload - only .tar.gz files allowed
const quickUpload = multer({
  dest: "uploads/",
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB limit
    files: 1
  },
  fileFilter: (req, file, cb) => {
    if (file.originalname.endsWith('.tar.gz')) {
      cb(null, true);
    } else {
      cb(new Error('Quick upload only accepts .tar.gz files'));
    }
  }
});

// Intelligent metadata extraction from filenames
function generateMetadataFromFilename(filename: string): {
  latitude?: string;
  longitude?: string;
  depth?: number;
  collectionDate?: Date;
} {
  const metadata: any = {};
  const lower = filename.toLowerCase();
  
  // Pattern 1: Extract coordinates (lat/lon) from filename
  const coordPattern = /lat([-\d.]+).*?lon([-\d.]+)/i;
  const coordMatch = lower.match(coordPattern);
  if (coordMatch) {
    metadata.latitude = coordMatch[1];
    metadata.longitude = coordMatch[2];
  }
  
  // Pattern 2: Extract date patterns (YYYY_MM_DD, YYYYMMDD, etc.)
  const datePatterns = [
    /(\d{4})[_-](\d{1,2})[_-](\d{1,2})/,  // 2024_03_15 or 2024-03-15
    /(\d{4})(\d{2})(\d{2})/,               // 20240315
    /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec).*?(\d{4})/i, // march_2024
  ];
  
  for (const pattern of datePatterns) {
    const match = filename.match(pattern);
    if (match) {
      if (pattern === datePatterns[2]) {
        // Month name pattern
        const monthNames = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
        const monthIndex = monthNames.indexOf(match[1].toLowerCase());
        if (monthIndex !== -1) {
          metadata.collectionDate = new Date(parseInt(match[2]), monthIndex, 1);
        }
      } else {
        // Numeric date patterns
        const year = parseInt(match[1]);
        const month = parseInt(match[2]) - 1; // JS months are 0-indexed
        const day = parseInt(match[3] || '1');
        metadata.collectionDate = new Date(year, month, day);
      }
      break;
    }
  }
  
  // Pattern 3: Extract depth if mentioned
  const depthPattern = /depth(\d+)/i;
  const depthMatch = lower.match(depthPattern);
  if (depthMatch) {
    metadata.depth = parseInt(depthMatch[1]);
  }
  
  return metadata;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Sample upload and analysis (full metadata required)
  app.post("/api/samples/upload", isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { sampleId, latitude, longitude, depth, collectionDate } = req.body;

      const sampleData = {
        sampleId,
        userId,
        latitude: latitude,
        longitude: longitude,
        depth: depth ? parseInt(depth) : null,
        collectionDate: new Date(collectionDate),
        originalFilename: req.file?.originalname,
        status: "pending" as const,
      };

      // Validate using Zod schema
      const validatedData = insertSampleSchema.parse(sampleData);
      const sample = await storage.createSample(validatedData);

      // Process file conversion in background
      if (req.file) {
        processSampleFile(sample.id, req.file.path, req.file.originalname);
      }

      res.json({ 
        message: "Sample uploaded successfully", 
        sampleId: sample.id,
        status: "processing"
      });
    } catch (error) {
      console.error("Error uploading sample:", error);
      if (error instanceof ZodError) {
        return res.status(400).json({ 
          message: "Invalid sample data", 
          errors: error.errors 
        });
      }
      res.status(500).json({ message: "Failed to upload sample" });
    }
  });

  // Quick upload for minimal metadata (.tar.gz files with auto-generated metadata)
  app.post("/api/samples/quick-upload", isAuthenticated, quickUpload.single('file'), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const filename = req.file?.originalname || 'unknown';
      
      if (!req.file) {
        return res.status(400).json({ message: "No file provided" });
      }

      // Generate intelligent metadata from filename and defaults
      const autoMetadata = generateMetadataFromFilename(filename);
      const timestamp = Date.now();
      
      const sampleData = {
        sampleId: `AUTO-${timestamp}`,
        userId,
        latitude: autoMetadata.latitude || "0", // Default to 0,0 for unknown location
        longitude: autoMetadata.longitude || "0",
        depth: autoMetadata.depth,
        collectionDate: autoMetadata.collectionDate || new Date(),
        originalFilename: filename,
        status: "pending" as const,
      };

      // Validate using Zod schema
      const validatedData = insertSampleSchema.parse(sampleData);
      const sample = await storage.createSample(validatedData);

      // Process file conversion in background
      processSampleFile(sample.id, req.file.path, req.file.originalname);

      res.json({ 
        message: "Sample uploaded successfully with auto-generated metadata", 
        sampleId: sample.id,
        status: "processing",
        autoGenerated: {
          sampleId: sampleData.sampleId,
          location: autoMetadata.latitude ? "extracted from filename" : "unknown - please update",
          date: autoMetadata.collectionDate ? "extracted from filename" : "using upload date"
        }
      });
    } catch (error) {
      console.error("Error uploading sample:", error);
      if (error instanceof ZodError) {
        return res.status(400).json({ 
          message: "Invalid sample data", 
          errors: error.errors 
        });
      }
      res.status(500).json({ message: "Failed to upload sample" });
    }
  });

  // Get sample details
  app.get("/api/samples/:id", isAuthenticated, async (req, res) => {
    try {
      const sample = await storage.getSample(req.params.id);
      if (!sample) {
        return res.status(404).json({ message: "Sample not found" });
      }
      
      const detectedSpecies = await storage.getDetectedSpeciesBySample(sample.id);
      
      res.json({
        ...sample,
        detectedSpecies
      });
    } catch (error) {
      console.error("Error fetching sample:", error);
      res.status(500).json({ message: "Failed to fetch sample" });
    }
  });

  // Get user's samples
  app.get("/api/samples", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      console.log("GET /api/samples - userId:", userId);
      const samples = await storage.getSamplesByUser(userId);
      console.log("GET /api/samples - found samples:", samples.length);
      
      // Fetch detected species for each sample to support map visualization
      const samplesWithSpecies = await Promise.all(
        samples.map(async (sample) => {
          const detectedSpecies = await storage.getDetectedSpeciesBySample(sample.id);
          return {
            ...sample,
            detectedSpecies
          };
        })
      );
      
      res.json(samplesWithSpecies);
    } catch (error) {
      console.error("Error fetching samples:", error);
      res.status(500).json({ message: "Failed to fetch samples" });
    }
  });

  // Dashboard stats
  app.get("/api/dashboard/stats", isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Today's activity stats
  app.get("/api/dashboard/today", isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getTodayStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching today's stats:", error);
      res.status(500).json({ message: "Failed to fetch today's stats" });
    }
  });

  // Active alerts
  app.get("/api/alerts", isAuthenticated, async (req, res) => {
    try {
      const alerts = await storage.getActiveAlerts();
      res.json(alerts);
    } catch (error) {
      console.error("Error fetching alerts:", error);
      res.status(500).json({ message: "Failed to fetch alerts" });
    }
  });

  // Citizen science contributions
  app.post("/api/citizen/contribute", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contributionData = {
        ...req.body,
        userId,
      };

      const validatedData = insertCitizenContributionSchema.parse(contributionData);
      const contribution = await storage.createCitizenContribution(validatedData);
      
      res.json({ 
        message: "Contribution added successfully", 
        contribution 
      });
    } catch (error) {
      console.error("Error adding contribution:", error);
      res.status(500).json({ message: "Failed to add contribution" });
    }
  });

  // Get citizen contributions
  app.get("/api/citizen/contributions", isAuthenticated, async (req, res) => {
    try {
      const contributions = await storage.getCitizenContributions();
      res.json(contributions);
    } catch (error) {
      console.error("Error fetching contributions:", error);
      res.status(500).json({ message: "Failed to fetch contributions" });
    }
  });

  // Top contributors leaderboard
  app.get("/api/citizen/leaderboard", isAuthenticated, async (req, res) => {
    try {
      const leaderboard = await storage.getTopContributors();
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
  });

  // File converter endpoint
  app.post("/api/convert", isAuthenticated, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const fastaPath = await convertTarGzToFasta(req.file.path, req.file.originalname);
      
      res.json({ 
        message: "File converted successfully",
        fastaPath 
      });
    } catch (error) {
      console.error("Error converting file:", error);
      res.status(500).json({ message: "Failed to convert file" });
    }
  });

  // Standalone analysis endpoint for existing samples
  app.post("/api/analyze", isAuthenticated, async (req, res) => {
    console.log("POST /api/analyze called with body:", req.body);
    try {
      const { sampleId } = req.body;
      
      if (!sampleId) {
        return res.status(400).json({ message: "Sample ID is required" });
      }

      const sample = await storage.getSample(sampleId);
      if (!sample) {
        return res.status(404).json({ message: "Sample not found" });
      }

      // Check if user owns this sample
      const userId = (req as any).user?.claims?.sub;
      if (!userId || sample.userId !== userId) {
        return res.status(403).json({ message: "Unauthorized access to sample" });
      }

      // Trigger background analysis
      // For testing, we'll create a mock FASTA file if one doesn't exist
      let fastaPath = sample.fastaFilePath;
      if (!fastaPath) {
        // Create a temporary test FASTA file for demonstration
        const tempDir = '/tmp';
        fastaPath = path.join(tempDir, `test-${sampleId}.fasta`);
        
        // Create a simple test FASTA content
        const testFastaContent = `>Sample_${sampleId}_seq1
ATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCG
CGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGATCGAT
>Sample_${sampleId}_seq2
GCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTA
GCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAGCTAG
>Sample_${sampleId}_seq3
TTGCAATTGCAATTGCAATTGCAATTGCAATTGCAATTGCAATTGCAATTGCAATTGCAA
TTGCAATTGCAATTGCAATTGCAATTGCAATTGCAATTGCAATTGCAATTGCAATTGCAAT`;
        
        try {
          if (!fsSync.existsSync(tempDir)) {
            fsSync.mkdirSync(tempDir, { recursive: true });
          }
          fsSync.writeFileSync(fastaPath, testFastaContent, 'utf8');
        } catch (fileError) {
          console.error("Error creating test FASTA file:", fileError);
          return res.status(500).json({ message: "Failed to create test data" });
        }
      }

      // Start background processing  
      const originalFilename = sample.originalFilename || 'test-sample.fasta';
      processSampleFile(sampleId, fastaPath, originalFilename);
      
      res.json({ 
        message: "Analysis started", 
        sampleId: sampleId,
        status: "analyzing"
      });
    } catch (error) {
      console.error("Error starting analysis:", error);
      res.status(500).json({ message: "Failed to start analysis" });
    }
  });

  // Test endpoint to verify API routing
  app.get("/api/test", (req, res) => {
    console.log("GET /api/test called");
    res.json({ message: "API routing working", timestamp: new Date().toISOString() });
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Comprehensive file processing function that handles all supported file types
async function processFileToFasta(filePath: string, originalName: string): Promise<string> {
  const lowerName = originalName.toLowerCase();
  
  // Handle .tar.gz files - convert using Python script
  if (originalName.endsWith('.tar.gz')) {
    return await convertTarGzToFasta(filePath, originalName);
  }
  
  // Handle .fasta files - already in correct format
  if (lowerName.endsWith('.fasta') || lowerName.endsWith('.fa')) {
    return filePath;
  }
  
  // Handle .fastq files - convert to FASTA by calling Python script
  if (lowerName.endsWith('.fastq') || lowerName.endsWith('.fq')) {
    // Create a temporary .tar.gz file structure for the Python script to handle
    const outputDir = path.dirname(filePath);
    const baseName = path.basename(originalName, path.extname(originalName));
    const outputPath = path.join(outputDir, `${baseName}.fasta`);
    
    // Use Python script to convert FASTQ to FASTA
    return new Promise((resolve, reject) => {
      const { spawn } = require('child_process');
      const pythonProcess = spawn('python3', [
        path.join(process.cwd(), 'python_service', 'converter.py'),
        filePath,
        outputPath
      ]);

      let errorOutput = '';
      pythonProcess.stderr.on('data', (data: any) => {
        errorOutput += data.toString();
      });

      pythonProcess.on('close', async (code: number) => {
        if (code === 0) {
          try {
            await fs.access(outputPath);
            resolve(outputPath);
          } catch (error) {
            reject(new Error(`FASTQ conversion output file not created: ${outputPath}`));
          }
        } else {
          reject(new Error(`FASTQ conversion failed with code ${code}: ${errorOutput}`));
        }
      });

      pythonProcess.on('error', (error: any) => {
        reject(new Error(`Failed to start FASTQ conversion process: ${error.message}`));
      });
    });
  }
  
  // Handle .gz files - decompress first
  if (lowerName.endsWith('.gz') && !originalName.endsWith('.tar.gz')) {
    const decompressedPath = filePath.replace('.gz', '');
    const { createReadStream, createWriteStream } = require('fs');
    const { createGunzip } = require('zlib');
    
    return new Promise((resolve, reject) => {
      const readStream = createReadStream(filePath);
      const writeStream = createWriteStream(decompressedPath);
      const gunzip = createGunzip();
      
      readStream.pipe(gunzip).pipe(writeStream)
        .on('finish', async () => {
          // After decompression, process the decompressed file
          const decompressedName = originalName.replace('.gz', '');
          try {
            const finalPath = await processFileToFasta(decompressedPath, decompressedName);
            resolve(finalPath);
          } catch (error) {
            reject(new Error(`Failed to process decompressed file: ${error}`));
          }
        })
        .on('error', (error: any) => {
          reject(new Error(`Failed to decompress .gz file: ${error.message}`));
        });
    });
  }
  
  // Unsupported file type
  throw new Error(`Unsupported file type: ${originalName}`);
}

// Background processing function
async function processSampleFile(sampleId: string, filePath: string, originalName: string) {
  try {
    await storage.updateSampleStatus(sampleId, "processing");
    
    // Convert file to FASTA format based on file type
    let fastaPath: string;
    try {
      fastaPath = await processFileToFasta(filePath, originalName);
    } catch (conversionError) {
      console.error("File conversion error:", conversionError);
      await storage.updateSampleStatus(sampleId, "failed");
      return;
    }
    
    // Validate FASTA file before analysis
    const isValidFasta = await validateFastaFile(fastaPath);
    if (!isValidFasta) {
      console.error("Invalid FASTA file format:", fastaPath);
      await storage.updateSampleStatus(sampleId, "failed");
      return;
    }
    
    await storage.updateSampleStatus(sampleId, "analyzing", fastaPath);
    
    // Analyze species using AI
    let speciesData;
    try {
      speciesData = await analyzeSpecies(fastaPath);
    } catch (analysisError) {
      console.error("Species analysis error:", analysisError);
      await storage.updateSampleStatus(sampleId, "failed");
      return;
    }
    
    // Add detected species to database and check conservation status
    for (const species of speciesData) {
      try {
        const iucnStatus = await checkIUCNStatus(species.scientificName);
        
        const detectedSpecies = await storage.addDetectedSpecies({
          sampleId,
          speciesName: species.name,
          scientificName: species.scientificName,
          confidence: species.confidence.toString(),
          readCount: species.readCount,
          abundance: species.abundance,
          iucnStatus: iucnStatus.category,
          isEndangered: iucnStatus.isEndangered,
          isInvasive: species.isInvasive || false,
        });

        // Create alerts for endangered or invasive species
        if (iucnStatus.isEndangered || species.isInvasive) {
          await storage.createAlert({
            sampleId,
            speciesId: detectedSpecies.id,
            alertType: iucnStatus.isEndangered ? "endangered" : "invasive",
            title: `${iucnStatus.isEndangered ? "Endangered" : "Invasive"} Species Detected`,
            description: `${species.name} (${species.scientificName}) found in sample`,
            severity: iucnStatus.isEndangered ? "high" : "medium",
          });
        }
      } catch (speciesError) {
        console.error(`Error processing species ${species.name}:`, speciesError);
        // Continue processing other species even if one fails
      }
    }
    
    await storage.updateSampleStatus(sampleId, "completed");
    
  } catch (error) {
    console.error("Error processing sample:", error);
    await storage.updateSampleStatus(sampleId, "failed");
  }
}
