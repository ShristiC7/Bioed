#!/usr/bin/env python3
"""
eDNA .tar.gz to .fasta converter
Converts compressed sequence files to FASTA format for biodiversity analysis
"""

import sys
import tarfile
import gzip
import os
import shutil
from pathlib import Path
from typing import List, Optional
import tempfile

def is_safe_path(path: str, base_dir: str) -> bool:
    """Check if a path is safe for extraction (no path traversal)"""
    # Normalize paths to handle '..' and '.'
    abs_base = os.path.abspath(base_dir)
    abs_path = os.path.abspath(os.path.join(base_dir, path))
    
    # Check if the absolute path is within the base directory
    return abs_path.startswith(abs_base + os.sep) or abs_path == abs_base

def extract_tar_gz(tar_path: str, extract_dir: str) -> List[str]:
    """Safely extract .tar.gz file and return list of extracted files"""
    extracted_files = []
    
    try:
        with tarfile.open(tar_path, 'r:gz') as tar:
            # Safely extract each member
            for member in tar.getmembers():
                # Skip directories and check for safe paths
                if member.isdir():
                    continue
                    
                # Validate member path
                if not is_safe_path(member.name, extract_dir):
                    print(f"Warning: Skipping potentially unsafe path: {member.name}", file=sys.stderr)
                    continue
                
                # Limit file size to prevent zip bombs (100MB limit)
                if member.size > 100 * 1024 * 1024:
                    print(f"Warning: Skipping large file: {member.name} ({member.size} bytes)", file=sys.stderr)
                    continue
                
                try:
                    tar.extract(member, extract_dir)
                    extracted_files.append(os.path.join(extract_dir, member.name))
                except Exception as e:
                    print(f"Warning: Failed to extract {member.name}: {e}", file=sys.stderr)
                    continue
                    
    except Exception as e:
        print(f"Error extracting tar.gz file: {e}", file=sys.stderr)
        raise
    
    return extracted_files

def is_sequence_file(filepath: str) -> bool:
    """Check if file contains sequence data"""
    sequence_extensions = ['.fasta', '.fa', '.fastq', '.fq', '.seq']
    file_lower = filepath.lower()
    
    return any(file_lower.endswith(ext) for ext in sequence_extensions)

def convert_fastq_to_fasta(fastq_content: str) -> str:
    """Convert FASTQ format to FASTA format"""
    lines = fastq_content.strip().split('\n')
    fasta_lines = []
    
    i = 0
    while i < len(lines):
        if lines[i].startswith('@'):
            # FASTQ header line - convert to FASTA header
            header = '>' + lines[i][1:]  # Replace @ with >
            fasta_lines.append(header)
            
            # Next line should be the sequence
            if i + 1 < len(lines):
                sequence = lines[i + 1]
                fasta_lines.append(sequence)
            
            # Skip quality score lines (+ and quality string)
            i += 4
        else:
            i += 1
    
    return '\n'.join(fasta_lines)

def process_sequence_file(filepath: str) -> Optional[str]:
    """Process a single sequence file and return FASTA content"""
    try:
        # Handle gzipped files
        if filepath.endswith('.gz'):
            with gzip.open(filepath, 'rt', encoding='utf-8', errors='ignore') as f:
                content = f.read()
        else:
            with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
                content = f.read()
        
        # Convert based on file type
        if filepath.lower().endswith(('.fastq', '.fq', '.fastq.gz', '.fq.gz')):
            return convert_fastq_to_fasta(content)
        elif filepath.lower().endswith(('.fasta', '.fa', '.fasta.gz', '.fa.gz')):
            # Already FASTA format, just return content
            return content
        else:
            # Try to detect format by content
            if content.strip().startswith('@'):
                return convert_fastq_to_fasta(content)
            elif content.strip().startswith('>'):
                return content
            else:
                print(f"Warning: Unknown sequence format in {filepath}", file=sys.stderr)
                return None
                
    except Exception as e:
        print(f"Error processing file {filepath}: {e}", file=sys.stderr)
        return None

def merge_fasta_files(fasta_contents: List[str]) -> str:
    """Merge multiple FASTA contents into one"""
    merged_sequences = []
    sequence_counter = 1
    
    for content in fasta_contents:
        if not content:
            continue
            
        lines = content.strip().split('\n')
        current_header = None
        current_sequence = []
        
        for line in lines:
            line = line.strip()
            if line.startswith('>'):
                # Save previous sequence if exists
                if current_header and current_sequence:
                    merged_sequences.append(current_header)
                    merged_sequences.append(''.join(current_sequence))
                
                # Start new sequence - rename headers to avoid duplicates
                current_header = f">sequence_{sequence_counter}_{line[1:]}"
                current_sequence = []
                sequence_counter += 1
            elif line:
                current_sequence.append(line)
        
        # Add the last sequence
        if current_header and current_sequence:
            merged_sequences.append(current_header)
            merged_sequences.append(''.join(current_sequence))
    
    return '\n'.join(merged_sequences)

def convert_tar_gz_to_fasta(input_path: str, output_path: str) -> None:
    """Main conversion function"""
    print(f"Converting {input_path} to {output_path}")
    
    # Create temporary directory for extraction
    with tempfile.TemporaryDirectory() as temp_dir:
        try:
            # Extract the tar.gz file
            extracted_files = extract_tar_gz(input_path, temp_dir)
            print(f"Extracted {len(extracted_files)} files")
            
            # Find and process sequence files
            fasta_contents = []
            processed_files = 0
            
            for filepath in extracted_files:
                if os.path.isfile(filepath) and is_sequence_file(filepath):
                    print(f"Processing: {os.path.basename(filepath)}")
                    fasta_content = process_sequence_file(filepath)
                    if fasta_content:
                        fasta_contents.append(fasta_content)
                        processed_files += 1
            
            if not fasta_contents:
                raise ValueError("No valid sequence files found in the archive")
            
            print(f"Processed {processed_files} sequence files")
            
            # Merge all FASTA contents
            merged_fasta = merge_fasta_files(fasta_contents)
            
            # Write to output file
            with open(output_path, 'w', encoding='utf-8') as f:
                f.write(merged_fasta)
            
            print(f"Successfully created FASTA file: {output_path}")
            
        except Exception as e:
            print(f"Conversion failed: {e}", file=sys.stderr)
            sys.exit(1)

def main():
    """Command line interface"""
    if len(sys.argv) != 3:
        print("Usage: python converter.py <input.tar.gz> <output.fasta>", file=sys.stderr)
        sys.exit(1)
    
    input_path = sys.argv[1]
    output_path = sys.argv[2]
    
    # Validate input file
    if not os.path.exists(input_path):
        print(f"Error: Input file does not exist: {input_path}", file=sys.stderr)
        sys.exit(1)
    
    # Create output directory if needed
    output_dir = os.path.dirname(output_path)
    if output_dir and not os.path.exists(output_dir):
        os.makedirs(output_dir)
    
    try:
        convert_tar_gz_to_fasta(input_path, output_path)
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()
