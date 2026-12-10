---
type: design
---

# Services NeoCloud migration

![Approved Services design on iPhone and iPad](images/approved-os27.png)

This is the Services comparison from the [approved OS 27 design packet](https://github.com/flying-dice/neocloud-apps/blob/bfb6c0c06ed44d9dfe0c6b226ed6769508f802b2/design/2026-12-03-migration-review/README.md). [Product owner approval](https://flying-dice.atlassian.net/browse/NEOC-580)

## Fleet release

The Fleet implementation uses the approved browse, filter and service detail layout with Fleet's pinned UIKit bundle. Its three columns collapse to an overlay filter panel at medium widths and a stack on phones. State text, grouped information and responsive navigation carry over from the design. Refresh and lock are available in the list header.

An operator-installed, authenticated loopback provider returns status for approved systemd units or Windows SCM services using the operator's current identity. Unit errors remain visible beside successful readings. The app reads one unit when opening its details. A missing provider or an unavailable service manager yields a distinct No Service Manager view with the provider's reason and a retry. Only the authenticated browser read surface is in the Fleet release. Service actions, registration, edits, full host enumeration and an agent operation remain outside this release.

The provider supports load and activity status, start mode, description, process ID, and, on Windows, exit code. Settings and Definition values the provider did not report say Not Available. Deployment requires the human access digest and dedicated loopback endpoint and provider bearer credential. The browser keeps its human access key in memory.

The following captures show the approved Windows SCM services on a disposable NeoCloud node running sealed revision `f500957a53278bef`.

| Appearance | iPad | iPhone |
| --- | --- | --- |
| Light | [Service list and inspector](images/services-fleet-ipad-light.png) | [Service list](images/services-fleet-iphone-light.png) |
| Dark | [Service list and inspector](images/services-fleet-ipad-dark.png) | [Service list](images/services-fleet-iphone-dark.png) |

## Related

- [Product requirements](../index.md)
- [Fleet acceptance criteria](../stories/015-inspect-approved-services-in-neocloud.md)
- [Recovery story](../stories/012-recover-when-nothing-loads.md)
