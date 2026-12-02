# UniFlow - fixes applied in this review

This is a working copy of the uploaded project. The original project on your computer and the GitHub repository were not changed.

## Changes
- Calendar upcoming-event date comparison now uses the device's local date rather than UTC, preventing date shifts near midnight.
- Calendar category filtering now hides class entries while a specific event category is selected.
- Added reusable strict date-key and time validation.
- Added service-level validation for class, event, and reminder dates/times so malformed input is rejected before saving.
- Strengthened backup import validation. It now validates the backup structure, record essentials, and settings before writing; invalid backups are rejected before existing data is replaced.
- Fixed future-dated repeating reminders so their first notification is not scheduled before the chosen start date.

## Important remaining limitation
For a repeating reminder whose first occurrence is in the future, this Expo implementation currently schedules the first occurrence only. The app still needs a reliable follow-up rescheduling mechanism to continue the repeat series after that first alert. This should be tested and completed on a real Android device before depending on recurring alerts.

## Verification
- TypeScript/TSX syntax transpilation: 42 source files checked, 0 syntax diagnostics.
- Full TypeScript type-check: not completed because the available dependency installation is incomplete (`expo/tsconfig.base` and several type packages are missing).
- Expo lint and Android runtime/notification tests: not completed in this environment.
