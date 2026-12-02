# UniFlow UI improvements

- Added a root SafeAreaProvider and top safe-area spacing to all five tab screens so content starts below the status bar/notch.
- Kept scroll content clear of the bottom system/navigation area and retained safe-area-aware floating action buttons.
- Increased routine course card spacing and typography; long course/module names can wrap instead of being squeezed.
- Renamed the profile section to Student Profile and clarified the Student name field.
- Synced profile inputs with asynchronously loaded/imported settings so a student's saved name appears reliably on Home.

To test on a phone, run `npm install` and then `npx expo start -c` from the extracted project folder. Check on both a phone with a notch and one without if possible.
