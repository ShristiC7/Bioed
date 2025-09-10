import { spawn } from "child_process";
import path from "path";
import fs from "fs/promises";

export async function convertTarGzToFasta(inputPath: string, originalName: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const outputDir = path.dirname(inputPath);
    const baseName = path.basename(originalName, '.tar.gz');
    const outputPath = path.join(outputDir, `${baseName}.fasta`);
    
    // Call Python converter script
    const pythonProcess = spawn('python3', [
      path.join(process.cwd(), 'python_service', 'converter.py'),
      inputPath,
      outputPath
    ]);

    let errorOutput = '';
    
    pythonProcess.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    pythonProcess.on('close', async (code) => {
      if (code === 0) {
        try {
          // Verify the output file exists
          await fs.access(outputPath);
          resolve(outputPath);
        } catch (error) {
          reject(new Error(`Output file not created: ${outputPath}`));
        }
      } else {
        reject(new Error(`Conversion failed with code ${code}: ${errorOutput}`));
      }
    });

    pythonProcess.on('error', (error) => {
      reject(new Error(`Failed to start conversion process: ${error.message}`));
    });
  });
}

export async function validateFastaFile(filePath: string): Promise<boolean> {
  try {
    const content = await fs.readFile(filePath, 'utf8');
    const lines = content.split('\n');
    
    // Check if file starts with FASTA header
    if (!lines[0] || !lines[0].startsWith('>')) {
      return false;
    }
    
    // Check for valid FASTA format (headers and sequences)
    let hasSequence = false;
    for (const line of lines) {
      if (line.trim()) {
        if (line.startsWith('>')) {
          continue; // Header line
        } else if (/^[ATCGN]+$/i.test(line.trim())) {
          hasSequence = true;
        } else {
          return false; // Invalid sequence characters
        }
      }
    }
    
    return hasSequence;
  } catch (error) {
    console.error("Error validating FASTA file:", error);
    return false;
  }
}
