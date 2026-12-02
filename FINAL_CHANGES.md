# UniFlow final update

## Included
- Updated app icon and splash artwork using the approved calendar + clock + checkmark direction in a light lavender/purple palette.
- Redesigned Settings as a student profile dashboard.
- Added profile photo selection from device files, plus display name, university and department fields.
- Saved profile image URI and profile details through the existing local settings storage; the Home avatar uses the selected photo.
- Removed the Import Data and Export Data controls from Settings.
- Kept appearance, notification, default reminder time, time format and reset controls.
- Added About UniFlow section with version and GitHub developer credit `rizvy05`.
- Kept safe-area-aware top spacing on all tab screens and bottom scroll clearance; root layout retains `SafeAreaProvider`.

## Validation notes
- ZIP structure and app configuration are checked.
- Full TypeScript/Expo validation and on-device testing could not be completed in this environment because npm dependency installation timed out. Please run `npm install` and `npx tsc --noEmit` locally before building.
