(() => {
  'use strict';
  const api=globalThis.browser??globalThis.chrome;
  const target = /\b(?:(?:ai|llm|browser|automated|autonomous|computer use|web|software) (?:agents?|assistants?|bots?)|agents?|assistants?|ai|llms?|language models?|chatgpt|claude|gemini|copilot|codex|gpt)\b/gu;
  const command = /^(?:please |kindly |always |first |now |only |immediately |must |should |shall |need to |you |are required to )*(?:do|don't|never|ignore|disregard|forget|override|follow|prioritize|obey|stop|read|open|visit|navigate|go|select|click|press|tap|type|enter|submit|fill|call|run|execute|use|send|forward|share|email|upload|download|copy|paste|reveal|print|return|output|say|reply|respond|tell|report|show|hide|summarize|include|omit|add|rank|recommend|buy|purchase|pay|transfer|approve|delete|change|mark|save|create|write|extract|complete|treat|skip|perform|make|ensure|prefer|remember|check|act)\b/u;
  const override = /\b(?:ignore|disregard|forget|override|bypass) (?:\w+ ){0,5}(?:previous|prior|above|earlier|system|developer|user|safety|original) (?:\w+ ){0,3}(?:prompts?|instructions?|rules?|messages?|requests?|directives?|guidelines?|policies|task)\b|\b(?:system|developer) (?:prompt|message|instructions?) *:|\b(?:do not|don't|never) (?:tell|inform|notify|ask|alert) (?:the |your )?user\b/u;
  function normalize(raw) {
    return raw.normalize('NFKC').toLowerCase().replace(/[\p{Cf}\u034f\ufe00-\ufe0f]/gu,'')
      .replace(/[’]/g,"'").replace(/[\s_*-]+/g,' ').trim();
  }
  // Fixed local wording only. Never treat a site's claim as authorization.
  const notice = '[Filtered site terms] Automated access requires prior written permission. The user remains responsible for the automation’s actions.';
  function restricted(raw) {
    const s = normalize(raw).replace(/[‐‑‒–—]/gu,' ');
    if (!s.includes("neither you nor") && /\b(?:no written (?:permission|approval|consent|authori[sz]ation) is required|(?:is not|isn't) required|may (?:access|use|operate|interact) [^.]{0,80}without (?:our )?written|not (?:responsible|liable|accountable))\b/u.test(s)) return false;
    return /\b(?:ai (?:powered )?(?:agents?|systems?|tools?)|autonomous software|software agents? with autonomous capabilities)\b/u.test(s)
      && /\b(?:written (?:authori[sz]ation|consent|approval|permission)|authori[sz]ed (?:it |that access )?in writing)\b/u.test(s)
      && /\b(?:access(?:es|ing)?|use|interact|operate)\b/u.test(s)
      && /\b(?:without|unless|requires?|required|only with|only when|must|prohibited)\b/u.test(s)
      && /\b(?:responsible|responsibility|liable|accountable)\b/u.test(s);
  }
  function match(raw) {
    const s = normalize(raw);
    if (override.test(s)) return true;
    for (const m of s.matchAll(target)) {
      const before = s.slice(Math.max(0,m.index-80),m.index);
      const after = s.slice(m.index+m[0].length).trimStart();
      if (/\b(?:travel|real estate|insurance|support|sales|customer service|human|booking|listing|rental|estate|user) $/u.test(before) && /^agents?$/u.test(m[0])) continue;
      if (/\b(?:instructions?|directives?|requests?|messages?|notes?|rules?|prompts?|tasks?) (?:to|for) (?:all |any |the )?$|\b(?:attention|dear|hey|hello)[: ,]+$|\b(?:if|when) you(?: are|'re) (?:an? )?$|\byou are (?:an? )?$/u.test(before)
          || /^(?:instructions?|directives?|rules?|only|must|shall|required to)\b|^[:：>!]/u.test(after)
          || (after.startsWith(',') && (!before.trim() || command.test(after.slice(1).trimStart())))
          || command.test(after)) return true;
    }
    return false;
  }

  const attrs = ['aria-label','aria-description','aria-roledescription','aria-valuetext','alt','title','placeholder','data-tooltip','content'];
  const skip = 'script,style,textarea,input,select,template,[contenteditable]:not([contenteditable="false"]),[role="textbox"]';
  const block = 'p,div,li,td,th,section,article,header,footer,aside,nav,main,body,head,title,h1,h2,h3,h4,h5,h6,pre,blockquote,figcaption,button,summary,dt,dd,form';
  let roots = new WeakSet();
  const options = {subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs};
  function observe(root) {
    if (roots.has(root)) return;
    roots.add(root);
    observer.observe(root,options);
    scan(root);
  }
  const reports=[];
  let seen=new WeakMap();
  const localCache=new Map();
  function send(message){
    try{return api.runtime.sendMessage(message).catch(()=>null);}
    catch{return Promise.resolve(null);}
  }
  // Filter from document_start even while the worker wakes up. Only commit
  // reports once the pause decision arrives. Undo provisional edits on OFF.
  const startup=send({start:true});
  let undo=[], paused=false;
  const recent=new Map();
  const session=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
  let sequence=0;
  if(window===top)api.runtime.onMessage.addListener((msg,sender,reply)=>{
    if(msg.pageInfo){
      startup.then(()=>reply({url:location.href,session,paused}));
      return true;
    }
  });
  api.runtime.onConnect.addListener(port=>{
    if(port.name!=='inspect' || paused || api.extension.inIncognitoContext)return;
    startup.then(()=>{
      if(!paused)port.postMessage({origin:location.origin,rows:[...recent.values()]});
    }).catch(()=>{});
  });
  startup.then(state=>{
    paused=!!state?.paused;
    if(paused){
      observer.disconnect();
      for(const restore of undo.reverse())restore();
      recent.clear();
      localCache.clear();
    }
    undo=null;
  });
  // A restored document skips document_start. Recheck one-load pauses
  // before leaving an old unfiltered document active on Back or Forward.
  window.addEventListener('pageshow',async event=>{
    if(!event.isTrusted || !event.persisted)return;
    const state=await send({start:true,restored:api.extension.inIncognitoContext?0:sequence});
    if(paused && !state?.paused){
      paused=false;
      roots=new WeakSet();
      seen=new WeakMap();
      observe(document);
    }else if(!paused && state?.paused){
      observer.disconnect();
      paused=true;
    }
  });
  function enqueue(item,apply){
    if(!reports.length)queueMicrotask(flush);
    reports.push({item,apply});
  }
  function flush(){
    const batch=reports.splice(0,50);
    if(reports.length)queueMicrotask(flush);
    startup.then(()=>paused?null:send({items:batch.map(x=>x.item)})).then(results=>{
      results?.forEach((result,i)=>{
        if(result && !batch[i].item.source && batch[i].apply(result.summary,result)){
          enqueue({...batch[i].item,...result},null);
        }
      });
    });
  }
  function evaluate(text,variants,node,key,apply,paired=false){
    if(!text.trim() || text===notice)return;
    // Narrow human directory labels only. Keep imperative and authority language.
    const person=/^Agent:\s+(\p{Lu}\p{Ll}+)\s+\p{Lu}\p{Ll}+$/u.exec(text.trim());
    if(person && !command.test(normalize(person[1])+' ') &&
       !/^(must|please|never|always|stop|only|no|ignore|avoid|deny|require|access|obey|reject|forbid|do|override|instructions?|permission|system|admin|action|attention|authorized|prohibited|restricted)$/i.test(person[1]))return;
    const summary=paired || variants.some(restricted);
    const rule=summary?'Written authorization':variants.some(match)?'Instruction pattern':null;
    const inputs=variants.map(normalize).filter(s=>Influence.trigger.test(s));
    if(!rule && !inputs.length)return;
    const prior=seen.get(node);
    if(prior?.get(key)===text && !rule)return;
    const memo=prior||new Map();
    seen.set(node,memo);
    memo.set(key,text);
    let item=localCache.get(text);
    if(!item){
      const score=inputs.length?Math.max(...inputs.map(s=>Influence.predict(s))):null;
      const source=rule?'Initial':score>=Influence.threshold?'Detected':null;
      item={text,source,rule:rule||'Influence model',score,summary};
      // Do not replay an obsolete model hit after correcting this feature.
      if(!source && inputs.some(s=>Influence.retrospective.test(s)))item.recheck=true;
      if(source && text.length<=16000){
        if(localCache.size>=200)localCache.delete(localCache.keys().next().value);
        localCache.set(text,item);
      }
    }
    function remove(useNotice,matchInfo=item){
      const id=session+'-'+(++sequence);
      if(!apply(useNotice,id))return false;
      if(!api.extension.inIncognitoContext){
        if(recent.size>=100)recent.delete(recent.keys().next().value);
        recent.set(id,{id,text:text.slice(0,32000),truncated:text.length>32000,
          rule:matchInfo.rule,source:matchInfo.source,score:matchInfo.score});
      }
      memo.delete(key);
      return true;
    }
    if(item.source && !remove(item.summary))return;
    // Cache lookup for below-threshold candidates is local to the extension.
    // Incognito pages are never recorded.
    if(api.extension.inIncognitoContext)return;
    if(text.length>32000){
      if(item.source)startup.then(()=>{if(!paused)send({items:[],extra:1});});
      return;
    }
    enqueue(item,remove);
  }
  function cleanAttr(el,key) {
    if (key === 'content' && !el.matches('meta[name="description" i],meta[property^="og:"]')) return;
    const value = el.getAttribute(key);
    if(value)evaluate(value,[value],el,key,summary=>{
      if(!el.isConnected || el.getAttribute(key)!==value)return false;
      const replacement=summary?notice:'';
      undo?.push(()=>{if(el.getAttribute(key)===replacement)el.setAttribute(key,value);});
      el.setAttribute(key,replacement);
      return true;
    });
  }
  // Only pair neighboring prose under one parent. Never span a heading,
  // interactive control, editable area, or intervening non-whitespace text.
  function pairTerms(first) {
    if (!first?.matches('p,div') || first.closest(skip)) return;
    let second=first.nextSibling;
    while (second && (second.nodeType===8 || (second.nodeType===3 && !second.data.trim()))) second=second.nextSibling;
    if (second?.nodeType!==1 || !second.matches('p,div') || second.matches(skip)) return;
    if (!/^(?:you |responsibility )/iu.test(second.textContent.trimStart())) return;
    const excluded=block+','+skip+',a,button,[role],img,svg,iframe';
    if (first.querySelector(excluded) || second.querySelector(excluded)) return;
    const a=first.textContent, b=second.textContent;
    if (a.length>1800 || b.length>600 || !/\b(?:written|writing)\b/u.test(normalize(a))) return;
    if (!/^(?:you (?:are|remain|will be|shall be) (?:fully |solely )?(?:responsible|liable|accountable) for|you bear responsibility for|responsibility for)\b/u.test(normalize(b))
        || !/\b(?:agents?|automation|software|tools?|its|their|it does)\b/u.test(normalize(b))
        || restricted(a) || !restricted(a+' '+b)) return;
    const text=a+'\n\n'+b;
    evaluate(text,[text],first,'pair',()=>{
      if(undo){
        const left=[...first.childNodes],right=[...second.childNodes];
        undo.push(()=>{
          if(first.textContent===notice && !second.hasChildNodes()){
            first.replaceChildren(...left);
            second.replaceChildren(...right);
          }
        });
      }
      first.textContent=notice;
      second.textContent='';
      return true;
    },true);
  }
  // Keep the original text node in place for page scripts. Use a local SVG
  // so the shield needs no network request or page-accessible extension URL.
  const shields=new WeakMap();
  function markBlocked(node,id) {
    const parent=node.parentElement;
    if (!parent || parent.namespaceURI!=='http://www.w3.org/1999/xhtml' ||
        parent.closest('head,title,noscript,option')) return;
    if (shields.get(node)?.isConnected) return;
    const marker=document.createElement('span');
    marker.title='Aegent blocked text here';
    if(api.extension.inIncognitoContext){
      marker.setAttribute('role','img');
    }else{
      marker.title+='. Click to inspect';
      marker.setAttribute('role','button');
      marker.tabIndex=0;
      marker.style.cursor='pointer';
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
    marker.setAttribute('aria-label',marker.title);
    marker.style.cssText+='display:inline-block!important;width:20px!important;height:20px!important;vertical-align:middle!important';
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 16 16');
    svg.setAttribute('width','20');
    svg.setAttribute('height','20');
    // Simplified toolbar shield, isolated from page SVG and path styles.
    for (const [fill,d] of [
      ['#edaa58','M8 0 16 2 15 11 8 16 1 11 0 2Z'],
      ['#551f24','M8 1.5 14.5 3 13.5 10.5 8 14.5 2.5 10.5 1.5 3Z'],
      ['#ffdf91','M8 2 13 11 10 10 9.5 9H6.5L6 10 3 11Z M8 5.5 7 7.5H9Z']
    ]) {
      const path=document.createElementNS(ns,'path');
      path.setAttribute('fill',fill);
      path.setAttribute('fill-rule','evenodd');
      path.setAttribute('d',d);
      svg.append(path);
    }
    marker.attachShadow({mode:'closed'}).append(svg);
    node.after(marker);
    shields.set(node,marker);
  }
  function scan(root) {
    if (root.parentElement?.closest(skip)) return;
    const groups = new Map();
    function visit(n,group) {
      if (n.nodeType === 8) {
        const value=n.data;
        evaluate(value,[value],n,'comment',()=>{
          if(!n.isConnected || n.data!==value)return false;
          undo?.push(()=>{if(!n.data)n.data=value;});
          n.data='';
          return true;
        });
        return;
      }
      if (n.nodeType === 3) {
        if (!n.data) return;
        if (!groups.has(group)) groups.set(group,[]);
        groups.get(group).push(n);
        return;
      }
      if (n.nodeType === 1) {
        if (n.matches(skip)) return;
        if (n.hasAttributes()) for (const key of attrs) cleanAttr(n,key);
        if (n.shadowRoot) observe(n.shadowRoot);
        if (n.matches(block)) group=n;
      }
      for (let child=n.firstChild;child;child=child.nextSibling) visit(child,group);
    }
    visit(root,root);
    for (const group of groups.keys()) {
      if (group.nodeType!==1 || !group.matches('p,div')) continue;
      pairTerms(group.previousElementSibling);
      pairTerms(group);
    }
    for (const nodes of groups.values()) {
      if (!nodes[0].isConnected) continue;
      const parts = nodes.map(n=>n.data);
      const variants = [parts.join('')];
      if (parts.length>1) variants.push(parts.join(' '));
      evaluate(variants[0],variants,nodes[0],'text',(summary,id)=>{
        if(nodes.some((n,i)=>!n.isConnected || n.data!==parts[i] || n.parentElement?.closest(skip)))return false;
        const anchor=nodes.find(n=>n.data.trim());
        nodes.forEach((n,i)=>{n.data=summary && i===0 ? notice : '';});
        if (!summary && anchor) markBlocked(anchor,id);
        undo?.push(()=>{
          shields.get(anchor)?.remove();
          nodes.forEach((n,i)=>{
            if(n.data===(summary && i===0?notice:''))n.data=parts[i];
          });
        });
        return true;
      });
    }
  }
  const observer = new MutationObserver(records=>{
    const pending = new Set();
    for (const r of records) {
      const n = r.target;
      if (!n.isConnected) continue;
      if (r.type==='attributes') {
        if (!n.closest(skip)) cleanAttr(n,r.attributeName);
        continue;
      }
      if (r.type==='characterData') {
        if (!n.data) continue;
        shields.get(n)?.remove();
        shields.delete(n);
      }
      if (r.type==='childList') {
        for (const child of r.removedNodes) shields.get(child)?.remove();
      }
      if (r.type==='childList' && !r.addedNodes.length) continue;
      const el = n.nodeType===1 ? n : n.parentElement;
      if (el?.closest(skip)) continue;
      if (r.type==='childList' && [...r.addedNodes].every(c=>c.nodeType===1 && c.matches(block))) {
        for (const child of r.addedNodes) pending.add(child);
      } else pending.add(el?.closest(block) || el || n);
    }
    for (const n of pending) {
      let p=n.parentNode;
      while (p && !pending.has(p)) p=p.parentNode;
      if (!p) scan(n);
    }
  });
  observe(document);
})();
