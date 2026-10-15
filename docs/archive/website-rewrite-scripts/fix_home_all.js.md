# Retired script: fix_home_all.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

// We don't have to manually replace string by string. We can just use standard `Home.tsx` and copy it, then modify the layout.
// Actually, earlier I completely redesigned HomeKaleido and HomeHuman. I don't want to lose those redesigns.
// I will just replace the text in HomeKaleido and HomeHuman with the actual text.
