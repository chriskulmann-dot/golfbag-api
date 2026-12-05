export default {
  async fetch(request, env) {
    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Content-Type": "application/json"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers });
    }

    const reply = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status, headers
      });

    if (request.method !== "GET") {
      return reply({ error: "Method not allowed" }, 405);
    }

    const url = new URL(request.url);
    const query = url.searchParams.get("q");
    const id = url.searchParams.get("id");

    if (!query && !id) {
      return reply({ status: "Online" });
    }

    if (!env.MY_RATE_LIMITER || !env.GOLF_API_KEY) {
      return reply({ error: "Configuration missing" }, 503);
    }

    const ip = request.headers.get("CF-Connecting-IP") || "unknown";

    const { success } = await env.MY_RATE_LIMITER.limit({
      key: ip
    });

    if (!success) {
      return reply({ error: "Too many requests" }, 429);
    }

    const base = "https://api.golfcourseapi.com/v1/";

    const endpoint = id
      ? base + "courses/" + encodeURIComponent(id)
      : base + "search?search_query=" + encodeURIComponent(query);

    try {
      const result = await fetch(endpoint, {
        headers: {
          Authorization: "Bearer " + env.GOLF_API_KEY
        }
      });

      return reply(await result.json(), result.status);
    } catch {
      return reply({ error: "API unavailable" }, 502);
    }
  }
};
