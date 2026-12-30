# Inside the Bee · Keem Bay and the recording pipeline

The SSH prompt on the tested Bee says `keembay` because that is the Linux
hostname in firmware 9.2.77. Keem Bay is also an Intel code name. Intel lists
the [Movidius 3700VC vision processing unit](https://www.intel.com/content/www/us/en/products/sku/230545/gen-3-intel-movidius-3700vc-vpu/specifications.html)
under that name. A hostname alone cannot identify the exact chip or board
revision. A vision processing unit (VPU) can run vision workloads separately
from the CPU that runs the operating system and network services.

## What was running

The tested camera reported four available CPU cores, roughly 3.5 GiB of
usable RAM and a 59.2 GiB eMMC device. The image identifies itself as
**meta-intel-ese Reference Distro 1.0**, codename Dunfell. Its build ID
matched the installed Mender release. The system uses systemd to supervise
services. The live process list included a DepthAI device process, Python,
Redis and a data logger.

| Component | Evidence and role |
| --- | --- |
| Map AI | Its service requires Redis and ODC API. Its launcher coordinates the DepthAI gate. The image also contains OpenVINO and stereo model files. Installed files alone don't identify which models ran for a given clip. |
| VPU monitor | The firmware includes a service for feeding VPU metrics to collectd. CPU usage in top alone cannot tell you accelerator utilization. |
| Video processor | The running Python service handles recording work. Its USB component copies eligible clips into session directories on a mounted drive. |
| Folder purger | The running service monitors two separate limits. Logs showed 30 GB for internal video and 8 GB for unprocessed mapping data. USB cleanup follows separate rules. |
| ODC API | A Node.js service exposes the recording index and serves MP4s from internal storage. The [library](../library/README.md) reads these over Wi-Fi. |
| Mender | The device has paired boot and root partitions, with persistent data on a separate partition. The Mender daemon was running. Its authorization retries alone don't tell us whether app-based updates work. |

## Why the distinction matters

A clip can play locally without a USB drive. An internal MP4 count cannot
tell you how many mapping images are waiting for upload. Likewise, a full
USB drive and free space on the internal data partition can coexist.
The USB processor in the inspected image protects the current session
during cleanup. Whether that caused any particular recording failure
requires logs from the time of the failure.

## Check your own unit

These optional commands display hardware and service details for owners
who already have shell access. Some builds may lack the device tree files.

```sh
cat /etc/os-release
nproc
tr '\0' '\n' < /proc/device-tree/model
tr '\0' '\n' < /proc/device-tree/compatible
systemctl is-active map-ai video-processor odc-api redis rm_vpu_daemon
```

The service states are printed in the order requested. Review identifiers
before sharing any output. No firmware, extracted source or recordings are
included here.
