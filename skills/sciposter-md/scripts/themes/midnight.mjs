// midnight: a dark hall poster. Ink-blue ground, raised section cards, amber
// labels in mono. Type: Space Grotesk, IBM Plex Sans, IBM Plex Mono.

export default {
  id: 'midnight',
  label: 'Midnight cards',
  mood: 'ink-blue ground, raised cards, amber mono labels and a cyan second colour',
  fonts: ['Space+Grotesk:wght@500;700', 'IBM+Plex+Sans:ital,wght@0,400;0,600;1,400', 'IBM+Plex+Mono:wght@500'],
  qr: '#0c1220',
  css: `
.theme-midnight{--paper:#0c1220;--ink:#eef2fb;--muted:#a9b4cc;--rule:#2a3653;--tint:#1d2740;--accent:#ffc145;--on-accent:#0c1220;
  --c1:#ffc145;--c2:#58d0e8;--c3:#ff7a90;--c4:#9be37a;
  --head:"Space Grotesk",var(--script,"Helvetica Neue"),Arial,sans-serif;--body:"IBM Plex Sans",var(--script,"Helvetica Neue"),Arial,sans-serif;
  --mono:"IBM Plex Mono",ui-monospace,Menlo,Consolas,monospace;
  background:radial-gradient(120% 60% at 0% 0%,#18233f 0%,#0c1220 60%)}
.theme-midnight .p-head{padding-block:calc(var(--u)*40) calc(var(--u)*22);align-items:flex-end}
.theme-midnight .p-title{letter-spacing:-.03em;line-height:1}
.theme-midnight .p-title::before{content:"";display:block;width:calc(var(--u)*70);height:calc(var(--u)*7);background:var(--accent);margin-bottom:calc(var(--u)*20)}
.theme-midnight .p-authors{color:var(--accent);font-family:var(--head)}
.theme-midnight .p-affs{font-family:var(--mono);font-size:.74em;color:var(--muted)}
.theme-midnight .p-summary{color:var(--paper);background:var(--accent);margin-inline:calc(var(--u)*34);padding-inline:1em;border-radius:calc(var(--u)*5)}
.theme-midnight .p-cols{gap:calc(var(--u)*16);padding-top:calc(var(--u)*18)}
.theme-midnight .p-col{gap:calc(var(--u)*16)}
.theme-midnight .sec{background:#141c30;border:calc(var(--u)*.6) solid var(--rule);border-radius:calc(var(--u)*6);padding:1.05em 1.1em 1.15em}
.theme-midnight .sec-title{font-family:var(--mono);font-size:.86em;font-weight:500;text-transform:uppercase;letter-spacing:.14em;color:var(--accent);display:flex;align-items:center;gap:.7em}
.theme-midnight .sec-title::before{content:"";width:.7em;height:.7em;background:var(--accent);flex:none}
.theme-midnight .sec-body ul li::before{border-radius:0;background:var(--c2)}
.theme-midnight .steps li::before{background:none;border:.1em solid var(--accent);color:var(--accent);border-radius:.3em;font-family:var(--mono);font-weight:500}
.theme-midnight th{background:none;font-family:var(--mono);font-size:.84em;font-weight:500;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)}
.theme-midnight .callout{background:var(--accent);color:var(--on-accent);border:0;border-radius:calc(var(--u)*4)}
.theme-midnight .fig img{border-radius:calc(var(--u)*3);padding:.5em}
.theme-midnight .chart-svg .pt{stroke:#141c30}
.theme-midnight .p-link{border:0;background:var(--tint);border-radius:calc(var(--u)*6);padding:1em 1.1em}
.theme-midnight .p-qr{padding:.3em;border-radius:calc(var(--u)*3)}
.theme-midnight .p-foot{font-family:var(--mono);border-top-color:var(--rule)}`,
};
