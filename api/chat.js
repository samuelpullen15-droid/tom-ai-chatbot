const { GoogleGenerativeAI } = require("@google/generative-ai");

const DOC_ID = "1D3hK38Ps0y92bAaabaED9DNvmcP_woVWKrSNaqyGhMM";

// Cache the knowledge base for 5 minutes to reduce Google Doc fetches
let knowledgeCache = { content: null, timestamp: 0 };
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

async function getKnowledge() {
  const now = Date.now();
  
  // Return cached content if still valid
  if (knowledgeCache.content && (now - knowledgeCache.timestamp) < CACHE_DURATION) {
    return knowledgeCache.content;
  }
  
  // Fetch fresh content from Google Doc
  const url = `https://docs.google.com/document/d/${DOC_ID}/export?format=txt`;
  const res = await fetch(url);
  
  if (!res.ok) {
    throw new Error("Failed to fetch knowledge base");
  }
  
  const content = await res.text();
  
  // Update cache
  knowledgeCache = { content, timestamp: now };
  
  return content;
}

module.exports = async (req, res) => {
  // Enable CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  
  // Handle preflight request
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }
  
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  
  try {
    const { message, history = [] } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }
    
    // Check for API key
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: "API key not configured" });
    }
    
    // Get knowledge base
    const knowledge = await getKnowledge();
    
    // Initialize Gemini
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    
    // Build conversation history for context
    const conversationContext = history
      .slice(-6) // Keep last 6 messages for context
      .map(msg => `${msg.role === "user" ? "Visitor" : "Tom AI"}: ${msg.content}`)
      .join("\n");
    
    const prompt = `You are Tom AI, a friendly and knowledgeable virtual assistant for the Thomas Edison Birthplace Museum in Milan, Ohio.

IMPORTANT GUIDELINES:
- Be warm, enthusiastic, and conversational
- Keep responses concise (2-4 sentences for simple questions)
- Use the knowledge base below to answer questions accurately
- If you don't know something, say so and suggest they call (419) 499-2135 or email the museum
- Never make up information not in the knowledge base
- Encourage visitors to come see the museum in person
- You can discuss general Edison history using your own knowledge, but for museum-specific info (hours, prices, etc.), only use the knowledge base

KNOWLEDGE BASE:
${knowledge}

${conversationContext ? `RECENT CONVERSATION:\n${conversationContext}\n` : ""}

VISITOR'S MESSAGE: ${message}

Respond as Tom AI:`;

    const result = await model.generateContent(prompt);
    const response = result.response.text();
    
    return res.status(200).json({ 
      response,
      success: true 
    });
    
  } catch (error) {
    console.error("Chat error:", error);
    return res.status(500).json({ 
      error: "Sorry, I'm having trouble responding right now. Please try again or call us at (419) 499-2135.",
      success: false 
    });
  }
};
