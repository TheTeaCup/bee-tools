# Run or deploy Bee Tools

The [log analyzer](README.md) and hardware explorer are static files in
`web/`. There is no build step or server-side log parser. The
[local video library](library/README.md) runs separately on a computer
that can reach the camera. Keep it on your private network.

## Preview locally

Install Node.js 22 or newer with npm, clone your fork or extract the repository
ZIP, and open a terminal in the repository root. No Cloudflare credentials
are needed for local preview.

```sh
node --test tests/logs.test.cjs
npx --yes wrangler@4.177.0 dev
```

Open the local URL printed by Wrangler and choose **Try sample report**.
Check that the evidence links work and the hardware explorer opens. Stop
the preview with Ctrl+C. The first npx run needs internet access to fetch
Wrangler.

## Self-host on a static server

1. Publish **only the contents of `web/`** as your site root, with
   `index.html` as the default document. Keep the `umd/` subdirectory and
   the bundled license. The navigation assumes a root deployment.
2. Serve JavaScript and CSS with their correct MIME types. If your host
   ignores [`_headers`](web/_headers), apply those response headers through
   its configuration. The analyzer uses no third-party scripts or network
   requests while reading logs.
3. Check `/` and `/hardware.html`. Hosts without clean URL support can
   map `/hardware` to `/hardware.html` for shared links.
4. Check the GitHub links in the pages if you want them to point to your
   fork. The default links point to the upstream project.

Never publish the whole repository directory or rely on ignore files to
hide local data. Keep archives, firmware images and extracted files outside
`web/`. [`.assetsignore`](web/.assetsignore) applies to Wrangler.

## Deploy to Cloudflare Workers

The static asset directory and Worker name are set in
[`wrangler.jsonc`](wrangler.jsonc). Choose a unique name in your account
before deploying. Reusing a name can replace an existing Worker.

### Manual deployment

From the repository root, sign in to the intended Cloudflare account and
check the dry run before publishing.

```sh
npx --yes wrangler@4.177.0 login
npx --yes wrangler@4.177.0 deploy --dry-run
npx --yes wrangler@4.177.0 deploy
```

Use the URL printed by Wrangler. For a manual-only fork, disable the
**Deploy Bee Tools** workflow in the fork's Actions tab.

### Automatic deployment from a fork

1. Fork the repository, change the Worker name, and enable GitHub Actions
   in the fork if needed. Review the [workflow](.github/workflows/deploy.yml)
   before giving it credentials.
2. Under **Settings → Secrets and variables → Actions → Secrets**, add two
   repository secrets. Use your own Cloudflare account ID for
   `CLOUDFLARE_ACCOUNT_ID` and a token scoped to deploying Workers in that
   account for `CLOUDFLARE_API_TOKEN`. See [Cloudflare’s GitHub Actions
   guide](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/).
   Never commit either value.
3. Go to **Actions → Deploy Bee Tools → Run workflow**, select `main` and
   run it. Future pushes to `main` trigger the same workflow. The deploy job
   only runs on `main`. If you use another branch, update both the push
   branch filter and the job's `github.ref` condition.
4. Open the deployed URL from the deployment logs. Verify the sample report
   and hardware explorer. To pause deployment, disable the workflow.

## Maintaining a deployment

The **Update Bee firmware catalog** workflow refreshes the optional catalog
every 12 hours and can also be started from the Actions tab. It fetches package
metadata and commits `web/builds.js` only when the catalog changes; that update
then dispatches the deployment workflow. To refresh the catalog locally, run
`./refresh-builds.ps1` in PowerShell from the repository root and review the
diff in `web/builds.js`. Hosting the site does not require downloading camera
firmware.

The deployment workflow runs the parser regression tests, checks JavaScript
syntax, rejects symlinks and unexpected public files, and performs a Wrangler
dry run before deployment. Review any new public asset before updating the
allowlist. Keep the Wrangler version in these examples aligned with the workflow.
