# Retired script: fix_kaleido_kpi.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

const kpiBand = `
      {/* 6. GRADIENT KPI BAND */}
      <section className="py-20 bg-gradient-to-r from-blue-600 via-purple-600 via-pink-500 to-orange-500 text-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 text-center">
            {HOME_CONTENT.kpi.map((kpi, i) => (
              <div key={i} className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20 transform md:-translate-y-6">
                <div className="text-5xl md:text-6xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-br from-white to-white/70 mb-4">{kpi.value}</div>
                <div className="text-lg font-medium text-white/90">{kpi.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
`;

let kaleido = fs.readFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', 'utf8');

kaleido = kaleido.replace(
  /\{\/\* EVERYTHING YOU NEED \*\/\}/,
  kpiBand + '\n      {/* EVERYTHING YOU NEED */}'
);

fs.writeFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', kaleido);
