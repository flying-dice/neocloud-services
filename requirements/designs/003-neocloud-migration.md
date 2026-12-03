---
type: design
---

# Services NeoCloud migration

![Approved Services design on iPhone and iPad](images/approved-os27.png)

This is the Services comparison from the [approved OS 27 design packet](https://github.com/flying-dice/neocloud-apps/blob/bfb6c0c06ed44d9dfe0c6b226ed6769508f802b2/design/2026-12-03-migration-review/README.md). [Product owner approval](https://flying-dice.atlassian.net/browse/NEOC-580)

## Service manager availability

An explicit No Service Manager screen distinguishes a missing provider from a machine with zero services. Registration stays unavailable and the user can retry.

GET /api/services returns 503 with service-provider-unavailable.

## Host dependency

The local NeoCloud node at port 8080 reported no native modules in GET /api/platform and no configured adapters in GET /api/adapters. NeoCloud restricts host capabilities to operator-installed and granted native modules. The current Luau adapter port is for telemetry. [NeoCloud runtime and native modules](https://github.com/flying-dice/neoc/blob/ff2d67937474ae9700c2d4281f2576a8644ac9a5/crates/neocloud/README.md#native-modules)

**Missing functionality.** Enumerating and inspecting services, host state and filters, registration and edits, lifecycle controls, and the read-only agent operation.

**Provider requirements.** An operator-installed and granted provider for the operating system’s service manager. It must report capability per field, enforce the platform’s current identity and permissions, separate management operations from read-only agent access, and register a service in a stopped state. No privilege elevation or shell bridge belongs in the app.

The approved pictures show an operational host. Compare that state at matched iPhone and iPad viewports after the provider is available. The current browser state has separate recovery behavior.

## Framework7 implementation

Use Framework7 9.4.0 in its iOS theme. A Framework7 [Card](https://framework7.io/docs/cards) displays the operator-facing state and [Buttons](https://framework7.io/docs/button) handle retry and disabled registration.

## Verification

A scratch NeoCloud deployment and browser verified the missing-provider state, disabled registration and retry. The test used iPhone and iPad viewport dimensions and checked the API returns 503 rather than a fabricated service list.

## Related

- [Product requirements](../index.md)
- [Applicable story](../stories/012-recover-when-nothing-loads.md)
