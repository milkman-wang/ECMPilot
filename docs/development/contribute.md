# Contribute

Start with a small, reproducible change. Include the version, affected scenario, expected result and a safe recovery path. Keep credentials and real network identifiers out of public issues and pull requests.

## Choose an issue

[Documentation](https://github.com/nxtrace/ECMPilot/issues/new?template=docs.md) · [Translation](https://github.com/nxtrace/ECMPilot/issues/new?template=translation.md) · [Installation](https://github.com/nxtrace/ECMPilot/issues/new?template=install.md) · [Compatibility](https://github.com/nxtrace/ECMPilot/issues/new?template=compatibility.md) · [Feature](https://github.com/nxtrace/ECMPilot/issues/new?template=feature.md) · [Measurements](https://github.com/nxtrace/ECMPilot/issues/new?template=experiment.md)

Report vulnerabilities [privately](security.md). For measurements include the time span, eligible flows, failures, fallback, paired sample counts and negative outcomes. See [experimental scope](../evaluation/experiment.md).

## Edit one language

English lives in `docs/` and Simplified Chinese in `docs/zh/` at the same relative path. Use plain Markdown and relative links. A single-language contribution can enter review. A release needs both sides reconciled, including commands, limits, compatibility and safety. Keep image descriptions useful without JavaScript.

```sh
npm ci --ignore-scripts
npm run docs:build
npm run docs:check
npm run docs:preview
```

Use Node.js 22.13 or later. The local server binds to loopback. Brand assets · [Light](../public/logo-light.svg) · [Dark](../public/logo-dark.svg) · [Monochrome](../public/logo-mono.svg) · [Social card](../assets/social.png)

[Source contribution guide](../../CONTRIBUTING.md).
