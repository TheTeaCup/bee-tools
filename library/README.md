# Bee Tools video library

Browse internal MP4 recordings by date and time. Choose a clip to play it,
use **Earlier** or **Later** to move through a day, or turn on automatic
playback to continue through the selected day. **Save clip** downloads the
selected file. Times use the browser's time zone. Refresh reloads the list
and stops playback. Save important footage before the Bee deletes older clips.

## Start on a computer

1. Install [Node.js 22 or newer](https://nodejs.org/). No npm packages are required.
2. Connect to a network that can reach your own Bee. Find its IPv4 address
   in your router. Confirm that `http://BEE_IP:5000/api/1/info` opens on
   the computer after substituting that address.
3. From the root of the extracted Bee Tools repository, run the command
   below with your Bee's address. These addresses are examples.

```sh
node library/server.mjs 192.168.50.10
```

Open [the player](http://127.0.0.1:8789/) on that computer. Leave the terminal
running. Press Ctrl+C to stop. Restart the command after a computer restart.

## Watch on a phone

On a trusted private network, optionally add the **computer's LAN IPv4**
as a second argument. Choose the interface reachable by your phone.

```sh
node library/server.mjs 192.168.50.10 192.168.50.20
```

Open the second URL printed by the server on the phone, including its
random path and trailing slash. The computer must stay awake. Anyone who
can reach that address and has the link can view and save clips while the
server runs. Stop the process to revoke the link. Restarting creates a new
one. LAN sharing uses unencrypted HTTP. Avoid public Wi-Fi, public firewall
rules and port forwarding. A guest network may block device-to-device access.

## How it works

The hosted log analyzer cannot read the camera index across browser origins
on the tested Bee. This companion serves the player locally, fetches the
[index](../docs/bee-network.md) and streams only indexed MP4 filenames from
the configured camera on port 5000. It forwards byte ranges for seeking.
It doesn't save clips on the server, contact Cloudflare or need SSH.
Only the local computer listener starts by default.

Firmware 9.2.77 was tested. Some session filenames lack a usable timestamp,
so they appear under **Unknown date** if the camera includes them. The camera
can omit clips from the index. Empty, expired or unsupported clips may fail
to play. Try another clip, refresh or save the file for a local media player.
The list covers internal recordings, not the contents of an attached USB drive.
