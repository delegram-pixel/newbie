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

  // Give the artwork its own place in the navbar. Only the adjacent name moves.
  const navbarContents = `[
    (0,r.Lk)("img",{src:"/newbie/logo.webp",width:336,height:240,alt:"The Newbie Parent",class:"newbie-navbar-logo"}),
    (0,r.Lk)("span",{ref:u.refs.logoFar,class:"newbie-navbar-name","aria-hidden":"true"},[
      (0,r.Lk)("span",{class:(0,r.C4)({"newbie-name-open":u.ui.isMenuOpen,"newbie-name-hidden":u.isLogoWordsHidden})},"The Newbie Parent",2)
    ],512)`;
  replaceSection(
    '[((0,r.uX)(),(0,r.CE)("svg",s,[(0,r.Lk)("g",a,[(0,r.Lk)("g",{ref:u.refs.logoFewAnd',
    '],2),(0,r.Lk)("nav",{"aria-label":"Quick Links"',
    'b954be342c42f1a6c601d71136e3fc946d7ade0e2ab3bfc45641134e53966ef1',
    navbarContents
  );
  replaceSection(
    '(0,r.wB)(s,(function(e){var t=[[[i.logoFewAnd.value',
    '(0,f.C)({el:i.button',
    'a6fc7fe2b3b4b7277a3544df95cab8416789a9bb77743a628b02644007076d99',
    ''
  );
  replaceSection(
    's={"aria-hidden":"true",viewBox:"0 0 200 30",alt:"Few and Far"',
    'l={class:"h-full rounded-full flex items-center justify-center relative"}',
    '127aff9eadd9e138f4f982886f1ded671290a725272a020518e4028ff7905ef1',
    ''
  );
  replace(
    'logoFewAnd:(0,r.KR)(null),logoFar:(0,r.KR)(null),logoFarWrapper:(0,r.KR)(null),logoMarque:(0,r.KR)(null),',
    'logoFar:(0,r.KR)(null),'
  );
  replace('transform:["translate(-9%)","translate(0)"]', 'transform:["translate(-3%)","translate(0)"]');
  replace('src:"/static/images/marque.svg",width:"26",height:"26",alt:"Few and Far logo"', 'src:"/newbie/logo.webp",width:"140",height:"100",alt:"The Newbie Parent"');
  replace(' © Few and Far Ltd ', ' © The Newbie Parent ');
  replace('flex gap-[20px] text-[14px] text-brand-white', 'flex flex-wrap gap-[20px] text-[14px] text-brand-white');
  replace(' Digital tips and charity tricks to your inbox ', ' News for parents and caregivers ');

  // Header items with `children` open a rich menu; the rest stay plain links.
  const headerNav = `(0,r.pI)(n.navs.header,(function(e,t){
    return e.children&&e.children.length
      ? ((0,r.uX)(),(0,r.CE)("li",{key:t,class:"newbie-nav-dropdown"},[
          (0,r.Lk)("details",null,[
            (0,r.Lk)("summary",null,[
              (0,r.Lk)("span",{class:"newbie-nav-label"},e.copy.text),
              (0,r.Lk)("svg",{class:"newbie-nav-chevron",viewBox:"0 0 12 8","aria-hidden":"true",focusable:"false"},[
                (0,r.Lk)("path",{d:"M1.25 1.75 6 6.5l4.75-4.75",fill:"none",stroke:"currentColor","stroke-width":"1.5","stroke-linecap":"round","stroke-linejoin":"round"})
              ])
            ]),
            (0,r.Lk)("ul",{class:"newbie-menu"},(0,r.pI)(e.children,(function(c,i){
              return (0,r.Lk)("li",{key:i},[
                (0,r.Lk)("a",{href:c.link.href,target:c.link.target||void 0,class:"newbie-menu-item"},[
                  (0,r.Lk)("span",{class:"newbie-menu-icon","aria-hidden":"true"},[
                    (0,r.Lk)("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"1.5","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true",focusable:"false"},
                      c.icon==="flag"
                        ? [
                            (0,r.Lk)("path",{d:"M5 21V4"}),
                            (0,r.Lk)("path",{d:"M5 5h11l-2.5 4L16 13H5"})
                          ]
                        : [(0,r.Lk)("path",{d:"m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"})]
                    )
                  ]),
                  (0,r.Lk)("span",{class:"newbie-menu-copy"},[
                    (0,r.Lk)("span",{class:"newbie-menu-title"},c.copy.text),
                    (0,r.Lk)("span",{class:"newbie-menu-desc"},c.description||"")
                  ]),
                  (0,r.Lk)("svg",{class:"newbie-menu-arrow",viewBox:"0 0 20 20","aria-hidden":"true",focusable:"false"},[
                    (0,r.Lk)("path",{d:"M4 10h11m0 0-4.25-4.25M15 10l-4.25 4.25",fill:"none",stroke:"currentColor","stroke-width":"1.5","stroke-linecap":"round","stroke-linejoin":"round"})
                  ])
                ])
              ])
            })))
          ])
        ]))
      : ((0,r.uX)(),(0,r.CE)("li",{key:t},[
          (0,r.bo)((0,r.Lk)("a",(0,r.v6)({ref_for:!0},e.link),null,16),[[p,e.copy]])
        ]))
  })),128)`;
  replace(
    '(0,r.pI)(n.navs.header,(function(e,t){return(0,r.uX)(),(0,r.CE)("li",{key:t},[(0,r.bo)((0,r.Lk)("a",(0,r.v6)({ref_for:!0},e.link),null,16),[[p,e.copy]])])})),128)',
    headerNav
  );

  return source;
}
