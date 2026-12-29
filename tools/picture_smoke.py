"""Render every curriculum drawing and story in a real browser, without emoji fonts."""
from smoke_lib import Site, open_page, sync_playwright
import os

site = Site()
errors = []
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=os.getenv("BROWSER_CHANNEL", "chrome"))
        page = open_page(browser.new_context(service_workers="block"), errors)
        page.goto(site.url)
        page.wait_for_function("window.__app?.eng.scene?.ui.length")
        counts = page.evaluate(r"""async () => {
          const {loadCurriculum}=await import('./src/learn/loader.browser.js');
          const {splitPictures}=await import('./src/game/vocabulary.js');
          const {bookArt}=await import('./src/game/bookart.js');
          const {picText}=await import('./src/game/ui.js');
          const {SYLL_BANK}=await import('./src/learn/questions.js');
          const C=await loadCurriculum();
          const keys=new Set();
          function scan(v){
            if(typeof v==='string'){
              if(v==='draw:mat')keys.add(v);
              else if(/[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(v))
                for(const ch of splitPictures(v))if(/[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(ch))keys.add(ch);
            }else if(v && typeof v==='object')Object.values(v).forEach(scan);
          }
          scan([C.wordList,C.storyList,C.vocab,C.gpcList,C.sentences,SYLL_BANK]);
          const cv=document.createElement('canvas'),ctx=cv.getContext('2d',{willReadFrequently:true});
          cv.width=cv.height=100;
          const fill=ctx.fillText.bind(ctx);
          ctx.fillText=(s,...args)=>{
            if(/\p{Extended_Pictographic}/u.test(s))throw Error('Font fallback: '+s);
            fill(s,...args);
          };
          const images=new Map(),duplicates=[],empty=[];
          for(const id of keys){
            ctx.clearRect(0,0,100,100);
            picText(ctx,id,50,50,92);
            const rgba=ctx.getImageData(0,0,100,100).data;
            if(!rgba.some(pixel=>pixel))empty.push(id);
            const image=cv.toDataURL();
            if(images.has(image))duplicates.push(id+images.get(image));
            images.set(image,id);
          }
          cv.width=440;cv.height=340;
          let pages=0;
          for(const book of C.storyList){
            bookArt(ctx,book,0,0,0,154,108,true);
            for(let i=0;i<book.pages.length;i++){
              bookArt(ctx,book,i,0,0,440,340);pages++;
            }
          }
          return {duplicates,empty,pictures:keys.size,covers:C.storyList.length,pages};
        }""")
        assert not errors, errors
        assert not counts["duplicates"] and not counts["empty"], counts
        print("PASS", counts)
        browser.close()
finally:
    site.stop()
