# Bee Tools

[Hardware explorer](https://bee-tools.teacup.workers.dev/hardware) · [Video library](library/README.md) · [Inside the Bee and Keem Bay](docs/keem-bay.md)

[Open Bee Tools](https://bee-tools.teacup.workers.dev) · [Deployment runs](https://github.com/TheTeaCup/bee-tools/actions/workflows/deploy.yml)

An independent browser-based viewer for Bee Maps dashcam archives. Open a
.logs or .zip file to check connectivity, estimate the image backlog, inspect
firmware versions and search events. The sample uses fictional data.

[Bee network and local API reference](docs/bee-network.md) lists hosts seen
in camera and app logs, explains what the evidence shows, and covers local
upload statistics and recording playback.

## Privacy

The browser reads logs in memory using the bundled fflate 0.8.2 library
([license](web/LICENSE)). No server-side parser or upload endpoint is needed.
Use trusted archives only. Keep logs, firmware, credentials and extracted files
outside web/ and Git. Check staged files before pushing to this public repo.

## Local preview

With Node.js and npm installed, run this from the project root.

    npx --yes wrangler@4.177.0 dev

Open the local URL printed by Wrangler. The static site needs no compilation.

## Continuous deployment

[GitHub Actions](.github/workflows/deploy.yml) checks the static file list and
JavaScript syntax, runs a Wrangler dry run and deploys web/ to the existing
bee-tools Worker on every push to main. A manual run on main is also available.

Set these repository secrets under Settings → Secrets and variables → Actions.

- CLOUDFLARE_ACCOUNT_ID holds the target account ID.
- CLOUDFLARE_API_TOKEN holds a scoped Workers deployment token. See
  [Cloudflare’s setup guide](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/).

Review changes to workflow files carefully. New public assets must also be
added to the workflow allowlist. Run ./refresh-builds.ps1 in PowerShell to
update the bundled firmware catalog before committing it.
