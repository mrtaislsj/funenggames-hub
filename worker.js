export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/login" && request.method === "POST") {
      try {
        const { loginId, password } = await request.json();

        const user = await env.DB.prepare(
          "SELECT login_id, display_name, full_name, class, class_number, role, points FROM users WHERE LOWER(login_id) = LOWER(?) AND password = ?"
        )
          .bind((loginId || "").trim(), (password || "").trim())
          .first();

        if (!user) {
          return Response.json(
            { ok: false, error: "Invalid Login ID or Password." },
            { status: 401 }
          );
        }

        return Response.json({ ok: true, user });
      } catch (err) {
        return Response.json(
          { ok: false, error: "Server error during login." },
          { status: 500 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};