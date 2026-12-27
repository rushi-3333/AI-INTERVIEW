# AI Mock Interview Coach

[Open AI-INTERVIEW](https://ai-interview-seven-kappa.vercel.app/) · For adults only. Use anonymized inputs. Google may review prompts and responses for training.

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

Use .env.local for local server variables with `npx vercel dev`. Updating this file does not change Vercel. Rotate the Production value in the dashboard and redeploy the selected commit. Use a non-sensitive résumé to verify a newly generated interview and report. No database seed or account is required.
