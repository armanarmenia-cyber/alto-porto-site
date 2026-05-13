// Netlify Function — receives the admin form, validates a single team password,
// commits an updated data/site.json to GitHub. Netlify auto-redeploys.
//
// Required environment variables (set in Netlify → Site configuration → Environment variables):
//   ADMIN_PASSWORD   single team password the admin page uses
//   GITHUB_TOKEN     a GitHub Personal Access Token with repo scope
//   GITHUB_REPO      e.g. armanarmenia-cyber/alto-porto-site
//   GITHUB_BRANCH    default 'main'
//
// Request body (POST, application/json):
//   { password, probe } — auth probe; if password matches, returns 200
//   { password, menu, hours } — commits menu (+ hours) into data/site.json

const FILE_PATH = "data/site.json";

export default async (req, ctx) => {
  // CORS / preflight
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  }
  if (req.method !== "POST") {
    return json({ error: "POST only" }, 405);
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const adminPw = process.env.ADMIN_PASSWORD;
  if (!adminPw) return json({ error: "Server not configured (ADMIN_PASSWORD missing)" }, 500);

  if (!body.password || body.password !== adminPw) {
    return json({ error: "Wrong password" }, 401);
  }

  // Auth probe: respond 200 if the password matches.
  if (body.probe) return json({ ok: true }, 200);

  // Saving
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO;
  const branch = process.env.GITHUB_BRANCH || "main";
  if (!token || !repo) return json({ error: "Server not configured (GITHUB_TOKEN or GITHUB_REPO missing)" }, 500);

  // Validate input
  if (!body.menu || typeof body.menu !== "object") return json({ error: "menu missing" }, 400);

  const url = `https://api.github.com/repos/${repo}/contents/${encodeURIComponent(FILE_PATH)}`;
  const ghHeaders = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "alto-admin/1.0",
  };

  // 1. Fetch current file (need its sha + current data to merge safely)
  let getRes;
  try {
    getRes = await fetch(`${url}?ref=${branch}`, { headers: ghHeaders });
  } catch (e) {
    return json({ error: "GitHub fetch failed: " + e.message }, 500);
  }
  if (!getRes.ok) {
    const txt = await getRes.text();
    return json({ error: `GitHub GET ${getRes.status}: ${txt.slice(0, 300)}` }, 500);
  }
  const fileInfo = await getRes.json();

  let siteData;
  try {
    const currentText = atob(fileInfo.content.replace(/\n/g, ""));
    // atob returns bytes-as-chars; decode UTF-8 properly
    const bytes = Uint8Array.from(currentText, c => c.charCodeAt(0));
    siteData = JSON.parse(new TextDecoder("utf-8").decode(bytes));
  } catch (e) {
    return json({ error: "Could not parse current site.json: " + e.message }, 500);
  }

  // 2. Apply updates
  siteData.menu = body.menu;
  if (body.hours && typeof body.hours === "object") {
    siteData.hours = siteData.hours || {};
    if (typeof body.hours.dinner === "string") siteData.hours.dinner = body.hours.dinner;
    if (typeof body.hours.brunch === "string") siteData.hours.brunch = body.hours.brunch;
  }

  // 3. PUT back
  const newJson = JSON.stringify(siteData, null, 2) + "\n";
  const newBytes = new TextEncoder().encode(newJson);
  let bin = "";
  newBytes.forEach(b => (bin += String.fromCharCode(b)));
  const contentB64 = btoa(bin);

  const stamp = new Date().toISOString().slice(0, 16).replace("T", " ");
  const putRes = await fetch(url, {
    method: "PUT",
    headers: { ...ghHeaders, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: `admin: update site content — ${stamp}`,
      content: contentB64,
      sha: fileInfo.sha,
      branch,
    }),
  });
  if (!putRes.ok) {
    const txt = await putRes.text();
    return json({ error: `GitHub PUT ${putRes.status}: ${txt.slice(0, 400)}` }, 500);
  }

  return json({ ok: true, message: "Saved" }, 200);
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
