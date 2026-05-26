import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { generateTestDetails } from './services/ollamaService';

// Initialize configuration
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Enable CORS for frontend application
app.use(cors({
  origin: '*', // For offline productivity, allow all origins
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Endpoint validation helper
const validateRequest = (req: Request, res: Response, next: Function) => {
  const { story } = req.body;
  if (!story || typeof story !== 'string' || story.trim() === '') {
    return res.status(400).json({
      error: 'Invalid Request',
      message: 'The "story" property is required and cannot be empty.'
    });
  }
  next();
};

/**
 * Endpoint for generating scenarios and Playwright test script.
 * Supports both "/generate-tests" and "/api/generate-tests" for compatibility.
 */
app.post('/generate-tests', validateRequest, async (req: Request, res: Response) => {
  const { story } = req.body;
  
  try {
    const result = await generateTestDetails(story);
    return res.json(result);
  } catch (error: any) {
    console.error('[Server Error] Exception during test generation:', error);
    return res.status(500).json({
      error: 'Generation Failed',
      message: error.message || 'An unexpected error occurred during test generation.'
    });
  }
});

app.post('/api/generate-tests', validateRequest, async (req: Request, res: Response) => {
  const { story } = req.body;
  
  try {
    const result = await generateTestDetails(story);
    return res.json(result);
  } catch (error: any) {
    console.error('[Server Error] Exception during test generation:', error);
    return res.status(500).json({
      error: 'Generation Failed',
      message: error.message || 'An unexpected error occurred during test generation.'
    });
  }
});

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString(), model: process.env.OLLAMA_MODEL || 'llama3:latest' });
});

// Start the server
app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(`Story-to-Test backend running on port: ${PORT}`);
  console.log(`Ollama endpoint configured: ${process.env.OLLAMA_URL || 'http://localhost:11434'}`);
  console.log(`Model target: ${process.env.OLLAMA_MODEL || 'llama3:latest'}`);
  console.log(`==================================================`);
});
