import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Query the LLM with a prompt and stream the response
 * @param {string} prompt - The prompt to send to the LLM
 * @param {object} options - Optional configuration
 * @param {string} options.model - Model to use (default: gpt-4o)
 * @param {number} options.temperature - Temperature (default: 0.7)
 * @returns {AsyncGenerator<string>} - Async generator yielding text chunks
 */
export async function* llmQuery(prompt, options = {}) {
  const { 
    model = 'gpt-5', 
  } = options;
  console.log(prompt)

  const stream = await openai.chat.completions.create({
    model,
    messages: [{ role: 'user', content: prompt }],
    stream: true
  });

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content;
    if (content) {
      yield content;
    }
  }
}

