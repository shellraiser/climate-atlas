# Climate Atlas releases

PRs into main run tests. Each push to main (including a merge)
runs them again. A separate job checks out the same commit and
uploads only `public/` after success. It serializes releases and
rejects stale heads. PR tests have no Cloudflare secrets or deployment
step. There are no PR artifacts or shared cache.

The intended Direct Upload project is `climate-atlas`. Its assigned
address is [Climate Atlas](https://climate-atlas-6cp.pages.dev/).
This link identifies the target and does not confirm a release.
Before merging, check the two repository variables below. A passing
push to main can publish all 19 app files, including the globe image,
coast and hazard grids, city data and sample values. Review the
[credits](README.md#credits-and-reuse) and noncommercial limits first.

## Enable once, only when ready for a public site

1. Review all public assets and source licences. If needed, create a **Pages Direct
   Upload** project on the Free plan. Leave Git disconnected and skip
   build hooks. Choose one way to create the project.

   - **Website only.** In Workers & Pages, choose **Create application**.
     Under Pages, choose **Get started** → **Drag and drop your files**.
     Name the project. If Cloudflare requires an upload, make a fresh
     folder outside the repository containing only a harmless `index.html`
     saying “Coming soon”. Check for hidden files before dropping the
     folder. **Deploy site makes this placeholder public.** Never upload
     the repository, the app or `public/` here. GitHub Actions handles
     the app after tests pass.
   - **Empty project.** With dependencies installed and Wrangler signed in,
     run `./node_modules/.bin/wrangler pages project create NAME --production-branch=main`
     using your chosen name. This uploads no files.

   Keep the exact project name and assigned HTTPS address, including
   any suffix. The production branch must be `main`. Direct Upload has
   no dashboard branch selector. If the branch differs, stop before
   releasing and see [Cloudflare's Direct Upload guide](https://developers.cloudflare.com/pages/get-started/direct-upload/).

2. Create a custom token limited to that account, **Account → Cloudflare
   Pages → Edit**. This can edit other Pages projects in the account.
   See [Cloudflare Direct Upload](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/).
3. In GitHub Settings → Secrets and variables → Actions, set repository
   secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (32 hex digits).
   Set repository variables `CLOUDFLARE_PAGES_PROJECT` to `climate-atlas` and
   `CLOUDFLARE_PAGES_URL` to the exact assigned HTTPS address above without
   the trailing slash. The upload step checks the project's subdomain,
   production branch and absence of a Git source against Cloudflare.
   Keep credentials out of Git and logs.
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
