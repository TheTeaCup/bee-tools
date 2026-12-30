# Why a Wi-Fi-only Bee can report itself as LTE

On a Wi-Fi-only Bee running **9.2.77**, the ODC API classified the camera
as LTE because the device marker contained uppercase `NONE`. The firmware
trims whitespace and checks for lowercase `none` using a case-sensitive
comparison. The trailing newline was harmless. Capitalization changed the result.

I emailed Hivemapper to report this bug.

— Hunter ([@TheTeaCup](https://github.com/TheTeaCup))

## What I verified

I backed up and verified the original `/data/lte_name` file,
then changed only the capitalization on the same camera.

| Observation | Before | After |
| --- | --- | --- |
| Marker in `/data/lte_name` | `NONE` | `none` |
| `isWifiDevice` from `/api/1/info` | `false` | `true` |
| `uploadMode` | `wifi` | `wifi` |
| ODC API startup log | Device is LTE dashcam | Device is WiFi dashcam |

The API flag changed immediately. After a reboot the flag stayed true
and the new startup entry confirmed the Wi-Fi classification. I found
the same comparison in **9.2.79** during firmware review. I haven't
tested that version on hardware or verified later releases.

## Check your Bee without changing it

1. Connect your phone directly to the Bee’s Wi-Fi hotspot and open
   `http://192.168.0.10:5000/api/1/info` in your browser. No home Wi-Fi
   is needed. If both devices use your home network, substitute the camera’s
   IP from your router. Alternatively, search a saved Bee Maps archive for
   `isWifiDevice` in [Bee Tools](https://bee-tools.teacup.workers.dev).
2. Compare `isWifiDevice` with your known hardware model. An LTE-capable
   Bee can legitimately report `false` while using Wi-Fi. The separate
   `uploadMode` field describes the selected transfer method. Neither field
   confirms a successful upload.
3. If you already have authorized shell access, `cat /data/lte_name`
   displays the marker. A missing or unreadable file can also produce
   `false`, so the API flag alone cannot confirm this bug.

If a Wi-Fi-only unit has this mismatch, report the firmware version, marker
and flag to [Bee Maps support](https://beemaps.com/docs/help-and-support/support).
Leave provisioning changes to support. Avoid posting the full API response,
which can contain device identifiers.

## Suggested firmware fix

Recognize the `none` marker regardless of letter case after trimming
whitespace. Test both spellings with and without a trailing newline and
verify that actual modem names still identify LTE-capable hardware.
