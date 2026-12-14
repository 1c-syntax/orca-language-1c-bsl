# Orca language plugin: 1C (BSL)

Syntax highlighting for [Orca](https://github.com/stablyai/orca) for the
1C:Enterprise 8 built-in language (BSL), [OneScript](https://oscript.io/) and
the 1C query language (SDBL).

- 1C (BSL) — `*.bsl`, `*.os`
- 1C (Query) — `*.sdbl`, `*.query`, plus embedded query highlighting inside BSL code

Highlighting works in the editor and in diff views. Comments (`//`), brackets,
auto-closing pairs and region folding (`#Область` / `#КонецОбласти`) follow the
Orca language configuration.

## Install

Requires Orca 1.4.245 or newer.

Open Orca → Plugins → search for **1C (BSL) Syntax**, or visit
<https://www.onorca.dev/plugins/1c-syntax/orca-language-1c-bsl>.

## Grammars

TextMate grammars are synced from
[`1c-syntax/vsc-language-1c-bsl`](https://github.com/1c-syntax/vsc-language-1c-bsl)
(the same grammars that ship in the VS Code extension), see
`scripts/` and the `sync-grammars` workflow. The upstream license is kept in
[`syntaxes/1c-LICENSE.txt`](syntaxes/1c-LICENSE.txt).

## Development

- `node scripts/validate.mjs` — validate the manifest and grammar files (the
  same checks CI runs).
- Update the `version` in `orca-plugin.json` and tag `v<version>` to release;
  the plugin is listed automatically at
  [onorca.dev/plugins](https://www.onorca.dev/plugins).

## License

MIT — see [LICENSE](LICENSE). Grammar files are MIT, see
[syntaxes/1c-LICENSE.txt](syntaxes/1c-LICENSE.txt).
