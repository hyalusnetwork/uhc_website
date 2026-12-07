const fs=require('node:fs');
const source='../Reference Content/Minecraft Wiki_files/load(3).php';
const css=fs.readFileSync(source,'utf8');
const declarations=selector=>{
 const start=css.indexOf(selector+'{');
 if(start<0)throw Error('Missing Wiki selector: '+selector);
 return css.slice(start+selector.length+1,css.indexOf('}',start));
};
// Keep the Wiki dropdown layout while using the site's original palette and trim.
const palette=value=>value.replace(/#(?:6a6b6c|7c7c7d|464747|5a5b5c|6d6d6e|313233|48494a)\b/g,color=>({
 '#6a6b6c':'var(--wiki-nav-highlight)', '#7c7c7d':'var(--wiki-nav-highlight)',
 '#464747':'var(--wiki-nav-shadow)', '#5a5b5c':'var(--wiki-nav-shadow)',
 '#6d6d6e':'var(--wiki-nav-highlight)', '#313233':'var(--wiki-nav-base)',
 '#48494a':'var(--wiki-nav-face)'
}[color]));
const trimHeader=value=>palette(value).replace(/background:[^;]+;/,'background:var(--wiki-nav-face);');
const open=trimHeader(declarations('div#mw-panel nav.vector-menu-portal h3')).replace('background-color:var(--wiki-nav-base)','background-color:var(--wiki-nav-face)');
const closed=trimHeader(declarations('div#mw-panel nav.vector-menu-portal.collapsed h3'));
fs.writeFileSync('dist/wiki-sidebar.css',`/* Extracted from the supplied Minecraft Wiki_files/load(3).php.
   Uses the Wiki's dropdown layout, with the site's previous gray/blue palette,
   continuous inset trim and 52px desktop button size.
   Base list typography/spacing comes from load.php. Keep the existing
   accessible disclosure controller and smooth reveal; no MediaWiki scripts run here. */
header.nav nav .nav-section .nav-section-marker{
 display:inline-block;position:relative;flex:none;width:0;height:0;
 background:none;border-style:solid;border-color:#aaa transparent;
 border-width:6px 5px 0;margin-right:-11px;margin-bottom:1px;
 transform:rotate(-90deg)
}
header.nav nav .nav-section.is-open .nav-section-marker{transform:none}
header.nav nav .nav-section .nav-section-label{padding-left:14px;font-weight:bold}
header.nav nav .nav-section .nav-section-clip{
 font:16px "Liberation Sans",Arial,Helvetica,FreeSans,sans-serif
}
header.nav nav .nav-section .wiki-menu-content{background-color:#12161b;border:2px solid #353d48;margin:0;padding:0}
header.nav nav .nav-section .nav-section-links{
 display:block;list-style:none;margin:0;padding:.3em .5em;
 border:0;background:none;font:inherit;box-shadow:none
}
header.nav nav .nav-section .nav-section-links li{
 margin:0;padding:.25em 0;font-size:.75em;line-height:1.125em
}
header.nav nav .nav-section .nav-section-links a{
 display:inline;position:static;isolation:auto;
 width:auto;min-height:0;height:auto;margin:0;padding:0;
 border:0;background:none;box-shadow:none;color:#c8cbd1;
 font:inherit;letter-spacing:normal;text-decoration:none;transform:none
}
header.nav nav .nav-section .nav-section-links a::before,
header.nav nav .nav-section .nav-section-links a::after{content:none}
header.nav nav .nav-section .nav-section-links a:is(:hover,:focus){color:#fff;text-decoration:underline}
header.nav nav .nav-section .nav-section-links a[aria-current="page"]{color:#dbe8ff;font-weight:bold}
@media(min-width:1100px){
 header.nav nav .nav-section{
  --wiki-nav-face:#484b51;--wiki-nav-trim:#ffffff38;--wiki-nav-base:#24272d;
  background-color:#24272d;border:2px solid #17191d;
  font:16px "Liberation Sans",Arial,Helvetica,FreeSans,sans-serif
 }
 header.nav nav .nav-section .nav-section-toggle{
  display:block;width:100%;min-height:0;height:auto;margin:0;
  border:0;border-radius:0;text-align:left;gap:0;
  font:14px "Liberation Sans",Arial,Helvetica,FreeSans,sans-serif;
  color:#fff;box-shadow:inset 0 0 0 2px var(--wiki-nav-trim);transform:none;transition:none;
  ${closed}
 }
 header.nav nav .nav-section.is-open .nav-section-toggle{${open}}
 header.nav nav .nav-section .nav-section-toggle{height:48px}
 header.nav nav .nav-section:has(.nav-section-toggle.active){
  --wiki-nav-face:#425e80;--wiki-nav-trim:#adcfff70;
  --wiki-nav-base:#24364e;border-color:#192b42
 }
 header.nav nav .nav-section .nav-section-toggle:hover{filter:brightness(1.12)}
 header.nav nav .nav-section .nav-section-toggle::before,
 header.nav nav .nav-section .nav-section-toggle::after{content:none}
 header.nav nav .nav-section .nav-section-reveal{opacity:1;transition:grid-template-rows .28s cubic-bezier(.2,.7,.2,1)}
}
@media(prefers-reduced-motion:reduce){header.nav nav .nav-section .nav-section-reveal{transition:none}}
`);
console.log('Extracted the original Wiki dropdown header styles and adapted the scoped sidebar rules.');
