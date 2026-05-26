import { SYSTEM_PROMPT, buildPrompt } from '../prompts/testGenPrompt';

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3:latest';
const TIMEOUT_MS = 120000; // 120 seconds for local generation

export interface TestGenResponse {
  summary: string;
  testScenarios: string[];
  negativeCases: string[];
  edgeCases: string[];
  playwrightTest: string;
}

/**
 * Calls the local Ollama instance with timeout and retry logic.
 */
export async function generateTestDetails(story: string, retries = 2): Promise<TestGenResponse> {
  const prompt = buildPrompt(story);
  
  const payload = {
    model: OLLAMA_MODEL,
    prompt: prompt,
    system: SYSTEM_PROMPT,
    stream: false,
    options: {
      temperature: 0.2
    },
    format: 'json'
  };

  let attempt = 0;
  while (attempt <= retries) {
    try {
      console.log(`[OllamaService] Sending request to Ollama (Attempt ${attempt + 1}/${retries + 1})...`);
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

      const response = await fetch(`${OLLAMA_URL}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Ollama returned status ${response.status}: ${response.statusText}`);
      }

      const responseData: any = await response.json();
      const rawText = responseData.response || '';
      
      console.log('[OllamaService] Response received. Parsing JSON...');
      return parseOllamaResponse(rawText);

    } catch (error: any) {
      attempt++;
      const isAbort = error.name === 'AbortError';
      const errorMessage = isAbort ? 'Request timed out after 120s' : error.message;
      
      console.error(`[OllamaService] Attempt ${attempt} failed: ${errorMessage}`);
      
      if (attempt > retries) {
        if (isAbort) {
          throw new Error('Ollama request timed out. Please check if your system has sufficient CPU/GPU resources for local inference.');
        }
        throw new Error(`Failed to communicate with local Ollama: ${error.message}. Is Ollama running on ${OLLAMA_URL}?`);
      }
      
      // Wait a moment before retrying
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
  
  throw new Error('Failed to generate tests after multiple attempts.');
}

/**
 * Helper to clean and parse the JSON string returned by Ollama.
 */
function parseOllamaResponse(rawText: string): TestGenResponse {
  let cleaned = rawText.trim();
  
  // Clean markdown code blocks if the model somehow wrapped the JSON response in them
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```json\s*/, '').replace(/^```\s*/, '').replace(/\s*```$/, '');
  }
  
  cleaned = cleaned.trim();
  
  try {
    const parsed = JSON.parse(cleaned);
    
    // Validate output structure matches expected interface
    if (
      typeof parsed.summary === 'string' &&
      Array.isArray(parsed.testScenarios) &&
      Array.isArray(parsed.negativeCases) &&
      Array.isArray(parsed.edgeCases) &&
      typeof parsed.playwrightTest === 'string'
    ) {
      return parsed as TestGenResponse;
    }
    
    // Partially valid: try to map missing parts
    return {
      summary: parsed.summary || 'Summary could not be generated.',
      testScenarios: Array.isArray(parsed.testScenarios) ? parsed.testScenarios : [],
      negativeCases: Array.isArray(parsed.negativeCases) ? parsed.negativeCases : [],
      edgeCases: Array.isArray(parsed.edgeCases) ? parsed.edgeCases : [],
      playwrightTest: parsed.playwrightTest || '// Code could not be generated'
    };
    
  } catch (parseError: any) {
    console.error('[OllamaService] JSON parse error on raw output:\n', rawText);
    throw new Error(`Ollama response was not valid JSON: ${parseError.message}`);
  }
}
