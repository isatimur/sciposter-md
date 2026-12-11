// press: a broadsheet front page. A black masthead, vermilion strip, heavy
// upper-case heads over a serif text face. Type: Archivo, Newsreader.

export default {
  id: 'press',
  label: 'Broadsheet',
  mood: 'black masthead, vermilion strip, heavy upper-case heads over a serif text face',
  fonts: ['Archivo:wght@500;700;900', 'Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400'],
  qr: '#111',
  css: `
.theme-press{--paper:#fff;--ink:#111;--muted:#444;--rule:#111;--tint:#f1efe9;--accent:#e23a1c;--on-accent:#fff;
  --c1:#111;--c2:#e23a1c;--c3:#9a9a94;--c4:#f0b8ab;
  --head:"Archivo",var(--script,"Helvetica Neue"),Arial,sans-serif;--body:"Newsreader",var(--script,"Iowan Old Style"),Georgia,serif}
.theme-press .p-head{background:#111;color:#fff;padding-block:calc(var(--u)*38) calc(var(--u)*30);border-bottom:calc(var(--u)*12) solid var(--accent)}
.theme-press .p-title{font-weight:900;text-transform:uppercase;letter-spacing:-.025em;line-height:.96}
.theme-press .p-sub{font-family:var(--body);font-style:italic}
.theme-press .p-authors{font-family:var(--head);font-weight:700}
.theme-press .p-affs{font-family:var(--head);font-weight:500;color:#cfcfca}
.theme-press .p-summary{background:var(--accent);color:#fff;font-weight:900;letter-spacing:-.01em}
.theme-press .p-cols{gap:calc(var(--u)*26)}
.theme-press .p-col{font-size:1.04em;line-height:1.36}
.theme-press .sec-title{font-size:1.36em;font-weight:900;text-transform:uppercase;letter-spacing:-.005em;border-top:.26em solid #111;padding-top:.34em}
.theme-press .sec-body ul li::before{border-radius:0;width:.5em;height:.5em;top:.44em}
.theme-press .steps li{padding-inline-start:2.1em}
.theme-press .steps li::before{background:none;color:var(--accent);font-weight:900;font-size:1.9em;width:auto;height:auto;top:-.1em;display:block}
.theme-press table{font-family:var(--head);font-weight:500;font-size:.84em}
.theme-press th{background:#111;color:#fff;border:0}
.theme-press td{border-bottom-width:calc(var(--u)*.4);border-bottom-color:#bbb}
.theme-press .callout{background:#111;color:#fff;border:0;border-inline-start:.5em solid var(--accent);font-weight:700}
.theme-press .fig figcaption{font-family:var(--head);font-weight:500;font-size:.74em}
.theme-press .chart-svg text{font-family:var(--head)}
.theme-press .p-link{border-top:.26em solid #111}
.theme-press .p-link-label{text-transform:uppercase;font-weight:900}
.theme-press .p-link-url,.theme-press .p-link-contact{font-family:var(--head);font-weight:500}
.theme-press .p-foot{font-family:var(--head);font-weight:500;border-top:calc(var(--u)*1.2) solid #111;text-transform:uppercase;letter-spacing:.06em}`,
};
