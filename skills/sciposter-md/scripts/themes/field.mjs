// field: a field-station notebook. Warm paper, forest green, ochre notes,
// soft cards with a tab for each heading. Type: Fraunces, Figtree.

export default {
  id: 'field',
  label: 'Field station',
  mood: 'warm paper, forest green and ochre, soft cards with heading tabs; Fraunces and Figtree',
  fonts: ['Fraunces:opsz,wght@9..144,500;9..144,700', 'Figtree:ital,wght@0,400;0,600;0,700;1,400'],
  qr: '#1c2a20',
  css: `
.theme-field{--paper:#f0ebdc;--ink:#1c2a20;--muted:#4c5a4c;--rule:#cdc6ad;--tint:#f0e2bd;--accent:#1f5137;--on-accent:#f7f3e6;
  --c1:#1f5137;--c2:#cf8a26;--c3:#7da36a;--c4:#8b5a3c;
  --head:"Fraunces",var(--script,"Iowan Old Style"),Georgia,serif;--body:"Figtree",var(--script,"Helvetica Neue"),Arial,sans-serif}
.theme-field::before{content:"";flex:none;height:calc(var(--u)*14);background:repeating-linear-gradient(90deg,var(--accent) 0 calc(var(--u)*46),#cf8a26 0 calc(var(--u)*58))}
.theme-field .p-head{padding-block:calc(var(--u)*30) calc(var(--u)*16)}
.theme-field .p-title{color:var(--accent);font-weight:700;letter-spacing:-.02em;line-height:1.02}
.theme-field .p-sub{font-family:var(--head);font-style:italic}
.theme-field .p-authors{font-weight:700}
.theme-field .p-affs{color:var(--muted)}
.theme-field .p-summary{font-style:italic;font-weight:500;color:var(--ink);background:var(--tint);margin-inline:calc(var(--u)*34);padding-inline:1em;border-radius:calc(var(--u)*8)}
.theme-field .p-cols{gap:calc(var(--u)*18);padding-top:calc(var(--u)*20)}
.theme-field .p-col{gap:1.9em;padding-top:.85em}
.theme-field .sec{position:relative;background:#fbf8ee;border-radius:calc(var(--u)*8);padding:1.7em 1.15em 1.2em;box-shadow:0 calc(var(--u)*.6) 0 var(--rule)}
.theme-field .sec-title{position:absolute;top:-.72em;inset-inline-start:1em;font-size:1.12em;font-weight:700;background:var(--accent);color:var(--on-accent);padding:.26em .85em .32em;border-radius:99em;max-width:calc(100% - 2em)}
.theme-field .sec-body{margin-top:0}
.theme-field .sec-body ul li::before{background:var(--c2)}
.theme-field th{background:none;border-bottom:calc(var(--u)*1) solid var(--accent);color:var(--accent)}
.theme-field .callout{background:var(--tint);border:0;border-radius:calc(var(--u)*6);font-style:italic;font-weight:500;position:relative;padding-inline-start:1.5em}
.theme-field .callout::before{content:"";position:absolute;inset-inline-start:.6em;top:.8em;bottom:.8em;width:.24em;border-radius:1em;background:var(--c2)}
.theme-field .fig img{border-radius:calc(var(--u)*4)}
.theme-field .chart-svg .pt{stroke:#fbf8ee}
.theme-field .p-link{border-top:0;background:var(--accent);color:var(--on-accent);border-radius:calc(var(--u)*8);padding:1em 1.15em}
.theme-field .p-link-label{color:#f0c66b}
.theme-field .p-qr{padding:.3em;border-radius:calc(var(--u)*4)}
.theme-field .p-foot{border-top:0}`,
};
