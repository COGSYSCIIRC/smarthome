# Third-Party Notices

The CIIRC Smart Home Showroom Platform builds on third-party software. The
components below are used as **runtime services or development dependencies** —
they are pulled as pinned container images or npm packages and are **not vendored
(their source is not copied) into this repository**. Each remains under its own
license; the copyright and license terms of each project apply to that project.

This file is provided for attribution and does not grant any additional rights.
For the full license text of each component, refer to the respective project.

## Runtime components (container images)

| Component         | Version        | License                           |
| ----------------- | -------------- | --------------------------------- |
| Home Assistant    | 2026.7.2       | Apache-2.0                        |
| Zigbee2MQTT       | 2.12.1         | GPL-3.0                           |
| Eclipse Mosquitto | 2.1.2-alpine   | EPL-2.0 / EDL-1.0 (dual-licensed) |
| Caddy             | 2.11.1-alpine  | Apache-2.0                        |
| Node.js           | 24.16.0-alpine | MIT                               |

## Application & tooling dependencies (npm)

| Component        | License |
| ---------------- | ------- |
| Fastify          | MIT     |
| MQTT.js (`mqtt`) | MIT     |
| Zod              | MIT     |
| Pino             | MIT     |
| Vue              | MIT     |
| VitePress        | MIT     |
| Vitest           | MIT     |

## Notes

- Versions of runtime components are pinned in `versions.env`; no `latest`/
  `stable` tags are used.
- Zigbee2MQTT is licensed under the **GPL-3.0**. It is used as an unmodified
  upstream container image and communicates with the platform only over MQTT; it
  is not linked into or combined with the platform's own source code.
- Eclipse Mosquitto is dual-licensed under the **Eclipse Public License 2.0** and
  the **Eclipse Distribution License 1.0** (BSD-3-Clause).
- This platform's own code is licensed under Apache-2.0 (see `package.json`).
- The lists above cover the principal third-party components. Transitive npm
  dependencies carry their own licenses; consult `package-lock.json` and the
  respective packages for the complete set.
