// cobalt: Swiss white and cobalt. A full-width title band, section bars,
// hairline rules between the columns. Type: Geist.

export default {
  id: 'cobalt',
  label: 'Swiss white and cobalt',
  mood: 'a cobalt title band, section bars and hairline column rules; Geist throughout',
  fonts: ['Geist:wght@400;500;600;700;800'],
  qr: '#0b1220',
  css: `
.theme-cobalt{--paper:#fff;--ink:#0b1220;--muted:#3d4658;--rule:#d5d9e2;--tint:#eef1f7;--accent:#0a3fd6;--on-accent:#fff;
  --c1:#0a3fd6;--c2:#7fa2ff;--c3:#0b1220;--c4:#b9c3d6;
  --head:"Geist",var(--script,"Helvetica Neue"),Helvetica,Arial,sans-serif;--body:"Geist",var(--script,"Helvetica Neue"),Helvetica,Arial,sans-serif;
  border:calc(var(--u)*1.6) solid var(--accent)}
.theme-cobalt .p-head{background:var(--accent);color:#fff;padding-block:calc(var(--u)*34) calc(var(--u)*30)}
.theme-cobalt .p-title{font-weight:700;letter-spacing:-.03em;font-size:4.1em}
.theme-cobalt .p-title.t2{font-size:3.3em}.theme-cobalt .p-title.t3{font-size:2.6em}
.theme-cobalt .p-authors{font-weight:500}
.theme-cobalt .p-summary{background:var(--ink);color:#fff}
.theme-cobalt .p-cols{gap:0;padding-inline:calc(var(--u)*23)}
.theme-cobalt .p-col{padding-inline:calc(var(--u)*11)}
.theme-cobalt .p-col+.p-col{border-inline-start:calc(var(--u)*.6) solid var(--rule)}
.theme-cobalt .sec-title{background:var(--accent);color:#fff;padding:.3em .6em .34em;font-weight:600;letter-spacing:-.005em}
.theme-cobalt .sec-body{padding-inline:.3em}
.theme-cobalt th{background:var(--tint)}
.theme-cobalt .callout{color:var(--accent);background:var(--tint)}
.theme-cobalt .p-link{padding-inline:.3em}
.theme-cobalt .p-foot{border-top-color:var(--rule)}`,
};
