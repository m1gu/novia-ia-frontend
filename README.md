# Novia IA Frontend (Phase 6)

## Requirements
- Node 18+
- Backend running at `http://localhost:8000` (CORS allows `http://localhost:5173`)
- Frontend environment variables in `.env.local`:
  ```
  VITE_SUPABASE_URL=https://xxxx.supabase.co
  VITE_SUPABASE_ANON_KEY=...
  VITE_API_URL=http://localhost:8000/api
  ```

## Scripts
```bash
cd frontend
npm install
npm run dev    # http://localhost:5173
npm run build
```

## Auth
- Login uses Supabase password auth. Enter your Supabase email/password; the access token is stored in `localStorage` and sent as `Authorization: Bearer <token>` to the backend. If Supabase is unreachable, you can still paste a JWT token directly into the password field as a fallback.
