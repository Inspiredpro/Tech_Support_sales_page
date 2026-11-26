# TechSupport site
- `index.html` : the page (design, pictures, enquiry form and chat widget)
- `api/enquiry.js` : forwards enquiries to Make (env var MAKE_WEBHOOK_URL)
- `api/chat.js` : forwards chat messages to Make (env var CHAT_WEBHOOK_URL), returns the reply
- `vercel.json`, `package.json` : Vercel settings

Add both variables in Vercel (Project Settings > Environment Variables), then redeploy.
The chat scenario in Make must end with a Webhook response returning {"reply": "..."}.
