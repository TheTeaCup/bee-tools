# Bee Tools

[Open Bee Tools](https://bee-tools.teacup.workers.dev) · [Hardware explorer](https://bee-tools.teacup.workers.dev/hardware) · [Video library](library/README.md) · [Self-host or deploy a fork](DEPLOY.md)

Bee Tools is an independent set of tools for Bee Maps dashcam owners. Check
whether uploads were progressing, investigate connection problems, or watch
recordings on your own network. No account is needed.

## Read a log on your phone or computer

1. Export a log archive from the Bee Maps app and save it to your device.
2. Open [Bee Tools](https://bee-tools.teacup.workers.dev) and choose **Open my logs**.
   Select the original `.logs` or `.zip` file. No renaming or extraction is needed.
3. Review the dashboard. Open **How we got these numbers** to jump to the
   supporting entries, or search **Events**, **Errors** and **Files**.

Don't have an archive handy? **Try sample report** uses fictional data.

### What the numbers mean

- **Wi-Fi uploads** compares daily byte counters in Wi-Fi mode. A recent
  increase suggests data moved. A gap over two minutes can make the result
  unconfirmed. The clock is the latest log entry, so an old export cannot
  tell you what your camera is doing now.
- **Image backlog** uses a reported image count or estimates frames from
  distinct, validated bundles. A partial estimate excludes invalid rows.
  An empty inventory alone doesn't prove there are zero images waiting.
- **Errors** counts tagged events, including retries. Search Events for
  problems logged under other tags.
- **Firmware** compares the installed version with the target recorded by
  the app. A newer package in the catalog may not be offered to your Bee.

Archives are limited to 30 MB. The reader processes up to 200 matching
`.log` and `.txt` files totaling 60 MB uncompressed. It flags files with
invalid UTF-8 and keeps their readable text. Only timestamped entries in
`.log` files become events.

## Explore your camera

| Tool | What you can do |
| --- | --- |
| [Local video library](library/README.md) | Browse internal clips by date, play them in sequence and save a copy. Requires a computer with Node.js and network access to your Bee. Phone access is optional. |
| [Hardware explorer](https://bee-tools.teacup.workers.dev/hardware) | Explore the three camera sensors and search the AI models bundled with firmware 9.2.77. [Hardware notes](docs/keem-bay.md) explain how we verified them. |
| [Network and API reference](docs/bee-network.md) | See which hosts appeared in logs, what the firmware references and what the local status endpoints report. |

## Known issue

**Wi-Fi-only Bee showing up as LTE?** On one Bee running 9.2.77, the ODC
API expected lowercase `none` and read uppercase `NONE`. The Bee still
reported Wi-Fi upload mode. [See the evidence and how to check your Bee](docs/wifi-model.md).

## Privacy

The hosted site serves static files. Cloudflare receives normal page requests.
Your browser opens the log archive in memory using [fflate](web/LICENSE).
The analyzer never uploads your archive or contacts your camera. You can
disconnect from the internet after loading the page to check this yourself.

The video player runs separately on your computer and streams from your
camera over local HTTP. Use a trusted network. Keep raw logs, screenshots
with locations, signed links, device IDs and recordings out of public issues.

## Help improve Bee Tools

[Report an issue](https://github.com/TheTeaCup/bee-tools/issues) with the
affected tool, expected result and what happened. For parser bugs, a few
fictional log lines that reproduce the problem are ideal.

For local development, tests, static hosting or your own Cloudflare Worker,
see [DEPLOY.md](DEPLOY.md).

Bee Tools is a community project unaffiliated with Bee Maps or Hivemapper.
