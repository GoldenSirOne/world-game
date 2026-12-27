# World Game

A Swedish geography game: click the requested country on an interactive world map, complete all 202 prompts, and compare your score on the all-time top 10.

## Run locally
1. Install Node.js 20+.
2. Run `npm install`.
3. Run `npm test` to validate the 202-country dataset.
4. Run `npm run dev`.

## Enable the permanent global leaderboard
The game works without a Supabase project, but the shared top 10 requires Supabase.

1. Create a Supabase project.
2. Run the SQL in `supabase/schema.sql` in the Supabase SQL Editor.
3. Create a `.env` file based on `.env.example` and add the project URL and anon/public key.
4. Restart the Vite dev server.

The browser uses only the Supabase anon key; never put a service-role key in frontend code.

## Country list and map
The quiz uses the 193 UN member states plus Vatican City, Palestine, Taiwan, Kosovo, Western Sahara, Cook Islands, Niue, Greenland and Faroe Islands. The map geometry is loaded from World Atlas at runtime. Some very small territories may be difficult to click at the default zoom; zoom in to select them.

## Deploy to Vercel
1. Import this GitHub repository in Vercel.
2. Keep the framework preset as **Vite**.
3. Set the environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the Vercel project settings.
4. Deploy. Vercel uses `npm run build` and publishes `dist`.

Without the Supabase variables, the game itself still runs, but shared leaderboard scores cannot be read or saved.
