# eDNA Biodiversity Analysis & Conservation Platform

## Overview

A comprehensive environmental DNA (eDNA) analysis platform for marine biodiversity research, conservation alerts, and citizen science contributions. The platform processes compressed sequence files (.tar.gz), converts them to FASTA format, performs AI-powered species identification, and provides real-time biodiversity mapping and conservation alerts.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **React 18** with TypeScript for type safety and modern development
- **Vite** for fast development and optimized production builds
- **Tailwind CSS** with shadcn/ui component library for consistent, accessible UI
- **TanStack Query** for efficient server state management and caching
- **Wouter** for lightweight client-side routing
- **Mapbox GL JS** integration for interactive biodiversity mapping

### Backend Architecture
- **Express.js** with TypeScript providing RESTful API endpoints
- **File processing pipeline** with multer for secure file uploads
- **Python service integration** for bioinformatics file conversion (tar.gz to FASTA)
- **Session-based authentication** with Replit OAuth integration
- **Modular service architecture** separating concerns for file processing, species analysis, and IUCN status checking

### Database Design
- **PostgreSQL** with Drizzle ORM for type-safe database operations
- **Neon Database** as the serverless PostgreSQL provider
- **Normalized schema** supporting users, samples, detected species, alerts, citizen contributions, and predictive analytics
- **Session storage** for authentication state management

### AI/ML Integration
- **OpenAI API** for intelligent species identification from FASTA sequences
- **Mock data systems** for development and testing when APIs are unavailable
- **IUCN Red List API** integration for endangered species status checking
- **Predictive analytics** framework for biodiversity trend analysis

### File Processing Pipeline
- **Secure upload handling** with file type validation and size limits
- **Python-based converter** for bioinformatics file format conversion
- **Path traversal protection** and extraction safety measures
- **Automated metadata extraction** from filenames for quick uploads

### Security Architecture
- **OIDC authentication** via Replit's OAuth system
- **Session management** with PostgreSQL-backed session store
- **File upload validation** with strict type checking and size limits
- **Path traversal prevention** in file extraction processes

## External Dependencies

### Database Services
- **Neon Database** - Serverless PostgreSQL hosting
- **connect-pg-simple** - PostgreSQL session store adapter

### Authentication & APIs
- **Replit OIDC** - OAuth authentication provider
- **OpenAI API** - AI-powered species identification
- **IUCN Red List API** - Endangered species status verification
- **Mapbox API** - Interactive mapping and geospatial visualization

### Development & Build Tools
- **Drizzle Kit** - Database migrations and schema management
- **ESBuild** - Fast JavaScript bundler for production
- **PostCSS & Autoprefixer** - CSS processing and browser compatibility

### UI & Visualization Libraries
- **Radix UI** - Accessible, unstyled component primitives
- **Font Awesome** - Icon library for consistent visual elements
- **React Hook Form** - Performant form handling with validation
- **Date-fns** - Modern date utility library

### Python Dependencies (Bioinformatics)
- **BioPython** - Biological computation and sequence analysis
- **Pandas & NumPy** - Data manipulation and numerical computing for analysis pipelines