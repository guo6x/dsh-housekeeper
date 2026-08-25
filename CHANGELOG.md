# Changelog

All notable changes to dsh-housekeeper.

## [0.3.0] - 2026-08-25

### Changed

- Replaced direct cleanup calls with a two-step flow: `housekeeper_plan` reviews paths and returns an expiring, single-use token; `housekeeper_clean` executes only that token.
- The Web GUI now generates a plan before displaying a confirmation action.
- Re-check cleanup roots and the whitelist immediately before deletion; tokens cannot be replayed.
- Write the rules file and configuration atomically through a neighbouring temporary file and rename.
