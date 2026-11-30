# Package contract

This repository uses the repository root as the installer source root: it holds the manifest `config.yml`, one `CHANGELOG.md`, and the `agent/` payload. Human-facing documentation (`README.md`) and profile-specific design records (`docs/`) also live at the repository root, outside the installed payload; only `agent/` is installed. Pass `--source .` from the repository root — or the GitHub remote source `github:digi4care/omp-profile-teddy` — when listing or installing with the `omp-profile` CLI.

For package creation and change requirements, see the canonical [profile package specification](https://github.com/digi4care/omp-profile-installer/blob/main/omp-profile-example/docs/PROFILE-PACKAGE-SPEC.md).
