// Checks who is calling. Every function in api/ starts with this, so nobody
// outside the app can use our model key.
//
// The page sends "Authorization: Bearer <session token>". We ask Supabase
// whether that token belongs to a real signed-in person.
// Returns the user, or null if there is no valid token.

export async function requireUser(req) {
  try {
    const header = req.headers.get("authorization") || "";
    if (!header.startsWith("Bearer ")) return null;
    const token = header.slice(7).trim();
    if (!token) return null;

    const response = await fetch(`${process.env.SUPABASE_URL}/auth/v1/user`, {
      headers: {
        apikey: process.env.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`
      }
    });
    if (!response.ok) return null;
    const user = await response.json();
    return user && user.id ? user : null;
  } catch (err) {
    return null;
  }
}

// The reply every function sends when requireUser gave null.
export function unauthorized() {
  return Response.json({ error: "unauthorized" }, { status: 401 });
}
