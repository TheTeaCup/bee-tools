# Bee network and local API reference

Which hosts appear in a Bee's logs? Can you check uploads or play a clip
on your own network? These observations come from one Wi-Fi-only Bee running
firmware **9.2.77**, its Bee Maps app exports and a review of that firmware.
Other versions, plugins and account settings may produce different results.
This is an independent reference, not an official firewall allowlist.

## URLs found on the camera

The camera's retained recording logs contained these eight hostnames.
Each mention is one HTTP or HTTPS URL in log text. A retry, a repeated log
line or a URL in a response can add a mention without a successful connection.
The logs cover an unspecified period and may include older sessions.

| Host | Mentions | What we know |
| --- | ---: | --- |
| `api.trybeekeeper.ai` | 5,025 | BeeKeeper API hostname. The tally doesn't identify the operation or whether the plugin is currently active. |
| `hivemapper.com` | 1,189 | Firmware uses this host for backend API calls and an internet connectivity check. |
| `beemaps.com` | 66 | Firmware includes plugin checks under `/api/plugins/`. |
| `video-485240561355-us-west-2-an.s3.us-west-2.amazonaws.com` | 24 | Amazon S3 host with “video” in its name. Transfer direction and contents are unknown. |
| `dashcam-firmware.s3.us-west-2.amazonaws.com` | 20 | Firmware references incremental updates under `/beedelta/`. |
| `dashcam-firmware.s3.amazonaws.com` | 19 | Bee Maps logs identify firmware package URLs under `/bee/`. |
| `beekeeper-prod-private.s3.us-west-2.amazonaws.com` | 15 | BeeKeeper-related S3 hostname. The tally doesn't identify the objects or transfer direction. |
| `network-sandbox-user-uploads.s3.us-west-2.amazonaws.com` | 6 | App logs contain signed multipart upload URLs under `/framekm/` for mapping bundles. |

**Do these entries mean the Bee uploaded personal dashcam footage?** The
hostname counts can't answer that. Local clip playback, mapping bundle
uploads and a reference to a video storage host are three separate observations.
Establishing what left the camera would require evidence tying a transfer
to a particular type of file and a successful response.

## Other services and evidence

| Host | Where it appeared | Interpretation |
| --- | --- | --- |
| `gateway.beemaps.com` | Firmware | Gateway proxy URL. No matching URL in the recording-log tally above. |
| `network-machine-learning.s3.us-west-2.amazonaws.com` | Bee Maps app | Signed model URLs. The app log alone doesn't identify the downloader. |
| `53zd0ziupd.execute-api.us-west-2.amazonaws.com` | Bee Maps app | Campaign map tile configuration. Camera contact unconfirmed. |
| `docker.mender.io` | Camera system journal and firmware | The update client attempted authorization, but DNS lookup failed before it could reach the server. |

The camera's resolver listed Cloudflare and Google as fallback DNS providers.
In this session the Wi-Fi interface had no DNS server registered with
systemd-resolved. A lookup used `1.1.1.1` directly. A missing entry in a
router or Pi-hole query log alone doesn't establish that the Bee was offline.

## Check your own camera logs

If you already have authorized shell access, this read-only example prints
only hostname counts. It skips compressed logs, IP literals and local names.
It cannot detect connections that never produced a logged URL.

```sh
python3 - <<'PY'
from collections import Counter
from pathlib import Path
import re

counts = Counter()
pattern = re.compile(r'https?://([a-z0-9.-]+\.[a-z]{2,})(?=[:/?#\s"\x27]|$)', re.I)
for path in Path('/data/recording').glob('*.log*'):
    if not path.is_file() or path.suffix in {'.gz', '.xz', '.bz2', '.zip'}:
        continue
    with path.open(errors='ignore') as log:
        for line in log:
            counts.update(host.lower() for host in pattern.findall(line))
for host, count in counts.most_common():
    print(count, host)
PY
```

Review the results before sharing. Keep raw logs, query strings, signed
links, device IDs, location data and footage private.

## Local status and playback

**From a phone:** Join the Bee’s own Wi-Fi hotspot and stay connected even
if the phone reports no internet. While connected, open
`http://192.168.0.10:5000/api/1/info` in your browser. The Bee normally
uses `192.168.0.10` on its hotspot. You don't need a home network.

**On home Wi-Fi:** Substitute the Bee’s address from your router for
`192.168.0.10`. Use port 5000 and any path below.
Keep port 5000 off the public internet. The test browser could play a clip
without a login prompt, and HTTP traffic is unencrypted.

| GET path | What it returns |
| --- | --- |
| `/api/1/info` | Firmware, upload mode, internet health, GNSS lock and model flag. Wi-Fi mode alone doesn't establish active uploads. |
| `/api/1/wifiClient/status` | Connection state, signal and interface byte counters covering all traffic. |
| `/upload-stats/{unix_seconds}` | Minute buckets from two hours before to ten minutes after the supplied time, plus day and week counters. |
| `/api/1/db/framekm/count` | Unpacked database rows. This is a processing count, not an exact upload backlog. |
| `/api/1/framekm/unprocessed` | Unprocessed bundle and frame counts. |
| `/api/1/recordings/video/query-by-timestamp-ms` | Recording index with file paths and timestamps. Append `/{start_ms}/{end_ms}` to limit the range. |
| `/video/{filename}.mp4` | Local playback. Use the basename of an indexed MP4, including the extension only once. |

**Upload history.** Use Unix seconds for upload stats and milliseconds for
video queries. Deduplicate overlapping minute buckets by timestamp before
summing. The firmware counts mapping bundle and metadata bytes at the
successful commit stage. One 24-hour sample matched the weekly total
exactly. These counters don't measure how many individual images remain.

**Video playback.** On the tested Bee, a recent MP4 returned HTTP 200,
`video/mp4` and byte-range support. The owner confirmed playback. The
index parses the beginning of each filename as a number, so clips with
session-based names can have missing or misleading timestamps. A missing
index entry doesn't prove the footage was deleted.
