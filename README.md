# NeoCloud Services

Services shows the state of the background services an operator approves for this deployment. Search by service name or description, filter by state or automatic start, and open a row to see the available settings. An unreadable service appears with its own error. The No Service Manager screen gives the reason the provider or manager is unavailable. A stale list is labeled until it can refresh.

## Operator configuration

Install the [qualified host provider](https://github.com/flying-dice/neoc/blob/a264252bce240837f90d8659fe4fde220c70957c/spec/neocloud/a7-host/README.md) on the NeoCloud node, bind it to loopback, and configure `services.manager` and `services.allow`. The provider reads systemd on Linux or the Windows Service Control Manager through WSL interop. For SCM use exact service-name spelling, for example `EventLog`. The provider uses its current host identity and permissions. The app offers read-only access to those approved services. Program, arguments and other details absent from the provider response are marked Not Available.

Set these deployment secrets in NeoCloud and load a new app revision.

| Secret | Value |
| --- | --- |
| `ADMIN_TOKEN_SHA256` | SHA-256 of the ASCII application access code, a 64-character hexadecimal string generated from 32 random bytes. |
| `PROVIDER_URL` | The configured `http://127.0.0.1:<port>` address. |
| `PROVIDER_TOKEN` | The provider’s separate 64-character hexadecimal bearer. |

Approve the manifest grants for `neocloud:http`, `neocloud:env`, `@neoc/http`, `@neoc/hash`, `@neoc/hex`, `@neoc/hmac` and the app registration URI `kv://apps/registry`. The HTTP grant permits outbound HTTP. The app limits its provider requests to the configured loopback URL and disables redirects.

Open `/apps/services` or `/apps/services/` over HTTPS or loopback. Enter the application access code. The browser keeps it in page memory until lock, reload or loss of application access. The provider credential stays with the deployment.

## Verification and releases

```sh
python3 -I scripts/check_links.py requirements
python3 -m unittest discover -s tests
npm ci --ignore-scripts --no-audit --no-fund
npm run build
node --check app/public/app.js
node --check app/public/service.js
git diff --exit-code -- app/public/uikit.js app/public/uikit-notices.txt
python3 scripts/package_release.py v0.1.0-fleet.1 dist
python3 scripts/package_sealed.py v0.1.0-fleet.1 dist --neoc /path/to/neoc
```

The release workflow builds a source tarball and a sealed Linux archive with the pinned neoc 0.4.0-alpha.2 CLI. Install the archive on a scratch node with the declared permissions before catalog registration. The public `GET /apps/services/api/health` checks app loading. The list and unit readings require the application access code.

[Requirements](requirements/index.md) · [Approved OS 27 design and Fleet release scope](requirements/designs/003-neocloud-migration.md)
