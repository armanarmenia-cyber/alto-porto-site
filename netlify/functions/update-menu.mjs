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

  // 3. PUT site.json back
  const newJson = JSON.stringify(siteData, null, 2) + "\n";
  const contentB64 = utf8ToBase64(newJson);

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

  // 4. Regenerate llms.txt (plain-text AI-manifest) so crawlers always see fresh data.
  //    Non-blocking: if this fails, site.json update still succeeded.
  try {
    await regenerateLlmsTxt(siteData, repo, branch, ghHeaders, stamp);
  } catch (e) {
    console.warn("llms.txt regen failed:", e.message);
  }

  return json({ ok: true, message: "Saved" }, 200);
};

function utf8ToBase64(text){
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  bytes.forEach(b => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

function buildLlmsTxt(d){
  const lines = [];
  const c = d.contact || {};
  const h = d.hours || {};
  const m = d.menu || {};
  lines.push("# alto porto", "");
  lines.push("> A refined brunch and dinner destination in the heart of Porto. New Classic — contemporary European cuisine with Asian techniques and ~90% Portuguese ingredients.", "");
  lines.push("## Basics", "");
  lines.push("- Name: alto porto");
  lines.push(`- Address: ${c.address_line1 || ""} — ${c.address_line2 || ""}`);
  lines.push(`- Phone: ${c.phone || ""}`);
  lines.push(`- Email: ${c.email || ""}`);
  lines.push(`- Instagram: ${c.instagram_handle || ""} — ${c.instagram_url || ""}`);
  lines.push(`- Google Maps: ${c.maps_url || ""}`);
  lines.push("- Website: https://altoporto.pt/");
  lines.push(`- Online reservations: ${c.booking_url || ""}`);
  lines.push("- Price range: €€€ (dinner avg ~45€, brunch avg ~25€)");
  lines.push("- Currency: EUR");
  lines.push("- Cuisine: European, Portuguese, Asian-influenced");
  lines.push("- Dog-friendly: yes");
  lines.push("- Reservations: recommended");
  lines.push("- Chef: Igor Plakhin", "");
  lines.push("## Hours", "");
  lines.push(`- Dinner: ${h.dinner || ""}`);
  lines.push(`- Brunch: ${h.brunch || ""}`, "");
  lines.push("## How to book", "");
  lines.push(`1. Online — TheFork widget: ${c.booking_url || ""}`);
  lines.push(`2. By phone: ${c.phone || ""}`);
  lines.push(`3. By email: ${c.email || ""} (slower reply)`, "");
  for (const section of ["dinner", "brunch"]){
    if (!m[section]) continue;
    const label = section === "brunch" ? "Menu — weekend brunch" : "Menu — dinner";
    lines.push(`## ${label}`, "");
    for (const g of m[section]){
      const chapter = g.chapter ? ` (${g.chapter})` : "";
      lines.push(`### ${g.title}${chapter}`, "");
      for (const it of (g.items || [])) lines.push(`- ${it.name} — ${it.price}€`);
      lines.push("");
    }
  }
  lines.push("## Wine", "");
  lines.push("Sommelier-curated list — Portuguese estates, careful pours, things you won't find on the shelf.", "");
  lines.push("## About", "");
  lines.push("alto porto is a contemporary restaurant in Porto's Cedofeita neighbourhood, serving brunch and dinner. Chef Igor Plakhin cooks with Portuguese ingredients first, then borrows freely from the world — a brush of bonito, a whisper of miso, the precision of a French sauce. The menu is divided into four chapters: to nibble, to start, to continue, to finish. Simplicity turned into finesse.", "");
  lines.push("## Machine-readable data", "");
  lines.push("- JSON site data: https://altoporto.pt/data/site.json");
  lines.push("- Full Restaurant + Menu schema (JSON-LD) is embedded in the homepage HTML <head>.", "");
  return lines.join("\n");
}

async function regenerateLlmsTxt(data, repo, branch, ghHeaders, stamp){
  const path = "llms.txt";
  const url = `https://api.github.com/repos/${repo}/contents/${encodeURIComponent(path)}`;
  // get current sha (may 404 if file doesn't exist yet)
  let sha = undefined;
  const getRes = await fetch(`${url}?ref=${branch}`, { headers: ghHeaders });
  if (getRes.ok){
    const info = await getRes.json();
    sha = info.sha;
  }
  const body = {
    message: `admin: regenerate llms.txt — ${stamp}`,
    content: utf8ToBase64(buildLlmsTxt(data)),
    branch,
  };
  if (sha) body.sha = sha;
  const putRes = await fetch(url, {
    method: "PUT",
    headers: { ...ghHeaders, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!putRes.ok){
    throw new Error(`PUT llms.txt ${putRes.status}: ${(await putRes.text()).slice(0, 200)}`);
  }
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
