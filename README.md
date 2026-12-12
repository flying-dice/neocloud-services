# NeoCloud Services

Services shows the state of the background services an operator approves for this deployment. Search by service name or description, filter by state or automatic start, and open a row to see the available settings. An unreadable service appears with its own error. The No Service Manager screen gives the reason the provider or manager is unavailable. A stale list is labeled until it can refresh.

## Operator configuration

Install the [qualified host provider](https://github.com/flying-dice/neoc/blob/a264252bce240837f90d8659fe4fde220c70957c/spec/neocloud/a7-host/README.md) on the NeoCloud node, bind it to loopback, and configure `services.manager` and `services.allow`. The provider reads systemd on Linux or the Windows Service Control Manager through WSL interop. For SCM use exact service-name spelling, for example `EventLog`. The provider uses its current host identity and permissions. The app offers read-only access to those approved services. Program, arguments and other details absent from the provider response are marked Not Available.

Set these deployment secrets in NeoCloud and load a new app revision.

| Secret | Value |
| --- | --- |
| `PROVIDER_URL` | The configured `http://127.0.0.1:<port>` address. |
| `PROVIDER_TOKEN` | The provider’s 64-character hexadecimal bearer. |

Approve the manifest grants for `neocloud:http`, `neocloud:env`, `@neoc/http` and the app registration URI `kv://apps/registry`. The HTTP grant permits outbound HTTP. The app limits its provider requests to the configured loopback URL and disables redirects.

Open `/apps/services` or `/apps/services/` over HTTPS or loopback. The provider credential stays with the deployment.

## Verification and releases

```sh
python3 -I scripts/check_links.py requirements
python3 -m unittest discover -s tests
npm ci --ignore-scripts --no-audit --no-fund
npm run build
python3 scripts/package_release.py v0.1.0-fleet.1 dist
python3 scripts/package_sealed.py v0.1.0-fleet.1 dist --neoc /path/to/neoc
```

The window is a Svelte 5 app (`src/`) on the Fleet UI Kit pinned in `package.json`; `npm run build` writes the release files to `app/public/`, which is not committed. `npm run dev` serves it with Vite; set `SERVICES_API_ORIGIN` to an installed node to proxy `/api`.

The release workflow builds a source tarball and a sealed Linux archive with the pinned neoc 0.4.0-alpha.2 CLI. Install the archive on a scratch node with the declared permissions before catalog registration. The public `GET /apps/services/api/health` checks app loading.

[Requirements](requirements/index.md) · [Approved OS 27 design and Fleet release scope](requirements/designs/003-neocloud-migration.md)
