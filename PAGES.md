# Climate Atlas releases

PRs into main run tests. Each push to main (including a merge)
runs them again. A separate job checks out the same commit and
uploads only `public/` after success. It serializes releases and
rejects stale heads. No previews, PR artifacts or shared cache.

## Enable once, only when ready for a public site

1. Review all public assets and source licences. In Cloudflare Workers &
   Pages create a **Pages Direct Upload** project on the Free plan.
   Use production branch `main`. For an empty project use
   `./node_modules/.bin/wrangler pages project create NAME --production-branch=main`
   after local authentication. Do not connect Git, add build hooks or
   upload a folder in the dashboard. Confirm the assigned pages.dev URL.
2. Create a custom token limited to that account, **Account → Cloudflare
   Pages → Edit**. This can edit other Pages projects in the account.
   See [Cloudflare Direct Upload](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/).
3. In GitHub Settings → Secrets and variables → Actions, set repository
   secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (32 hex digits).
   Set repository variables `CLOUDFLARE_PAGES_PROJECT` (exact name) and
   `CLOUDFLARE_PAGES_URL` (https://NAME.pages.dev without a trailing slash,
   including any assigned suffix). Keep credentials out of Git and logs.
4. Until configured, the main publish job fails explicitly. The next
   passing main push can make the site public. Check Actions and open the
   production URL. The job compares the homepage and app module with the
   checkout after upload. A failed check can mean a release is already live.

## Roll back

Pause releases by removing the project variable and let any running
upload finish. In Pages → project → Deployments, choose a known good
production deployment and **Rollback to this deployment**. Verify the
URL. Revert the bad change through a tested PR before restoring releases.
For a first release with no previous version, ship a tested fix.

## Local checks

Use Node 24.22.3 and run `npm ci --ignore-scripts`,
`./node_modules/.bin/playwright install chromium --no-shell`, then
`npm test`. Chrome runs serially at desktop and touch widths with all
requests intercepted. These checks do not test live providers or quotas.
Name root unit suites `tests.mjs`, `*-tests.mjs` or `*.test.mjs`.
Review new assets in `ci/static.mjs` before adding them. Only listed
regular files belong in public. Check their contents for private data.
