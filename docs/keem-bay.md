# Inside the Bee · Keem Bay and the recording pipeline

The SSH prompt on the tested Bee says `keembay` because that is the Linux
hostname in firmware 9.2.77. Keem Bay is also an Intel code name. Intel lists
the [Movidius 3700VC vision processing unit](https://www.intel.com/content/www/us/en/products/sku/230545/gen-3-intel-movidius-3700vc-vpu/specifications.html)
under that name. A hostname alone cannot identify the exact chip or board
revision. A vision processing unit (VPU) can run vision workloads separately
from the CPU that runs the operating system and network services.

## [Explore the sensors and models](https://bee-tools.teacup.workers.dev/hardware)

On the Wi-Fi Bee I tested, the Linux device tree reported board
`DR4602C-HM_R0M0E0` and compatibility string `intel,keembay-evm`.
`lscpu` identified four ARM Cortex-A53 cores (700–1400 MHz). All four
reported 1.4 GHz under the performance governor at sampling time.
`uname` reported aarch64 Linux 5.10.32-intel-standard. The device exposed
`/dev/vpumgr0`. These observations identify the platform, while the exact
VPU part number remains unknown.

### Camera inputs

Linux video subdevice names identify the sensors. The 9.2.77 image selector
provides the socket roles and configured input modes.

| Input | Sensor | Mode | Role |
| --- | --- | --- | --- |
| CAM_A | IMX412 | 4K | Color view |
| CAM_B | OV9282 | 800p | Left monochrome view |
| CAM_C | OV9282 | 800p | Right monochrome view |

The two monochrome views support stereo depth estimation. The configuration
doesn't establish the resolution of saved video or whether depth was computed
for a given frame. Linux exposed nine interfaces per pipeline (configuration,
raw input, six processed outputs and raw output), explaining all 27 video nodes.

### Model inventory

The image contained 20 model blobs and 18 JSON definitions in
`/opt/map-ai/models`. Scene embedding has three segments. The six stereo
blobs in `/opt/stereo_blobs/blobs` are counted separately.

| Definition | Bundled version | Examples from metadata |
| --- | ---: | --- |
| ObjectDetectionUS | 7 | Speed signs, stop signs, traffic lights and parking restrictions |
| highlandUs | 12 | Roadwork equipment, low clearance and railroad crossings |
| privacy | 1 | Faces, people, license plates and vehicles |
| laneDetection | 1 | Lane detection inferred from the name |

The [searchable catalog](../web/hardware.js) lists all 18 definitions.
Some descriptions summarize filenames where labels were absent. A version
of zero is the value in the metadata. The model loader compares versions in
`/data/zoo_v2` against the bundled fallback. The tested unit had additional
copies of ObjectDetectionUS, highlandUs and laneDetection there. File presence
alone cannot confirm active versions, successful redaction or upload behavior.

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
| Mender | The device has paired boot and root partitions, with persistent data on a separate partition. The Mender daemon was running. Its authorization retries alone don't establish whether app-based updates work. |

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
lscpu
uname -r
cat /sys/class/video4linux/*/name
ls /opt/map-ai/models /data/zoo_v2
tr '\0' '\n' < /proc/device-tree/model
tr '\0' '\n' < /proc/device-tree/compatible
systemctl is-active map-ai video-processor odc-api redis rm_vpu_daemon
```

The service states are printed in the order requested. Review identifiers
before sharing any output. No firmware, extracted source or recordings are
included here.
