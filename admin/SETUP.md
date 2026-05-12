# Admin (`/admin`) — one-time Netlify setup

The admin UI is **Decap CMS**. It lives at `https://altoporto.netlify.app/admin`
and edits content directly in the GitHub repo (which then auto-deploys).

Before the admin is usable, two things need to be enabled in the Netlify
dashboard for this site — five clicks, takes ~2 minutes. Do them once.

## 1. Enable Netlify Identity

1. Open the Netlify dashboard → your `altoporto` site
2. Top menu → **Integrations** (or **Site configuration** depending on UI version)
3. Find **Identity** in the left panel → click **Enable Identity**
4. Once enabled, open **Identity → Settings & usage**
5. Under **Registration**, choose **Invite only** (so randoms cannot sign up)
6. Optional but recommended: under **External providers**, enable **Google** — then you can sign in with your Google account instead of an Identity-specific password

## 2. Enable Git Gateway

This is what lets Identity-authenticated users commit changes to the repo on your behalf.

1. Still in **Identity → Settings & usage** (same page)
2. Scroll to **Services → Git Gateway**
3. Click **Enable Git Gateway**

## 3. Invite yourself (and team)

1. Identity → **Invite users**
2. Enter your email (`arman.armenia@gmail.com`) → Send
3. Check that inbox → click the invitation link
4. The link lands on `altoporto.netlify.app` and asks you to **set a password** (or sign in with Google if you enabled it)
5. After signup, you're redirected to `/admin/` automatically

Repeat step 1 for every team member who should have admin access (e.g. the
restaurant manager). Each gets their own login.

## Daily use

- Go to `https://altoporto.netlify.app/admin/`
- Log in with your email + password (or Google)
- You'll see a **"Site content"** collection → click **"Menu & hours"** to edit
- Make changes → **Save** (top right) → wait ~30 seconds for Netlify to rebuild
- Refresh the public site to see the change

Changes are committed straight to the `main` branch of the GitHub repo. Git
history shows every edit with the user who made it.

## Troubleshooting

- **"Failed to load configuration"** in admin → check `admin/config.yml` is valid YAML
- **Login screen says "site not configured"** → Identity isn't enabled, redo step 1
- **Login works but Save fails with 403** → Git Gateway isn't enabled, redo step 2
- **No invite email received** → check spam; you can also send a new invite from Identity dashboard
