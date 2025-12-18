# Tom AI Chatbot - Edison Birthplace Museum

A free AI-powered chatbot for the Thomas Edison Birthplace Museum website.

## How It Works

1. **Google Doc** - Your knowledge base (already set up!)
2. **Vercel** - Hosts the backend API (free tier)
3. **Widget** - Chat bubble embedded on your website

When visitors ask questions, the bot fetches your Google Doc and uses Gemini AI to generate friendly, accurate responses.

---

## Setup Instructions

### Step 1: Get a Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the key (starts with `AIza...`)

### Step 2: Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) and sign up (free) with GitHub
2. Install Vercel CLI: `npm install -g vercel`
3. Open terminal in this project folder
4. Run: `vercel login`
5. Run: `vercel`
6. Follow the prompts (accept defaults)
7. After deployment, run: `vercel env add GEMINI_API_KEY`
8. Paste your Gemini API key when prompted
9. Run: `vercel --prod` to redeploy with the key

Your API is now live at something like: `https://tom-ai-chatbot.vercel.app`

### Step 3: Add Widget to Your Website

1. Open `widget.html`
2. Find this line near the bottom:
   ```javascript
   const API_URL = "YOUR_VERCEL_URL/api/chat";
   ```
3. Replace `YOUR_VERCEL_URL` with your actual Vercel URL:
   ```javascript
   const API_URL = "https://tom-ai-chatbot.vercel.app/api/chat";
   ```

4. **For Wix:**
   - Go to your Wix editor
   - Add an "Embed HTML" element
   - Paste the entire contents of `widget.html`
   - Position it (it will float in bottom-right corner)
   - Publish your site

5. **For regular HTML:**
   - Paste the widget code before `</body>` in your HTML

---

## Updating the Knowledge Base

Just edit your Google Doc! Changes appear within 5 minutes.

**Google Doc:** https://docs.google.com/document/d/1D3hK38Ps0y92bAaabaED9DNvmcP_woVWKrSNaqyGhMM/edit

---

## Costs

- **Gemini API:** Free tier = 15 requests/minute, 1M tokens/day
- **Vercel:** Free tier = 100GB bandwidth/month
- **Google Docs:** Free

For a museum website, you'll likely never exceed free tiers.

---

## Troubleshooting

**Bot not responding?**
- Check that your Gemini API key is set in Vercel
- Make sure the Google Doc is shared as "Anyone with the link can view"

**Widget not appearing?**
- Check browser console for errors
- Make sure the API_URL is correct

**Need help?**
- Check Vercel logs: `vercel logs`

---

## Files

- `api/chat.js` - Backend API that talks to Gemini
- `widget.html` - Chat widget to embed on your site
- `package.json` - Dependencies
- `vercel.json` - Vercel configuration
