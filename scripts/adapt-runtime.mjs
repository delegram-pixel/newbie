import { createHash } from "node:crypto";

/**
 * Keep the captured layout/motion code and adapt its CMS integration points.
 * Fail loudly if a new capture changes one of the source functions we depend on.
 */
export function adaptRuntime(source) {
  function replace(original, adapted) {
    const first = source.indexOf(original);
    if (first < 0 || source.indexOf(original, first + 1) !== -1) {
      throw new Error("Unrecognized or ambiguous reference code: " + original.slice(0, 70));
    }
    source = source.slice(0, first) + adapted + source.slice(first + original.length);
  }

  // Verify longer compiled handlers by content instead of duplicating them here.
  function replaceSection(start, end, digest, adapted) {
    const first = source.indexOf(start);
    const last = source.indexOf(end, first + start.length);
    const original = source.slice(first, last);
    if (first < 0 || last < 0 || createHash("sha256").update(original).digest("hex") !== digest) {
      throw new Error("Unrecognized reference handler: " + start);
    }
    replace(original, adapted);
  }

  replace(
    'window.addEventListener("load",(function(){d.isDomContentLoaded=!0,d.introIsEntered=!0,d.isBlocksVisible=!0}))',
    'window.sitePreview.onLoad(function(){d.isDomContentLoaded=!0,d.introIsEntered=!0,d.isBlocksVisible=!0})'
  );
  replace('axios.post("/!/newsletter",{email:t.email})', 'window.sitePreview.submitNewsletter(t.email)');
  // The homepage logo strip has no heading or animated copy to add to its timeline.
  replace('u((0,s.Xo)(o.el.value)),[o.logos', 'u((0,s.Xo)(o.el.value)||[]),[o.logos');
  replace('i=(0,c.f)({}).headings,s=(0,l.M)(o.el).visible,d=(0,u.J)',
    'i=(0,c.f)({headingLevel:e.headingLevel}).headings,s=(0,l.M)(o.el).visible,d=(0,u.J)');
  replace(' Thank you for registering. ', ' Demo complete. No email was sent. ');
  replace(',gtag({event:"easteregg",eventCategory:"start",eventAction:"click",eventLabel:"Smiley face"})', '');
  replaceSection(
    '(0,r.wB)((function(){return t.analytics}),(function(e,t){if(!t||e)',
    'document.addEventListener("click",(function(e){var t=e.target.closest("a");"#customise-cookies"',
    '0b506e8e93cbf00e6c54eada4cea9268d629cf9645af27b429ad2df63493ab9c',
    ''
  );

  // Next serves each page as a document. Only the newsletter is a local dialog.
  replaceSection(
    'history.replaceState({state:JSON.parse(JSON.stringify(t.value))}',
    'var d=(0,r.lW)(i,"introIsEntered")',
    '76d239cc6a7d9aa65f3f3432101ef1e6470991a9bc53aadb18a809571cb5f286',
    'window.sitePreview.bindNewsletter(function(link){i.isNewsletterOpen=true;i.newsletterOpener=link});'
  );

  // Opening, cancelling, and reopening may overlap asynchronous timeline callbacks.
  replace('var u=(0,r.KR)(null),d=null;var f,p,h=', 'var u=(0,r.KR)(null),d=null,opening=0;var f,p,h=');
  replace('var n=e.el;t.value="entering";', 'var n=e.el,run=++opening;d=null;u.value=null;t.value="entering";');
  replace('return g().intro()})),(f=s.I', 'if(run===opening&&t.value==="entering")return g().intro()})),(f=s.I');
  replace('case"entering":return{__proto__:h,intro:function(){return t.value="intro",f.play(),f.finished.then((function(){return g().play()}))}}',
    'case"entering":return{__proto__:h,leave:function(){t.value="ending";m.value=false},intro:function(){var run=opening;t.value="intro";f.play();return f.finished.then(function(){if(run===opening&&t.value==="intro")return g().play()})}}');
  replace('t.value="playing",o.video.value.play(),i.i(o.video.value',
    't.value="playing",window.sitePreview.playCalm(o.video.value,function(step){d=step;u.value=step},function(){if(t.value==="playing")g().outro()}),i.i(o.video.value');
  replace('t.value="ending",o.video.value.pause(),m.value=!1',
    't.value="ending",window.sitePreview.stopCalm(o.video.value),m.value=!1');
  replace('t.value="outro",i.i(o.video.value', 'var run=opening;t.value="outro",window.sitePreview.stopCalm(o.video.value),i.i(o.video.value');
  replace('return e.then((function(){return m.value=!1})),e}};case"outro"',
    'return e.then(function(){if(run===opening&&t.value==="outro"){t.value="ending";m.value=false}}),e}};case"outro"');
  replace('.value.model.settings.easter_egg.video;', '.value.model.settings.easter_egg?.video??{};');
  replace('onVideoEnded:function(e){g().outro()}', 'onVideoEnded:function(){if(t.value==="playing")g().outro()}');
  replace('i.video.value.$el.play(),h.value=!0', 'window.sitePreview.playOptional(i.video.value?.$el).then(function(played){h.value=played})');

  // Swap the wordmark artwork while keeping the original header's logo refs,
  // viewport breakpoints, hover behaviour and menu/scroll timelines.
  const logo = '(0,r.Lk)("image",{href:"/newbie/logo.webp",x:0,y:-2,width:34,height:34},null,-1)';
  replaceSection(
    '(0,r.Lk)("g",{ref:u.refs.logoFewAnd,class:"-translate-x-[20%]"},',
    ',(0,r.Lk)("g",{ref:u.refs.logoMarque',
    'dbcfa9f255fb77aa517ebbc297319d5a5e5eab8ab02bf24ee1ee938b918a39c1',
    '(0,r.Lk)("g",{ref:u.refs.logoFewAnd},[' + logo + '],512)'
  );
  replaceSection(
    '(0,r.Lk)("g",{ref:u.refs.logoMarque,class:"opacity-0"},',
    '])])),((0,r.uX)(),(0,r.CE)("svg",{ref:u.refs.logoFarWrapper',
    '96dcc145401c03dbfaf75f35c08274e6960d40670866a6500bf9db5f0e8975eb',
    '(0,r.Lk)("g",{ref:u.refs.logoMarque,class:"opacity-0"},[' + logo + '],512)'
  );
  replaceSection(
    't[3]||(t[3]=[(0,r.Lk)("path",{d:"M171.3988427',
    ',2)],512)],512)),t[4]',
    '11b268bd44273b42ac7d4ec8d6118bb82d4c0a795798ad2863d87b057942df8a',
    '[(0,r.Lk)("text",{x:52,y:21,"font-size":17}, "The Newbie Parent",-1)]'
  );
  replace('h-full overflow-visible -translate-x-[20%]",fill:"currentColor"', 'h-full overflow-visible",fill:"currentColor"');
  replace(
    'u.ui.isMenuOpen?"translate-x-[calc(100vw-100%)] sm:translate-x-[calc(100vw-150%)]',
    'u.ui.isMenuOpen?"newbie-name-open translate-x-[calc(100vw-100%)] sm:translate-x-[calc(100vw-150%)]'
  );
  replace('src:"/static/images/logo-black.svg",width:"200",height:"30",alt:"Few and Far"', 'src:"/newbie/logo.webp",width:"34",height:"34",alt:"The Newbie Parent"');
  replace('viewBox:"0 0 200 30",alt:"Few and Far",class:"w-[165px]', 'viewBox:"0 0 200 30",class:"w-[165px]');
  replace('viewBox:"0 0 200 30",alt:"Few and Far",class:"absolute inset-0', 'viewBox:"0 0 200 30",class:"absolute inset-0');
  replace('src:"/static/images/marque.svg",width:"26",height:"26",alt:"Few and Far logo"', 'src:"/newbie/logo.webp",width:"38",height:"38",alt:"The Newbie Parent"');
  replace(' © Few and Far Ltd ', ' © The Newbie Parent CIC ');
  replace('flex gap-[20px] text-[14px] text-brand-white', 'flex flex-wrap gap-[20px] text-[14px] text-brand-white');
  replace(' Digital tips and charity tricks to your inbox ', ' News for parents and caregivers ');

  return source;
}
