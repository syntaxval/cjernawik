// Cloudflare Pages runs this for /api/*. Everything else is a static file from site/.
import hall from "../../worker/index.js";
export const onRequest = ({ request, env }) => hall.fetch(request, env);
