"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const ollamaService_1 = require("./services/ollamaService");
// Initialize configuration
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3001;
// Enable CORS for frontend application
app.use((0, cors_1.default)({
    origin: '*', // For offline productivity, allow all origins
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express_1.default.json());
// Endpoint validation helper
const validateRequest = (req, res, next) => {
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
app.post('/generate-tests', validateRequest, async (req, res) => {
    const { story } = req.body;
    try {
        const result = await (0, ollamaService_1.generateTestDetails)(story);
        return res.json(result);
    }
    catch (error) {
        console.error('[Server Error] Exception during test generation:', error);
        return res.status(500).json({
            error: 'Generation Failed',
            message: error.message || 'An unexpected error occurred during test generation.'
        });
    }
});
app.post('/api/generate-tests', validateRequest, async (req, res) => {
    const { story } = req.body;
    try {
        const result = await (0, ollamaService_1.generateTestDetails)(story);
        return res.json(result);
    }
    catch (error) {
        console.error('[Server Error] Exception during test generation:', error);
        return res.status(500).json({
            error: 'Generation Failed',
            message: error.message || 'An unexpected error occurred during test generation.'
        });
    }
});
// Health check endpoint
app.get('/health', (req, res) => {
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
