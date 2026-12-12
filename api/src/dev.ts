// Local / long-running server entry. Vercel uses the default export in index.ts.
import app from "./index";

app.listen(Number(process.env.PORT ?? 4000));
console.log(`API listening on http://localhost:${app.server?.port}`);
