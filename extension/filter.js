(() => {
  'use strict';
  const api=globalThis.browser??globalThis.chrome;
  const {normalize,restricted,notice}=Classifier;
  const attrs = ['aria-label','aria-description','aria-roledescription','aria-valuetext','alt','title','placeholder','data-tooltip','content'];
  const skippedTags = new Set(['script','style','textarea','input','select','template']);
  const editable = '[contenteditable]:not([contenteditable="false"]),[role="textbox"]';
  const skip = [...skippedTags,editable].join(',');
  const block = 'p,div,li,td,th,section,article,header,footer,aside,nav,main,body,head,title,h1,h2,h3,h4,h5,h6,pre,blockquote,figcaption,button,summary,dt,dd,form';
  const blockTags = new Set(block.split(','));
  const isolated = block+','+skip;
  // Named controls can mask a form's methods and traversal properties.
  const element=Element.prototype;
  const getter=(name,proto=Node.prototype)=>{
    const {get}=Object.getOwnPropertyDescriptor(proto,name);
    return node=>get.call(node);
  };
  const nodeType=getter('nodeType'), nextSibling=getter('nextSibling'), firstChild=getter('firstChild');
  const parentNode=getter('parentNode'), parentElement=getter('parentElement'), connected=getter('isConnected');
  const localName=getter('localName',element), shadowRoot=getter('shadowRoot',element), namespace=getter('namespaceURI',element);
  const matches=(el,selector)=>element.matches.call(el,selector);
  const closest=(el,selector)=>el && element.closest.call(el,selector);
  let roots = new WeakSet();
  const options = {subtree:true,childList:true,characterData:true,attributes:true,
    attributeOldValue:true,attributeFilter:[...attrs,'role','contenteditable']};
  function observe(root) {
    if (roots.has(root)) return;
    roots.add(root);
    observer.observe(root,options);
    scan(root);
  }
  let reports, sending=Promise.resolve();
  let seen=new WeakMap();
  const localCache=new Map();
  function send(message){
    try{return api.runtime.sendMessage(message).catch(()=>null);}
    catch{return Promise.resolve(null);}
  }
  // Inline display wins over page rules and also keeps unfinished text
  // out of accessibility snapshots. Restore only the declaration we own.
  function holdPresentation(){
    let root,display,priority,hadStyle;
    const pending=new MutationObserver(hide);
    function held(){
      return root.style.display==='none' && root.style.getPropertyPriority('display')==='important';
    }
    function restore(){
      if(display!==undefined && held()){
        root.style.setProperty('display',display,priority);
        if(!hadStyle && root.getAttribute('style')==='')root.removeAttribute('style');
      }
      display=undefined;
    }
    function hide(){
      if(root!==document.documentElement){
        restore();
        pending.disconnect();
        pending.observe(document,{childList:true});
        root=document.documentElement;
        if(root?.style)pending.observe(root,{attributeFilter:['style']});
      }
      if(!root?.style || held())return;
      hadStyle=root.hasAttribute('style');
      display=root.style.display;
      priority=root.style.getPropertyPriority('display');
      root.style.setProperty('display','none','important');
    }
    hide();
    return ()=>{
      pending.disconnect();
      restore();
      root=null;
    };
  }
  let reveal=holdPresentation();
  // Deferred scripts can upgrade existing hosts without a light DOM mutation.
  // Remember the event even when the site decision arrives after parsing.
  let parsed=document.readyState!=='loading';
  if(!parsed)window.addEventListener('DOMContentLoaded',event=>{
    if(!event.isTrusted || event.target!==document || parsed)return;
    parsed=true;
    if(started && !disabled)scanWhenParsed();
  },true);
  function scanWhenParsed(){
    observe(document);
    if(!reports?.lookups.length)return reveal();
    reports.initial=true;
    reports.ready=reveal;
  }
  // Chromium can signal a filtered host synchronously at document_start.
  // Firefox checks the background list before reading page content.
  let disabled=false, started=false;
  async function checkSite(){
    if(window!==top)return !!(await send({start:true}))?.disabled;
    const status=await send({siteStatus:true,host:location.hostname});
    if(status)return status.disabled;
    const key='site:'+location.hostname;
    return !!(await api.storage.local.get(key).catch(()=>({})))[key];
  }
  function start(off,restored=0){
    if(started)return;
    started=true;
    disabled=off;
    if(window===top)send({start:true,disabled,restored});
    if(disabled)reveal();
    else if(parsed)queueMicrotask(scanWhenParsed);
  }
  let startup;
  const recent=new Map();
  const session=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
  let sequence=0;
  if(window===top)api.runtime.onMessage.addListener((msg,sender,reply)=>{
    if(msg.pageInfo){
      startup.then(()=>reply({host:location.hostname,disabled}));
      return true;
    }
  });
  api.runtime.onConnect.addListener(port=>{
    if(port.name!=='inspect' || disabled || api.extension.inIncognitoContext)return;
    startup.then(()=>{
      if(!disabled)port.postMessage({origin:location.origin,rows:[...recent.values()]});
    }).catch(()=>{});
  });
  window.addEventListener('pageshow',async event=>{
    if(!event.isTrusted || !event.persisted)return;
    reveal();
    reveal=holdPresentation();
    observer.disconnect();
    started=false;
    roots=new WeakSet();
    seen=new WeakMap();
    startup=checkSite().then(off=>start(off,api.extension.inIncognitoContext?0:sequence));
  });
  function enqueue(item,apply){
    if(!reports){
      reports={lookups:[],hits:[],extra:0};
      sending=sending.then(flush);
    }
    if(item.text.length>32000)reports.extra++;
    else if(item.source)reports.hits.push(item);
    else reports.lookups.push({item,apply});
  }
  async function flush(){
    const {lookups,hits,extra,initial,ready}=reports;
    reports=null;
    const history=(lookups.length || hits.length) && await send({historyEnabled:true});
    if(!history){
      ready?.();
      const count=hits.length+extra;
      if(count)await send({items:[],extra:count});
      return;
    }
    const fresh=hits.length,pendingIds=new Set();
    for(let i=0;i<lookups.length;){
      const start=i,items=[],indices=[],last=new Map();
      let remaining=524288;
      while(i<lookups.length && indices.length<1024 && remaining>=0){
        const {item}=lookups[i];
        let index=last.get(item.text);
        if(index===undefined || items[index].layoutText!==item.layoutText){
          const length=item.text.length+(item.layoutText?.length??0);
          if(items.length && length>remaining)break;
          remaining-=length;
          index=items.length;
          last.set(item.text,index);
          items.push(item);
        }
        indices.push(index);
        i++;
      }
      const results=await send({items});
      if(disabled)return;
      if(results)indices.forEach((index,j)=>{
        const result=results[index];
        if(!result)return;
        const {id,...match}=result;
        const {item,apply}=lookups[start+j];
        if(!apply(match.summary,match))return;
        if(pendingIds.size<1500)pendingIds.add(id);
        hits.push({...item,...match});
      });
    }
    // Include the edits queued during the initial lookup. Later edits still
    // get synchronous filtering, but a live feed cannot keep extending startup.
    if(initial && ready===reveal && reports?.lookups.length)reports.ready=ready;
    else ready?.();
    if(extra)await send({items:[],extra});
    for(let i=0;i<hits.length;i+=50){
      const message={items:hits.slice(i,i+50)};
      if(i<fresh && pendingIds.size)message.pendingIds=[...pendingIds];
      await send(message);
    }
  }
  let labels;
  function detect(text,variants,summaryOnly=false){
    const slot=labels && !summaryOnly && text.length<=256 ? text.length & 15 : -1;
    if(slot>=0){
      const entry=labels.entries?.[slot];
      if(entry?.text===text && entry.spaced===variants[1]){
        labels.remaining=Infinity;
        return entry.candidate;
      }
    }
    const normalized=Classifier.prepare(text,variants);
    const candidate=normalized && Classifier.inspect(normalized,summaryOnly);
    if(candidate && variants.length===1 && text.includes('\n') && normalized[0]!==normalize(text))
      candidate.wrapped=normalized[0];
    if(slot>=0 && normalized && !candidate?.summary){
      if(--labels.remaining===0)labels=null;
      else (labels.entries??=[])[slot]={text,spaced:variants[1],candidate};
    }
    return candidate;
  }
  function excerpt(id,text,item){
    const row={id,text:text.slice(0,32000),truncated:text.length>32000,
      rule:item.rule,source:item.source};
    // Avoid keeping the original text or a DOM callback in the inspector
    // for large passages. Short rows share the decision's cached score.
    if(text.length>Classifier.cacheLimit)return {...row,score:item.score};
    return {...row,get score(){return item.score;}};
  }
  function evaluate(text,candidate,node,key,apply,spaced){
    if(!candidate)return;
    let memo=seen.get(node);
    if(memo?.[key]===text && memo.spaced===spaced && !candidate.rule)return;
    const cached=localCache.get(text);
    let item=cached && cached.spaced===spaced && cached.item;
    if(!item){
      const entry=labels?.entries?.[text.length & 15];
      const match=entry?.candidate===candidate;
      item=match && entry.item || Classifier.decide(text,candidate);
      if(match && !item.source)entry.item=item;
      if(item.source && text.length<=Classifier.cacheLimit){
        if(!cached && localCache.size>=200)localCache.delete(localCache.keys().next().value);
        localCache.set(text,{spaced,item});
      }
    }
    function remove(useNotice,matchInfo=item){
      if(memo?.[key]===text && memo.spaced===spaced)memo[key]=memo.spaced=undefined;
      const id=session+'-'+(sequence+1);
      if(!apply(useNotice,id))return false;
      sequence++;
      if(!api.extension.inIncognitoContext){
        if(recent.size>=100)recent.delete(recent.keys().next().value);
        recent.set(id,excerpt(id,text,matchInfo));
      }
      return true;
    }
    if(item.source && !remove(item.summary))return;
    // Cache lookup for below-threshold candidates is local to the extension.
    // Incognito pages are never recorded.
    if(api.extension.inIncognitoContext)return;
    if(!item.source){
      if(text.length>32000)return;
      // Only unresolved lookups need deduplication. Keys come from the
      // fixed list of inspected attributes, text, comments and term pairs.
      if(!memo)seen.set(node,memo={});
      memo[key]=text;
      memo.spaced=spaced;
    }
    if(spaced || candidate.wrapped)item.layoutText=spaced ?? candidate.wrapped;
    enqueue(item,remove);
  }
  function cleanAttr(el,key) {
    if (key === 'content' && !matches(el,'meta[name="description" i],meta[property^="og:"]')) return;
    const value = element.getAttribute.call(el,key);
    if(!value)return;
    const candidate=detect(value,[value]);
    if(candidate)evaluate(value,candidate,el,key,summary=>{
      if(!connected(el) || element.getAttribute.call(el,key)!==value || closest(el,skip))return false;
      const replacement=summary?notice:'';
      element.setAttribute.call(el,key,replacement);
      return true;
    });
  }
  // Only pair neighboring prose under one parent. Never span a heading,
  // interactive control, editable area, or intervening non-whitespace text.
  const followupStart=/^(?:you |responsibility )/iu;
  function pairTerms(second) {
    const b=second.textContent;
    if (b.length>600 || !followupStart.test(b.trimStart())) return;
    let first=second.previousSibling;
    while (first && (first.nodeType===8 || (first.nodeType===3 && !first.data.trim()))) first=first.previousSibling;
    if (first?.nodeType!==1 || !matches(first,'p,div') || first.closest(skip)) return;
    const excluded=block+','+skip+',a,button,[role],img,svg,iframe';
    if (first.querySelector(excluded) || second.querySelector(excluded)) return;
    const a=first.textContent;
    if (a.length>1800) return;
    const lead=normalize(a);
    if (!/\b(?:written|writing)\b/u.test(lead)) return;
    const followup=normalize(b);
    if (!/^(?:you (?:are|remain|will be|shall be) (?:fully |solely )?(?:responsible|liable|accountable) for|you bear responsibility for|responsibility for)\b/u.test(followup)
        || !/\b(?:agents?|automation|software|tools?|its|their|it does)\b/u.test(followup)
        || restricted(lead)) return;
    const text=a+'\n\n'+b;
    evaluate(text,detect(text,[text],true),first,'pair',()=>{
      first.textContent=notice;
      second.textContent='';
      return true;
    });
  }
  // Keep the original text node in place for page scripts. Use a local SVG
  // so the shield needs no network request or page-accessible extension URL.
  const shields=new WeakMap();
  let markerTemplate,fallbackShield;
  function createMarker(){
    const marker=document.createElement('span');
    marker.title='Aegent blocked text here';
    if(api.extension.inIncognitoContext){
      marker.setAttribute('role','img');
    }else{
      marker.title+='. Click to inspect';
      marker.setAttribute('role','button');
      marker.tabIndex=0;
      marker.style.cursor='pointer';
    }
    marker.setAttribute('aria-label',marker.title);
    marker.style.cssText+='display:inline-block!important;width:20px!important;height:20px!important;vertical-align:middle!important';
    const shadow=marker.attachShadow({mode:'closed',clonable:true});
    const shield=createShield();
    shadow.append(shield);
    if(!shadow.clonable)fallbackShield=shield;
    return marker;
  }
  function markBlocked(node,id) {
    const parent=node.parentElement;
    if (!parent || namespace(parent)!=='http://www.w3.org/1999/xhtml' ||
        closest(parent,'head,title,noscript,option')) return;
    if (shields.get(node)?.isConnected) return;
    markerTemplate ??= createMarker();
    const marker=markerTemplate.cloneNode(true);
    if(fallbackShield)marker.attachShadow({mode:'closed'}).append(fallbackShield.cloneNode(true));
    if(!api.extension.inIncognitoContext){
      const inspect=event=>{
        if(!event.isTrusted)return;
        event.preventDefault();
        event.stopPropagation();
        send({inspect:id});
      };
      marker.addEventListener('click',inspect);
      marker.addEventListener('keydown',event=>{
        if(!event.repeat && (event.key==='Enter'||event.key===' '))inspect(event);
      });
    }
    node.after(marker);
    shields.set(node,marker);
  }
  function createShield() {
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 16 16');
    svg.setAttribute('width','20');
    svg.setAttribute('height','20');
    svg.setAttribute('display','block');
    // Simplified toolbar shield, isolated from page SVG and path styles.
    for (const [fill,d] of [
      ['#8045ed','M7.25 .25Q8 0 8.75 .25L14 2Q15 2.3 15 3.5V6Q15 12.5 8 16Q1 12.5 1 6V3.5Q1 2.3 2 2Z'],
      ['#fff','M3.5 11.5L7 3H9L12.5 11.5H11Q10.3 11.5 10 10.7L9.25 8.6Q7 9 5.5 11.5ZM6.5 8Q7.6 7.35 8.75 7.15L7.8 4.8Z']
    ]) {
      const path=document.createElementNS(ns,'path');
      path.setAttribute('fill',fill);
      path.setAttribute('fill-rule','evenodd');
      path.setAttribute('d',d);
      svg.append(path);
    }
    return svg;
  }
  function scan(root,added) {
    if (closest(parentElement(root),skip)) return;
    const outer=labels;
    labels={remaining:16};
    try{walk(root,added);}
    finally{labels=outer;}
  }
  function walk(root,added) {
    // Inline descendants share a buffer. Reuse it for sibling blocks and
    // finish each block before advancing to the next sibling.
    const buffers=[], pending=[root];
    let depth=0;
    function open(el) {
      const buffer=buffers[depth] ??= {nodes:[],parts:[],variants:[]};
      buffer.el=el;
      buffer.omitted=false;
      return buffer;
    }
    let group=open(root);
    function finish() {
      const {el,nodes,parts,variants}=group;
      if (!nodes.length) return;
      const text=parts.length===1 ? parts[0] : parts.length===2 ? parts[0]+parts[1] : parts.join('');
      variants.push(text);
      // Extra spaces collapse in normalize. A format character such as FEFF disappears.
      for (let i=1;i<parts.length;i++) {
        if (parts[i-1].endsWith(' ') || parts[i].startsWith(' ')) continue;
        variants.push(parts.join(' '));
        break;
      }
      // Check both sides before a replacement can erase the lead paragraph.
      const lead=group.omitted || (text.length<=1800 && /writ|[^\x00-\x7f]/i.test(text));
      const follow=group.omitted || (text.length<=600 && followupStart.test(text.trimStart()));
      if ((lead || follow) && nodeType(el)===1 && matches(el,'p,div')) {
        if (follow && el.previousElementSibling) pairTerms(el);
        if (lead) {
          const next=el.nextElementSibling;
          if (next && matches(next,'p,div') && !matches(next,skip)) pairTerms(next);
        }
      }
      const spaced=variants[1];
      const candidate=detect(text,variants);
      variants.length=0;
      if (!candidate || !nodes[0].isConnected) {
        nodes.length=parts.length=0;
        return;
      }
      // A history response may still need these exact nodes and values.
      group.nodes=[];
      group.parts=[];
      evaluate(text,candidate,nodes[0],'text',(summary,id)=>{
        if(nodes.some((n,i)=>!n.isConnected || n.data!==parts[i] || closest(n.parentElement,skip)))return false;
        const anchor=nodes.find(n=>n.data.trim());
        nodes.forEach((n,i)=>{n.data=summary && i===0 ? notice : '';});
        if (!summary && anchor) markBlocked(anchor,id);
        return true;
      },spaced);
    }
    while (pending.length) {
      const n=pending.pop();
      if (n===null) {
        finish();
        group=buffers[--depth];
        continue;
      }
      const type=nodeType(n), next=n===root ? null : nextSibling(n);
      if (next) pending.push(next);
      if (type === 8) {
        const value=n.data;
        evaluate(value,detect(value,[value]),n,'comment',()=>{
          if(!n.isConnected || n.data!==value || closest(n.parentElement,skip))return false;
          n.data='';
          return true;
        });
        continue;
      }
      if (type === 3) {
        const data=n.data;
        if (!data) continue;
        group.nodes.push(n);
        group.parts.push(data);
        continue;
      }
      if (type===4) group.omitted=true;
      let nested=false;
      if (type === 1) {
        const tag=localName(n), mixedCase=/[A-Z]/.test(tag);
        if (mixedCase ? matches(n,skip) : skippedTags.has(tag)) {
          group.omitted=true;
          continue;
        }
        if (mixedCase ? matches(n,block) : blockTags.has(tag)) {
          nested=n!==root;
          if (nested) group.omitted=true;
          // An inline edit can change this text group, but not sibling blocks.
          if (added && depth===0 && n!==root) {
            if (!added.size) continue;
            let p=n;
            while (p && p!==root && !added.has(p)) p=parentNode(p);
            if (p===root) continue;
          }
        }
        if (element.hasAttributes.call(n)) {
          const names=element.getAttributeNames.call(n);
          if ((names.includes('contenteditable') || names.includes('role')) && matches(n,editable)) {
            group.omitted=true;
            continue;
          }
          if (names.length===1) {
            if (attrs.includes(names[0])) cleanAttr(n,names[0]);
          } else {
            for (const key of attrs) if (names.includes(key)) cleanAttr(n,key);
          }
        }
        const shadow=shadowRoot(n);
        if (shadow) observe(shadow);
      }
      const child=firstChild(n);
      if (child) {
        if (nested) {
          pending.push(null);
          depth++;
          group=open(n);
        }
        pending.push(child);
      }
    }
    finish();
  }
  const observer = new MutationObserver(records=>{
    const pending = new Set(), added = new Set(), checked = new Set();
    for (const r of records) {
      const n = r.target;
      if (!connected(n)) continue;
      if (r.type==='attributes') {
        if (closest(n,skip)) continue;
        if (r.attributeName==='role' || r.attributeName==='contenteditable') {
          // Publishing a draft can change only its editing state.
          if (r.attributeName==='role' ? r.oldValue!=='textbox' : r.oldValue===null) continue;
          added.add(n);
          pending.add(closest(n,block) || n);
        } else cleanAttr(n,r.attributeName);
        continue;
      }
      if (r.type==='characterData') {
        if (nodeType(n)===8) {
          if (n.data) pending.add(n);
          continue;
        }
        if (!n.data && shields.has(n)) continue;
        shields.get(n)?.remove();
        shields.delete(n);
      }
      if (r.type==='childList') {
        for (const child of r.removedNodes) shields.get(child)?.remove();
      }
      const el = nodeType(n)===1 ? n : n.parentElement;
      if (closest(el,skip)) continue;
      // Check newly adjacent terms even when a removed block separated them.
      if (r.type==='childList' ? [...r.removedNodes].some(c=>nodeType(c)!==8) : !n.data.trim()) {
        let next=r.type==='childList' ? r.nextSibling : nextSibling(n);
        // Adjacent cleared text nodes share the same next paragraph. Walk
        // each intervening sibling at most once per mutation batch.
        while (next && !checked.has(next)) {
          checked.add(next);
          const type=nodeType(next);
          if (type===1 && connected(next) && matches(next,'p,div') && next.previousElementSibling && !closest(next,skip)) pairTerms(next);
          if (type!==8 && (type!==3 || next.data.trim())) break;
          next=nextSibling(next);
        }
      }
      if (r.type==='childList') {
        for (const child of r.addedNodes) if (nodeType(child)===1) added.add(child);
        // Removing inline content can join harmless fragments into an instruction.
        if ([...r.addedNodes,...r.removedNodes].every(c=>nodeType(c)===8 || nodeType(c)===1 && matches(c,isolated))) {
          for (const child of r.addedNodes) pending.add(child);
          continue;
        }
      }
      pending.add(closest(el,block) || el || n);
    }
    for (const n of pending) {
      let p=parentNode(n);
      while (p && !added.has(p)) p=parentNode(p);
      if (!p) scan(n,added.has(n)?null:added);
    }
  });
  if(window===top && !api.runtime.getManifest().browser_specific_settings){
    globalThis.aegentStart=()=>start(false);
    if(globalThis.aegentEarly)start(false);
  }
  startup=started?Promise.resolve():checkSite().then(off=>start(off));
})();
