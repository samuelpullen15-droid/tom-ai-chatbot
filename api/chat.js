const { GoogleGenerativeAI } = require("@google/generative-ai");

const DOC_ID = "1D3hK38Ps0y92bAaabaED9DNvmcP_woVWKrSNaqyGhMM";
const GOOGLE_SHEET_WEBHOOK = "https://script.google.com/macros/s/AKfycbzlvVaykvJpQoAx8xQxcCoyudMOWR8Bf0b6Sk4PQ7qcgmZfj-FjKboQgCwvfuUO-XCT/exec";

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

// Submit contact form to Google Sheets
async function submitContactForm(data) {
  try {
    const response = await fetch(GOOGLE_SHEET_WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    return await response.json();
  } catch (error) {
    console.error("Error submitting to Google Sheets:", error);
    return { success: false, error: error.message };
  }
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
    const { message, history = [], contactForm } = req.body;
    
    // Handle contact form submission
    if (contactForm) {
      const result = await submitContactForm(contactForm);
      return res.status(200).json({ 
        success: result.success,
        response: result.success 
          ? "Thank you! Your message has been sent. A member of our team will get back to you soon!"
          : "Sorry, there was an error sending your message. Please try again or call us at (419) 499-2135."
      });
    }
    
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
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    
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

CONTACT FORM TRIGGER:
If ANY of these conditions are met, you MUST respond with exactly "[CONTACT_FORM]" (and nothing else):
1. The visitor explicitly asks to contact the museum, speak to someone, or talk to a human
2. The visitor asks to book a group tour, school visit, or private event
3. The visitor asks about volunteering
4. The visitor has asked the same question multiple times and seems frustrated
5. You genuinely cannot answer their question and they need staff assistance
6. The visitor wants to report a website issue or give feedback that needs staff attention

Do NOT trigger the contact form for:
- General questions you can answer from the knowledge base
- Questions about Edison's life/inventions
- Basic visiting information (hours, prices, location)

KNOWLEDGE BASE:
${knowledge}

${conversationContext ? `RECENT CONVERSATION:\n${conversationContext}\n` : ""}

VISITOR'S MESSAGE: ${message}

Respond as Tom AI (or respond with exactly "[CONTACT_FORM]" if the contact form should be triggered):`;

    const result = await model.generateContent(prompt);
    const response = result.response.text();
    
    // Check if we should trigger the contact form
    const triggerContactForm = response.includes("[CONTACT_FORM]");
    
    return res.status(200).json({ 
      response: triggerContactForm 
        ? "I'd be happy to connect you with our team! Let me collect a few details so someone can get back to you."
        : response,
      triggerContactForm,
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
