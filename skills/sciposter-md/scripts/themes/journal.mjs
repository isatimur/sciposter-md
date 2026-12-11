// journal: a page from a printed journal. Centred serif title, numbered
// small-cap section heads, booktabs tables. Type: Source Serif 4, Source Sans 3.

export default {
  id: 'journal',
  label: 'Journal page',
  mood: 'ivory paper, oxblood rules, a centred serif title and numbered small-cap heads',
  fonts: ['Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,400', 'Source+Sans+3:wght@500;600;700'],
  qr: '#1d1a16',
  css: `
.theme-journal{--paper:#fbf8f0;--ink:#1d1a16;--muted:#544c40;--rule:#cfc6b4;--tint:#f1ebdc;--accent:#7a1f2b;--on-accent:#fbf8f0;
  --c1:#7a1f2b;--c2:#2f4b5c;--c3:#b8862f;--c4:#8a8372;
  --head:"Source Serif 4",var(--script,"Iowan Old Style"),Georgia,serif;--body:"Source Serif 4",var(--script,"Iowan Old Style"),Georgia,serif;
  --label:"Source Sans 3",var(--script,"Helvetica Neue"),Arial,sans-serif;counter-reset:sec}
.theme-journal .p-head{text-align:center;padding-block:calc(var(--u)*40) calc(var(--u)*24);margin-inline:calc(var(--u)*34);padding-inline:0;
  border-top:calc(var(--u)*4) solid var(--accent);border-bottom:calc(var(--u)*.8) solid var(--ink);margin-top:calc(var(--u)*30);position:relative}
.theme-journal .p-head::after{content:"";position:absolute;inset-inline:0;bottom:calc(var(--u)*-3.2);border-bottom:calc(var(--u)*.8) solid var(--ink)}
.theme-journal .p-title{font-weight:600;letter-spacing:-.012em;line-height:1.08}
.theme-journal .p-sub{font-style:italic}
.theme-journal .p-authors{font-family:var(--label);font-weight:600;letter-spacing:.01em}
.theme-journal .p-affs{font-style:italic;color:var(--muted)}
.theme-journal .p-summary{text-align:center;font-style:italic;font-weight:400;color:var(--accent);padding-top:1em;padding-bottom:0}
.theme-journal .p-cols{gap:calc(var(--u)*30);padding-top:calc(var(--u)*32)}
.theme-journal .p-col{line-height:1.42}
.theme-journal .sec{counter-increment:sec}
.theme-journal .sec-title{font-family:var(--label);font-size:1em;font-weight:700;text-transform:uppercase;letter-spacing:.13em;padding-top:.6em;border-top:calc(var(--u)*.8) solid var(--ink);display:flex;gap:.7em;align-items:baseline}
.theme-journal .sec-title::before{content:counter(sec);font-family:var(--head);font-size:1.5em;font-weight:600;letter-spacing:0;color:var(--accent);line-height:1}
.theme-journal .sec-body ul li::before{width:.5em;height:.09em;border-radius:0;top:.72em}
.theme-journal .steps li{padding-inline-start:1.9em}
.theme-journal .steps li::before{background:none;color:var(--accent);font-size:1.35em;font-weight:600;width:auto;height:auto;top:-.14em;display:block;content:counter(step) "."}
.theme-journal .step-name{font-family:var(--label);font-weight:700}
.theme-journal table{border-top:calc(var(--u)*1) solid var(--ink);border-bottom:calc(var(--u)*1) solid var(--ink)}
.theme-journal th{background:none;border-bottom:calc(var(--u)*.6) solid var(--ink);font-family:var(--label)}
.theme-journal td{border-bottom:0}
.theme-journal .callout{background:none;border:0;border-block:calc(var(--u)*.8) solid var(--accent);color:var(--accent);font-style:italic;font-weight:400;font-size:1.3em;text-align:center;padding:.7em .4em}
.theme-journal .fig figcaption{font-style:italic}
.theme-journal .fig-title{font-family:var(--label)}
.theme-journal .chart-svg text{font-family:var(--label)}
.theme-journal .p-link{border-top:calc(var(--u)*.8) solid var(--ink)}
.theme-journal .p-link-label{font-style:italic;font-weight:600}
.theme-journal .p-link-url,.theme-journal .p-link-contact{font-family:var(--label)}
.theme-journal .p-foot{font-family:var(--label);margin-inline:calc(var(--u)*34);padding-inline:0;border-top-color:var(--ink);letter-spacing:.04em}`,
};
