# AI Mock Interview Coach

**[Interactive sample](https://rushi-3333.github.io/Rushi-Protfolio/demos/interview/)** · Practice three interview questions with local feedback. The hosted sample uses rules and keeps answers in the page. The full app uses the server routes in `api/` and needs Ollama or Gemini for generated feedback.

A React app for candidates who want to review their résumé and practice before an interview.

## Explore the app

1. Check résumé compatibility in the ATS analyzer at `/ats`.
2. Set up a practice session at `/setup` and review your résumé at `/review`.
3. Practice at `/interview`, then revisit your feedback and session report at `/feedback` and `/report`.

The [route map](src/App.jsx) shows how the screens fit together.

## Run the frontend

With Node.js and npm installed, run these commands from the repository root.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. AI features may require additional service configuration.

Run `npm run lint` to check the code and `npm run build` to create a production build.


## Live deployment

Build from the root with Vite. Vercel serves the React routes and the Node handlers under /api. Add GEMINI_API_KEY as a private server environment variable and redeploy. The optional GEMINI_MODEL setting overrides the default. GET /api/health checks configuration only. Interview history uses this browser's local storage. Do not put the model key in a VITE_ variable. The document upload limit is 3 MB before Base64 encoding.
