# Google sign-in

The game uses Google Identity Services and its own server endpoint to verify Google ID tokens. It requests basic sign-in only. Guest and Google saves live in browser storage. First sign-in on a browser copies its guest save into the Google profile.

## Live game

Create a Google Auth Platform OAuth client with application type **Web application** and add `https://eat-a-food-eta.vercel.app` to **Authorized JavaScript origins**. Set its public client ID as `GOOGLE_CLIENT_ID` in the Vercel project's Production environment and deploy. [Google Identity Services setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)

## Local game

Use a development OAuth web client and authorize `http://127.0.0.1:8765` in its **Authorized JavaScript origins**. Put its public client ID in an ignored `.env.local` file in the game directory:

```dotenv
GOOGLE_CLIENT_ID=your-dev-client-id.apps.googleusercontent.com
```

Start the development server with `node scripts/dev.cjs` or `npm run dev`. Open [the local game](http://127.0.0.1:8765/) at the same address each time to keep using the same browser save.
