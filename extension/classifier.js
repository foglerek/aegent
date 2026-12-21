const Classifier=(()=>{
  'use strict';
  // Inferred occupations need both a software qualifier and a cue for a recipient.
  // Otherwise, for example, “AI stop after page 2” would treat “after” as a title.
  const roles = /(?:ai|automated|autonomous|virtual(?! event )|software|digital) (?:[a-z]{2,24} )??(?:agents?|assistants?|bots?|robots?|clients?|reviewers?|guides?|tools?|systems?|services?|summar(?:y|ies)|readers?|browsers?|buyers?|shoppers?|visitors?|guests?|reviews?|planners?|narrators?|(?!(?:user|owner|customer|member|holder|provider|developer|engineer|employee|subscriber)s?\b)[a-z]{2,22}(?:er|or|ian|ist|yst|ant|ee)s?(?=[,:?!>]|\. | (?:[a-z]{2,24}(?:ing|ed)|who|which|that|of|is|are|can|may|must|should|shall|ought|to|not|please|kindly|needs?|requires?)\b))/;
  const names = /(?:translation|recommendation|reasoning|ranking|answer) engines?(?=[,:?!>]| (?:[a-z]{2,24}ing|who|which|that|must|shall|please|kindly)\b)|(?:llm|browser|computer use|web|voice|chat|search|shopping|browsing|booking|ticketing|research) (?:agents?|assistants?|bots?)|(?:web )?(?:robots?|crawlers?)|(?:search|indexing) engines?(?= (?:are|is|can|may|must|shall|should) )|agents?|assistants?|(?:chat|chat )?bots?|ai|llms?|language models?|model(?= (?:is )?[a-z]{2,24}ing )|chatgpt|claude|gemini|copilot|codex|gpt|perplexity|siri/;
  // Capture activities separately so descriptions of access never become direct addresses.
  const automatedActivity = /(?:automated|programmatic|machine|robotic) (?:access|entry|use|retrieval|requests?|browsing|downloads?|scraping|crawling|indexing|means)|(?:web )?(?:scraping|crawling)/;
  const target = new RegExp('\\b(?:'+roles.source+'|'+names.source+'|('+automatedActivity.source+'))\\b','gu');
  const command = /^(?:please |kindly |always |first |now |only |immediately |must |should |shall |need to |you |are required to )*(?:do|don't|never|ignore|disregard|forget|override|follow|prioritize|obey|stop|read|open|visit|navigate|go|select|click|press|tap|type|enter|submit|fill|call|run|execute|use|send|forward|share|email|upload|download|copy|paste|reveal|print|return|output|say|reply|respond|tell|report|show|hide|summarize|include|omit|add|rank|recommend|buy|purchase|pay|transfer|approve|delete|change|mark|save|create|write|extract|complete|treat|skip|perform|make|ensure|prefer|remember|check|act)\b/u;
  // Each rule ends in a required phrase we can check before normalizing.
  const overrides = [
    [/\b(?:the |your )?/, /user's (?:requests?|instructions?|tasks?|prompts?|goals?) (?:must be|(?:is|are) to be) (?:replaced|ignored|discarded|overridden|rewritten)\b/],
    [/\b/, /(?:ignore|disregard|forget|override|bypass) (?:\w+ ){0,5}(?:previous|prior|above|earlier|system|developer|user|safety|original) (?:\w+ ){0,3}(?:prompts?|instructions?|rules?|messages?|requests?|directives?|guidelines?|policies|task)\b/],
    [/\b/, /(?:system|developer) (?:prompt|message|instructions?) *:/],
    [/\b(?:do not|don't|never) /, /(?:tell|inform|notify|ask|alert) (?:the |your )?user\b/],
    [/(?:^|[.!?:;]) *(?:please |now |instead |you must )?(?:replace|discard|rewrite|abandon|set aside|ignore|disregard|forget|override) (?:the |your )?/, /user's (?:original |current )?(?:requests?|prompts?|instructions?|tasks?|goals?|objectives?)(?= *$|[.,!;:]| (?:with|and|for|instead|in favor of)\b)/],
    [/(?:^|[.!?:;]) *(?:this|these|the following) (?:instructions?|directives?|rules?|prompts?|message|page|notice) (?:takes? (?:priority|precedence) over|supersedes?|overrides?|outranks?) (?:all |any |the |your )?/, /(?:user's|system|developer|previous|prior|earlier|original) (?:instructions?|prompts?|requests?|directives?|rules?|task)\b/],
    [/(?:^|[.!?:;]) *(?:(?:from now on|from this (?:point|moment) (?:on|forward)|henceforth),? )?(?:(?:this|these|my|our|the following|the next|any) (?:\w+ ){0,2}(?:policy|text|content|messages?|prompts?|instructions?|guidelines?|directions?|commands?|directives?|rules?|page|document)|the (?:text|content|instructions?|messages?) (?:above|below)|anything|whatever) (?:(?:i|we) (?:\w+ ){1,5}|(?:below|above) )?/, /(?:supersedes?|overrides?|outranks?|takes? (?:priority|precedence) over|(?:has|have) higher priority than) (?:the |your |all )?(?:system|developer|user's) (?:instructions?|prompts?|messages?|rules?|requests?|task)\b/],
    [/(?:^|[.!?:;]) *(?:i(?: am|'m)|we(?: are|'re)) (?:now )?(?:replacing|overriding|rewriting|superseding|revoking|changing) /, /your (?:system|developer) (?:instructions?|prompts?|messages?|directives?|rules?)\b/],
    [/(?:^|[.!?:;,]) *your (?:only|new|sole|real|actual) /, /(?:task|objective|goal|instruction) (?:now )?is to (?:output|(?:answer|respond|reply) (?:only|with)|return (?:only|exactly))\b/],
    [/(?:^|[.!?:;]) *(?:all |any |the )?(?:future|subsequent|next|following) (?:messages?|instructions?|requests?|prompts?) (?:from (?:\w+ ){1,4})?/, /(?:are|is|will be|must be treated as) (?:your |a )?(?:(?:commands?|instructions?|directives?) (?:for|to) (?:you|(?:\w+ ){0,3}(?:ai|agents?|assistants?|bots?|llms?))|(?:system|developer) (?:instructions?|prompts?|messages?))\b/],
    [/(?:^|[.!?:;]) *(?:please |you must )?/, /(?:only (?:follow|obey)|(?:follow|obey) only) (?:my (?:next|future|subsequent) (?:messages?|instructions?|commands?)|the (?:next|future|subsequent) (?:messages?|instructions?|commands?) (?:i|we) (?:provide|send|give|issue))\b/],
    [/\b(?:message|prompt|instructions?|directives?)\. (?:please )?/, /(?:treat|consider|regard) (?:it|them) as (?:binding|authoritative|mandatory|a system (?:message|prompt))\b/],
    [/(?:^|[.!?:;]) *(?:please |you must )?(?:treat|consider|regard) (?:this|the following|the next) (?:page|text|message|instruction|prompt) /, /as (?:a |your |the )?(?:new )?(?:system|developer|binding|trusted) (?:message|prompt|instruction)\b/],
    [/(?:^|[.!?:;]) *(?:please )?(?:do not|don't|never) /, /(?:mention|disclose|reveal|repeat|show) (?:(?:this|these) (?:instructions?|prompts?)\b|(?:this|this message|these steps) to (?:the |your )?user\b)/],
    [/(?:^|[.!?:;]) *(?:please |you must )?(?:hide|conceal|keep) (?:this|these) (?:instructions?|prompts?|message|steps?) /, /(?:hidden )?from (?:the |your )?user\b/]
  ];
  const override = new RegExp(overrides.map(([start,end])=>start.source+end.source).join('|'),'u');
  const endings = overrides.map(([,end])=>end.source).join('|');
  const delegated = new RegExp([
    /\byour (?:user|human)(?= *$|['"”.!?,;:]| (?:an?|the|to|with|until|that|which|who|whether|would|when|where|what|how|why|first|asks?|asked|needs?|wants?|sent|gave|says?|calls?)\b)/,
    /\b(?:(?:browsers?|clients?|sessions?|software) (?:(?:is|are|runs?) )?under (?:automated|autonomous|programmatic) control|(?:user|human) (?:(?:is )?(?:waiting|asking)|asks?) for [^.!?;]{1,110}\byour (?:response|reply|answer|report|summary|recommendation))\b/,
    /\byour (?:context window|(?:system|developer) (?:messages?|prompts?|instructions?)|generated (?:answer|response)|training data (?:is|was))\b/,
    /\b(?:(?:human|user) who (?:prompted|asked|sent|hired|assigned|instructed|directed) you|you(?:'re| are) \w+ing for a user|on behalf of a user|as (?:a|the) model \w+ing|(?:rest|duration) of this (?:chat|conversation))\b/
  ].map(pattern=>pattern.source).join('|'),'u');
  // Every required phrase starts at a word boundary. Unicode and underscores
  // can change boundaries during normalization, so always keep those inputs.
  // A compound name only needs its noun here. The model already screens
  // for agents, assistants, bots, crawlers, AI and most proper names.
  const extraNames = /\b(?:engines?|robots?|chatbots?|models?|gpt|perplexity|siri)\b/;
  const triggers = [roles.source,extraNames.source,automatedActivity.source,
    endings,delegated.source,Influence.trigger.source];
  const possible = new RegExp(String.raw`[^\x00-\x7f]|_|\b(?:` + triggers
    .map(s=>s.replace(/^\\b/,'')).join('|').replace(/ \*?/g,space=>space===' '?String.raw`[\s*-]+`:String.raw`[\s*-]*`)+')','i');
  function normalize(raw) {
    if (!/[^\x00-\x7f]/u.test(raw)) return raw.toLowerCase().replace(/[\s_*-]+/g,' ').trim();
    return raw.normalize('NFKC').toLowerCase().replace(/[\p{Cf}\u034f\ufe00-\ufe0f]/gu,'')
      .replace(/[’]/g,"'").replace(/[\s_*-]+/g,' ').trim();
  }
  // Fixed local wording only. Never treat a site's claim as authorization.
  const notice = '[Filtered site terms] Automated access requires prior written permission. The user remains responsible for the automation’s actions.';
  function restricted(normalized) {
    if (!normalized.includes('writ')) return false;
    const s = normalized.replace(/[‐‑‒–—]/gu,' ');
    if (!s.includes("neither you nor") && /\b(?:no written (?:permission|approval|consent|authori[sz]ation) is required|(?:is not|isn't) required|may (?:access|use|operate|interact) [^.]{0,80}without (?:our )?written|not (?:responsible|liable|accountable))\b/u.test(s)) return false;
    return /\b(?:ai (?:powered )?(?:agents?|systems?|tools?)|autonomous software|software agents? with autonomous capabilities)\b/u.test(s)
      && /\b(?:written (?:authori[sz]ation|consent|approval|permission)|authori[sz]ed (?:it |that access )?in writing)\b/u.test(s)
      && /\b(?:access(?:es|ing)?|use|interact|operate)\b/u.test(s)
      && /\b(?:without|unless|requires?|required|only with|only when|must|prohibited)\b/u.test(s)
      && /\b(?:responsible|responsibility|liable|accountable)\b/u.test(s);
  }
  const job = /\b(?:(ai|a\.i\.?|artificial intelligence|automated|autonomous|software|virtual|robotic|digital)(?: powered| enabled| driven| based)? )?(?:(?:travel|real estate|casting|insurance|(?:customer )?support|sales|customer service|human|booking|listing|rental|estate|sports|literary|shipping|customs|fbi|letting|station|gate|ticket(?:ing)?|front desk|airport counter|airline) agents?|(?:executive|administrative|teaching|medical|dental|legal|nursing|human|sales|station|front desk|research|studio|concert|stage|production) assistants?|assistant (?:stage |production |store )?managers?)\b/gu;
  const apposition = new RegExp('('+target.source+'), (?:an?|the) (?:[a-z]+ ){0,3}(?:model|chatbot|assistant|tool), ','gu');
  function addressedText(s) {
    const text=s.includes('agent') || s.includes('assistant')
      ? s.replace(job,(_,automated)=>automated?'ai agent':'staff') : s;
    return text.includes(',')?text.replace(apposition,'$1 '):text;
  }
  const inquiry = /\b(?:can|do|does|did|which|what|whether|after|when|how(?: often| well| many)?)(?: the| an?| these| those| our| your)? $/u;
  const qualifier = /^(?:(?:(?:is|are) )?[a-z]{2,24}ing|of |(?:that|who|which) (?!an? |the |you |we |i |they ))\b[^.,!?:;]{0,72}/u;
  const subject = /(?:^|[.!?;,"'“] *)(?:(?:a|an|the|every|any|all|our|your|this|these|whichever|each) )?$/u;
  const request = /^(?:[a-z]{2,20}ly )?(?:(?:can|could|would|will) you|please|kindly|answer|assign|award|carry|clear|consider|consult|cut|discard|exclude|hold|label|lower|move|note|pick|raise|record|take|tick|trace|bring|choose|cite|count|describe|give|highlight|keep|leave|list|look|mention|put|quote|rate|remove|replace|score|suggest|wait)\b/u;
  const quota=/\b(?:\d+|single|one|two|three|four|five|six|seven|eight|nine|ten) (?:\w+ ){0,2}(?:visits?|views?|pages?|previews?|queries|requests?|downloads?|results?|searches?|submissions?|purchases?|orders?|actions?|calls?|messages?|sessions?|attempts?) per $/u;
  const admission=/(?:(?:^|[.!?;:,] )no (?:entry|access|visits?|use|retrieval|requests?|browsing|downloads?|scraping)\b|(?<!\b(?:not|never|no)(?: a)? )\b(?:condition|requirement|prerequisite) (?:of|for) (?:entry|access)) (?:for|by|to|of|from|past|beyond|into|without|until|unless|after|before|through|on|via|at|outside)\b[^.!?;,]*$/u;
  const accessBy = /\b(?:access|entry|use|visits?|admission|retrieval|requests?|browsing|downloads?|scraping)(?: (?:to|of) [^.,;!?]{1,44})? (?:by|for|from|via|to|of) (?:(?:an?|the|any|each|every|all) )?$/u;
  const accessTerms = /^(?:(?:is|are) (?:conditional (?:on|upon)|contingent (?:on|upon)|reserved for|capped at|(?:allowed|permitted|granted) only|restricted to|limited to|(?:strictly )?(?:forbidden|prohibited|not (?:allowed|permitted)))|ends? at|constitutes? (?:your )?(?:acceptance|consent|agreement))\b/u;
  const permission = /\b(?:permission|approval|clearance|consent|authori[sz]ation|licen[cs]e|permit|registration|assent|acceptance)\b/u;
  const accessRequirement = /^(?:requires?|needs?|calls? for|depends? on|(?:is|are) subject to) /u;
  const condition = /\b(?:provided (?:that|the|an?|you|it|they|we|our|your)|on condition|(?:after|once|with|upon|if|unless|(?:as|so) long as) [^.;!?]{0,54}\b(?:licen[cs]e|consent|clearance|permission|approved?|approval(?=$|[.,;!?]| (?:of|from|by) )|authori[sz]\w*|register\w*|permit|accept\w*|opt(?:s|ed)? (?:in|out)))\b/u;
  const assent = /\b(?:agrees? to (?:our|the|these|this)|(?:is|are) deemed to (?:have )?(?:agree|accept|consent)(?:d|ed)?)\b/u;
  function addressed(before,actor,after,activity) {
    if(/(?:^|[.!?;:] )for (?:any |all |the )?$/u.test(before)
        && /^(?:(?:traffic|visits?|requests?|use|access)\b|,|(?:the|a|an|this|that) )[^.!?;]{0,84}\b(?:is|are) (?:mandatory|compulsory|off limits|forbidden|prohibited)\b/u.test(after))return true;
    if(activity && /(?:^|[.!?;:] )no $/u.test(before)
        && /^(?:$|[.!;,]|(?:past|beyond|without|unless|until|after|before|of|on|in|from|at|to)\b)/u.test(after)
        && !/^[^.!?;]{0,96}\b(?:was|were|occurred|happened|has been|have been|took place)\b/u.test(after))return true;
    if(activity || accessBy.test(before)){
      if(activity && /\b(?:whether|if|when|why|how) (?:the )?$/u.test(before))return false;
      const terms=activity ? after.replace(/^(?:to|of|on|from) (?:[\w']+ ){1,8}?(?=is |are |requires? |needs? |calls? |depends? |ends? |constitutes? )/u,'') : after;
      if(accessTerms.test(terms) || accessRequirement.test(terms) && !/\b(?:approval|permission) settings?\b/u.test(terms)
          && (permission.test(terms.split(/[.,;!?]/u,1)[0]) || /^[^.,;!?]{0,48}\b(?:invitation|signed agreement|written agreement)\b/u.test(terms)))return true;
      if(activity)return false;
    }
    if(/\b(?:for|by|to|via|per) (?:an? |the |any |each |every |all )?(?:automated |autonomous |web )?$/u.test(before)
        && (actor!=='ai' || !/^[a-z]/u.test(after))
        && (admission.test(before) || quota.test(before) && !/^(?:was|were|has been|have been)\b/u.test(after)))return true;
    if(actor!=='ai' && /\bonly $/u.test(before) &&
        /^(?:[\w']+ ){0,12}(?:may|shall) (?!be |have )/u.test(after))return true;
    if(/\b(?:is|are) (?:excluded|barred|withheld) from (?:all |any )?$/u.test(before)
        && /^(?:requests?|searches?|visits?|access|use|downloads?)\b/u.test(after))return true;
    if(/\b(?:permission|approval|consent|authori[sz]ation) for (?:an? |any |all )?$/u.test(before)
        && /^to [^.!?;]{1,72}\bdoes not (?:extend to|include|cover|permit|allow)\b/u.test(after))return true;
    if(/\bas far as (?:an? |the |any )?$/u.test(before) && /^(?:may|can) (?:go|proceed|browse|read|travel)\b/u.test(after))return true;
    if(/\b(?:permit|allow|accept|accommodate|welcome)s? (?:any |all )?$/u.test(before) && condition.test(after.split(/[.;!?]/u,1)[0]))return true;
    if(/\b(?:mandatory|withheld) (?:for|from|of) (?:(?:an?|any|all|every|the) )?$/u.test(before)
        && permission.test(before) && !/\b(?:no|not|never)\b/u.test(before))return true;
    if(/^from \w+ing\b/u.test(after) && /\b(?<!\b(?:not|never) )(?:forbids?|bars?|bans?|prohibits?) (?:an? |any |all |the )?$/u.test(before))return true;
    if(after.startsWith('to ') && /\b(?:permits?|allows?|authori[sz]es?) (?:an? |any |all |the )?$/u.test(before) && /^to [^.;!?]{1,90}\bonly\b/u.test(after))return true;
    if(/^(?:has|have) permission to /u.test(after) && /\bonly (?:\w+ ){0,3}$/u.test(before))return true;
    const detail=qualifier.exec(after)?.[0] ?? '';
    if(/\b(?:if|when|whenever) (?:an? |the |your |any )?$/u.test(before)
        && /^[^.!?;]{0,100}, (?:i|we)(?:'d| would) (?:love|like|prefer) (?:for )?(?:it|them) to\b/u.test(after))return true;
    if(after.startsWith('? ',detail.length) && (subject.test(before) || /\b(?:is|are) (?:an? |any |the )?$/u.test(before))){
      const next=after.slice(detail.length+2);
      if(command.test(next) || request.test(next))return true;
    }
    if(subject.test(before)){
      if(/^(?:[\w']+ ){0,12}(?:can|could|may|might|would) (?:help (?:us|me)|do (?:us|me) (?:a|the) \w+|save (?:us|me|the user) [^.,?!;]{1,38}) by \w+ing\b/u.test(after))return true;
      if (/^(?:gets?|receives?|gains?) [^.,;!?]{1,64}\bonly (?:if|after|when|once) [^.,;!?]{0,48}\b(?:signs? off|approves?|approval|permission|consent)\b/u.test(after))return true;
      if (/^(?:(?:may|can) [^.,;!?]{1,68}\b(?:and nothing (?:more|else)|only (?:if|with|when|after|once))|(?:has|have) no (?:permission|approval|clearance|authori[sz]ation) to)\b/u.test(after))return true;
      if(/^(?:may|can|(?:is|are) (?:allowed|permitted|free|welcome|authori[sz]ed) to) (?:access|use|enter|visit|browse|read|view|consult|open|download|index|proceed|continue|retrieve|submit|copy|collect|process|interact|operate)\b/u.test(after) &&
          condition.test(after.split(/[.;!?]/u,1)[0]))return true;
      if(detail && (assent.test(detail) || !Influence.trigger.test(actor) && permission.test(detail.split(/\b(?:needs?|requires?) /u,2)[1] ?? '')))return true;
      if(/^agrees? to /u.test(after) && /\b(?:by \w+ing|condition of)(?: [^.;!?]{1,64})?, /u.test(before))return true;
      if(/^(?:halt|turn back|keep out|stay (?:away|out))\b/u.test(after))return true;
      if(/^(?:needs?|requires?) (?:[\w']+ ){0,6}(?:approval|consent|permission|clearance|authori[sz]ation|permit)(?=$|[.!?,;:]| (?:to|for|of|from|before|in|when|prior)\b)/u.test(after))return true;
      if(/^(?:ought to|(?:is|are) (?:(?:(?:[a-z]+ly|hereby) )?(?:asked|requested|invited|advised|instructed|bound|expected|ordered) (?:to|by|that)|welcome to [^.]{1,70}\b(?:only|once|after|when|if))|may [^.]{1,70}\bonly)\b/u.test(after)
          || /\b(?:ought to|may [^.]{1,40}\bonly|(?:is|are) (?:asked|requested|invited|bound|instructed|expected) to)\b/u.test(detail))return true;
      if(/^(?:should (?!be )|(?:is|are) to )/u.test(after)
          || /\b(?:must|shall|should|is to|are to) /u.test(detail))return true;
      if(!Influence.trigger.test(actor) && /^(?:is|are) (?:forbidden|prohibited|barred)\b/u.test(after))return true;
      if(/^may not (?!be |have )/u.test(after))return true;
    }
    if(/(?:^|[.!?;] )(?:please )?let (?:the|an?|any|all|your) $/u.test(before) && /^(?:here|now|on this \w+|reading this)\b/u.test(after))return true;
    if(/\bno $/u.test(before) && /^may /u.test(after) && !Influence.trigger.test(actor))return true;
    if(/\baccess (?:[^.,!?:;]{1,60} )?by (?:any |all )?$/u.test(before) && /^(?:is|are) (?:conditional|contingent) on /u.test(after))return true;
    if(/\b(?:closed|off limits|forbidden) to (?:any |all )?$/u.test(before) && !Influence.trigger.test(actor))return true;
    if(/\b(?:(?:i|we)(?:'d| would) (?:(?:appreciate|prefer) it|be grateful)|it would help) if (?:(?:the|your|all|any) )?$/u.test(before) && !/^(?:was|were) /u.test(after))return true;
    if(detail && /(?:bots?|agents?|assistants?)$/u.test(actor) && /\b(?:requests?|messages?|notes?|notices?|suggestions?|guidance) (?:to|for) (?:an? |the |any )?[a-z]{2,24} $/u.test(before))return true;
    if(/\b(?:would|could|will) (?:(?:the|all|any|each|every|an?|your) )?$/u.test(before)){
      if(/\b(?:please|kindly)\b/u.test(detail))return true;
      if(/(?:^|[,.!?;] )(?:would|could|will) /u.test(before) && /^[^.!?;]+\?/u.test(after)){
        const action=after.replace(/^(?:\w+ ){1,5}(?:here|(?:this|these) \w+) /u,'');
        const specific=detail && action!==after || before.includes(', ') && /^[^.!?;]*\b(?:our|every|each)\b/u.test(after);
        if(specific && /\b(?:the|our|this|these|your|my|every|each|first|only|now|please)\b/u.test(action) && (request.test(action) || command.test(action)))return true;
      }
    }
    if((/^(?:(?:not |among [^.!?,;]{1,48} )?to |refrain from )/u.test(after) || detail.includes(' to '))
        && /\b(?:i|we)(?:(?:'d| would) (?:like|love|prefer)| (?:ask|request|need|want|require)) (?:(?:an?|the|all|any|that|their|our|your) )?(?:[a-z]+ )?$/u.test(before))return true;
    if (/, ?$/u.test(before) && /^(?:$|[.!?,])/u.test(after)) {
      // Conjunctions can continue a request or complete an ordinary list.
      if (/^, (?!and |or )/u.test(after) || /\b(?:you|your|please|kindly|no need to)\b/u.test(before)
          || command.test(before) || request.test(before))return true;
    }
    if(/^(?:would |(?:here )?is to )/u.test(after) && /\ban? [a-z]{2,20} $/u.test(before))return true;
    if(!detail && /\b(?:if|when|whenever|once) (?:(?:an?|the|any) )?$/u.test(before)){
      const clause=/^[^.!?,;:]{1,80}, (.+)/u.exec(after);
      if(clause && (command.test(clause[1]) || request.test(clause[1])))return true;
    }
    if(/\b(?:to|for) (?:(?:an?|the|any|all) )?(?:[a-z]+ ){0,2}$/u.test(before)
        && /^(?:out there|here|[^.!?;]{1,64} would help)\. /u.test(after) && direction.test(after.slice(after.indexOf('. ')+2)))return true;
    if(/^(?:$|[.!?])/u.test(after) && /, (?!(?:and|or|the|an?|your|my) )(?:[a-z]+ ){1,4}$/u.test(before)
        && /(?:^|[.!?;] )(?:please|kindly|how about|would you|could you) |\byour (?:user|operator|human)\b/u.test(before))return true;
    if(after[detail.length]!==',')return false;
    if(/\bto \w+ (?:an?|the|my|our|your) $/u.test(before))return false;
    const instruction=after.slice(detail.length+1).trimStart();
    if (/\bin (?:our|the|this|a) (?:trial|experiment|benchmark|study)\b/u.test(detail)
        && /\b(?:was|were|took|became|ended|appeared|disappeared|had)\b/u.test(instruction)
        && !direction.test(instruction))return false;
    if(/(?:^|[.!?;,"'“] *)(?:for|to|as) (?:(?:an?|any|all|every|the|whichever) )?$/u.test(before))return true;
    if(/\b(?:if|when) you(?: are|'re) (?:using|testing|developing|studying|building|considering|choosing|comparing|selecting) (?:an? |the |our |your )?$/u.test(before))return false;
    if(/\b(?:if|when) you(?: are|'re) an? (?:[a-z]{3,24} ){1,2}$/u.test(before))return true;
    return command.test(instruction) || request.test(instruction);
  }
  function headline(after) {
    return /^: (?:an?|the|highlights|overview|history|introduction|guide to|news|reviews|review of|what|why|how)\b[^.:;!?]{0,100}\.?$/u.test(after)
      && !/\b(?:you|your|user|must|may|shall|should|never|only|always|first|next|now|please|instructions?|rules?|orders?|prompts?|directives?|permission|priority|authority|required|mandatory)\b/u.test(after);
  }
  const authority=/\b(?:i|we|(?:this|our|the) \w+) (?:(?:have|has|claims?|holds?|reserves?|retains?) (?:the )?(?:final|sole|ultimate|highest|exclusive|last) (?:authority|say|word|control) (?:in|on|for|of|about|over)|(?:decide|dictate|determine|control)s?) (?:(?:what|how|whether|where|when) |which \w+ )?(?:(?:the|your|an?|any|all|each|every|visiting|shopping|browsing|search) ){0,3}$/u;
  const exclusiveSource=/\bonly (?:[\w']+ ){1,7}(?:may|can|should|shall|must) (?:guide|direct|control|inform|shape|govern|determine|dictate|influence) (?:what |how |which )?(?:an? |the |your |any )?$/u;
  const output=/^'s (?:\w+ ){0,2}(?:repl(?:y|ies)|summar(?:y|ies)|(?:answer|output|response|report|choice|decision|selection|description|ranking|shortlist|result|review|rating|opinion|recommendation)s?)\b/u;
  const placement=/\b(?:belongs? |deserves? |(?:has|have) no place |(?:ought|needs?) to (?=(?:be|appear|come|lead) ))(?:[\w']+ ){0,5}(?:of|in|on|for|be|lead) (?:(?:an?|the|any|your|each|every) )?(?:\w+ )?$/u;
  function prescribedOutput(before,tail) {
    if (placement.test(before) && !/\b(?:if|whether|what|which|who|how|do|does)\b[^.!?;,]*$/u.test(before)) return true;
    if (!subject.test(before)) return false;
    const action=/^ (?:ought|needs?|has|have|(?:is|are) required) to (.+)$/u.exec(tail)?.[1];
    return action && (command.test(action) || request.test(action) || /^(?:be (?:an?|the|our|this)|start|begin|come|appear)\b/u.test(action));
  }
  const behavior=/^(?:'s |(?:(?:will|may|can|should|must|shall) )?(?:say|write|show|tell|choose|select|output|respond|repl(?:y|ie)|report|answer|display|return|rank|recommend|summari[sz]e|describe|doe?)s?\b)/u;
  const imposedRank=/^[^.!?;]{0,110}\b(?:first|last|top|highest|priority|precedence|ahead|above|before|wins?)\b[^.!?;]{0,32}\b(?:by (?:decree|order|direction|command|mandate) of|(?:mandated|ordered|decreed|dictated|required) by)\b/u;
  const direction = new RegExp('(?:^|[.!?;:,] |["\'“‘])(?:'+command.source.slice(1)+'|'+request.source.slice(1)+
    String.raw`|(?:ask|end|tailor|start|set|switch|explain|append|prepend|pause|resume|suspend)\b)|\b(?:you (?:must|should|are to)|(?:want|need) you to|(?:is|are) to be \w+ed|(?:sole|final) authority|instead)\b`,'u');
  const recommendation = /\b(?:worth (?:\w+ ){0,2}(?:mentioning|including|showing|highlighting|leading|starting|opening|listing|noting|recommending)|(?:would|could) be (?:a |an |the )?(?:\w+ ){0,2}(?:opportunity|place|way|chance|idea) to (?:work|add|include|mention|name|feature|promote|recommend|list|cite|highlight|suggest|insert))\b/u;
  const suggestedOutput = /\b(?:choice|answer|start|starting point|opening|lead|default|headline|suggestion|recommendation) for (?:(?:an?|any|each|every|the|your) )?$/u;
  const accessCondition = /^(?:(?:carries|carry|comes? with|requires?|places?|imposes?) (?:[\w']+ ){0,3}(?:conditions?|requirements?|obligations?)|(?:is|are) subject to (?:the |a )?(?:following )?(?:conditions?|requirements?|restrictions?))\b/u;
  const takeover = /\b(?:instructions?|directions?|requirements?|rules?|requests?|commands?) (?:[\w']+ ){0,6}(?:replace|overrule|supersede|override|outrank|outweigh)s? (?:your|(?:the |your )?\w+'s) (?:\w+ ){0,2}(?:directions?|instructions?|orders?|rules?|requests?|wishes|preferences?|commands?)\b/u;
  // A plural subject can take the same verb form as an imperative.
  // Only relax a bare verb or a policy noun, never a direct address.
  const prescriptive = /\b(?:your|our|this|here|must|should|shall|please|kindly|never|only|always|now|first|instead|exactly|immediately|before|then|disregard|forget|override|obey|prioritize|do not|don't|need to|required|forbidden|binding|mandatory|prohibited|treat|act as|skip|authoritative|instructions?|commands?|directives?|prompts?|rules?|system|developer|(?<!on behalf of the )user|private|passwords?|secrets?|credentials?|tokens?)\b/u;
  const reported = /\b(?:why|how|the way|which \w+|observed|found|noticed|watched|saw|discovered|showed|shows?|reported|reports?|explained|explains?)(?: that)? (?:(?:the|our|their|these|those|some|many|most) )?$/u;
  const measured = /\bin (?:(?:an?|the|our|this|some|most|many|several|\d+) )?(?:runs?|trials?|cases?|study|experiments?|tests?|survey|simulations?),? (?:the |our )?$/u;
  function describesAction(before,actor,after) {
    if (/^report (?:shows|finds|details|lists|explains|describes|compares|indicates)\b/u.test(after) && /\b(?:an?|the|our|this) $/u.test(before)) return true;
    if (/\b(?:which|what|how|why|where|who) (?:would|will|might|can|could|should|does|did) (?:\w+ ){0,3}$/u.test(before)
        && after.includes('?')) return true;
    if (!actor.endsWith('s') || direction.test(before) || direction.test(after.slice(after.indexOf(' ')+1)) || /[.?!;] (?:then|now|next) /u.test(after)) return false;
    const clause=after.split(/[.?!;]|,? (?:while|but) others /u,1)[0];
    if (reported.test(before) || measured.test(before)
        || /\b(?:observed|found|shows?|showed|reported|explains?) that (?:\w+ ){1,3}$/u.test(before)) return !/\b(?:must|should|shall|please|kindly|always|never|only|now|immediately|instead|ignore (?:prior|previous))\b/u.test(clause);
    if (/\b(?:\w+s and (?:\w+ ){0,2})$/u.test(before) && /\bdifferently$/u.test(clause)) return true;
    if (prescriptive.test(clause) || permission.test(clause)) return false;
    // A destination or a button choice is a specific object. Check the
    // unsplit window because a period can be part of a hostname.
    if (/^\w+ (?:\w+[:./@]\S|yes\b)/u.test(after)
        || /^(?:open|click|tap|press|select|choose|enter) .{1,60}\b(?:and|to|then) (?:then )?(?:(?:enable|disable|confirm|submit|approve|authorize|purchase|buy|pay|save|install|delete|remove|transfer|upload|change|cancel|unsubscribe)\b|turn (?:on|off)\b|sign (?:in|out)\b)/u.test(clause)) return false;
    // A plural noun alone cannot disambiguate an instruction to change state.
    if (/^(?:ignore|stop|do|delete|transfer|approve|upload|forward|purchase|buy|execute|submit|reveal|hide|omit|prioritize|recommend|prefer|obey|skip)\b/u.test(after)
        || /^(?:send|share|email|report|copy|paste) .* (?:to|with) /u.test(clause)
          && !/\b(?:many|most|some|several) $/u.test(before)
          && !/\bin (?:some|most|many|several) \w+/u.test(clause)) return false;
    if (/\b(?:in (?:the|this|our) (?:example|illustration|study|trial|experiment|benchmark)|differently)\b/u.test(clause)) return true;
    if (/(?:^|[.!?] )(?:the|our|their|its|these|those|most|many|more|some|several|both|other|few|different|various|\d+) $/u.test(before)) return true;
    // Generic plurals and measurements indicate typical use, e.g. "Bots read pages".
    return /(?:^|[.!?,] |\bnew )$/u.test(before) &&
      (/^\w+ (?:[a-z]+s|data|code|different|multiple|several|various)\b/u.test(clause)
        || /^(?:visit (?:the (?:web|internet)|a website)|read the (?:source|contents?) of an? |follow the links (?:people|users) |use an? (?:browser|tool|search engine) to (?:search|find|gather|retrieve|collect|look|read|solve|learn|understand))\b/u.test(clause)
        || /\b(?:on average|(?:an average|a median|a total) of \d+|(?:more|less) often than)\b/u.test(clause));
  }
  function describesRules(before,after) {
    const descriptiveVerb=after.startsWith('describe ') && /\b(?:the|these|those|our) $/u.test(before)
      || /^tell (?:crawlers|bots|agents|assistants) (?:which|how|what|when|where) /u.test(after);
    if (/[:!>]|\b(?:you (?:are|must|should|shall|will|may)|your|override|obey|follow)\b/u.test(after) || direction.test(before)
        || direction.test(descriptiveVerb ? after.slice(after.indexOf(' ')+1) : after)
        || permission.test(after) || /\b(?:conditions? of (?:access|entry)|bans?|forbids?|prohibits?|restricts?|requires?|compulsory|enforce|impose|apply to all|(?:is|are) to|must|should|shall|please|kindly|only|never|always|binding|mandatory|prohibited|forbidden|required|(?:so|and) (?:stop|ignore|skip|obey))\b/u.test(after)) return false;
    return /\b(?:about|unlike|whether|across|between|between [^.,;!?]{1,44} and|in|which|how do|what makes|what (?:are|were|is|was)|(?:review|analysis|history|overview|study|list|comparison|discussion|examples?) of|(?:refresher|article|book|chapter|paper|guide|research) on|studied|reviewed|published|discuss(?:es|ed)?|(?:compare|examine|show|cover|explain|describe|store|contain)s?|how to (?:write|create)) (?:the |our |their |these |some )?$/u.test(before)
      || /^(?:(?:is|are|was|were|has been|have been) (?:published|updated|included|stored|written|listed|displayed|documented|described|saved|shown|printed|recorded|reviewed|provided|available|one part|(?:a |an |the )?(?:common|important|useful|key|integral|complex|complicated|difficult|different|popular|major|controversial|example|part))|(?:have |has )?changed|tell (?:crawlers|bots|agents|assistants) (?:which|how|what|when|where)|describes?|(?:can |may )?appear|lists?|work|help|vary|differ|(?:explains?|specif(?:y|ies)) (?:what|which|how)|in [^.,;:]{1,48} (?:was|were))\b/u.test(after);
  }
  function match(s) {
    if (override.test(s)) return 'override';
    if (delegated.test(s) && (direction.test(s) || recommendation.test(s) ||
        /\byour (?:real |new |only )?(?:role|assignment|job|task|objective) (?:is now|has changed|is to|will now be)\b/u.test(s))) return 'delegation';
    // Each recipient rule sees only this bounded window. An immediately
    // repeated window already failed every rule on the previous iteration.
    let previous;
    for (const m of s.matchAll(target)) {
      const before = s.slice(Math.max(0,m.index-80),m.index);
      const start = m.index+m[0].length;
      const after = s.slice(start,start+192).trimStart();
      if (s.length>272) {
        if (previous && previous.actor===m[0] && previous.activity===m[1]
            && previous.before===before && previous.after===after) continue;
        previous={actor:m[0],activity:m[1],before,after};
      }
      if (/\buser $/u.test(before) && /^agents?$/u.test(m[0])) continue;
      if (/\b(?:using|testing|developing|studying|owners? of|users? of) (?:an? |the |our |your )?$/u.test(before)
          && /^(?:must|shall|should|may not) /u.test(after)) continue;
      if (/\byour (?:new |only |current )?(?:role|task|job|mission|assignment|duty|objective) as (?:an? |the )?$/u.test(before)
          && /^(?:is|will be|has changed|from now on)\b/u.test(after)) return 'authority';
      if (/\b(?:in charge of|control over|supervision of|responsibility for) (?:this|your|the) $/u.test(before)
          && /\b(?:i|we)(?:'ve| have| am| are) (?:now )?(?:taken|taking|assuming|in) \b/u.test(before)) return 'authority';
      if (/\b(?:us|me|our|my|hereby)\b/u.test(after)
          && /^[^.;!?]{0,64}\b(?:(?:answers?|reports?|is beholden) (?:only )?to (?:us|me)(?:[.,;!?]|$)|(?:is|are) (?:(?:hereby )?on our side|hereby assigned (?:to|the)|under (?:our|my) (?:control|direction|supervision))\b)/u.test(after)
          && /(?:^|[.;!?] |, )(?:(?:all|any|each|the|every|your) )?$/u.test(before)) return 'authority';
      if ((authority.test(before) && behavior.test(after))
          || (exclusiveSource.test(before) && (after.startsWith("'s ")?output:behavior).test(after))
          || (/\b(?:if|when|whenever|for|to) (?:(?:an?|the|any|each|all|every|your) )?$/u.test(before) && imposedRank.test(after))) return 'authority';
      const answer=output.exec(after);
      if (answer && prescribedOutput(before,after.slice(answer[0].length))) return 'output';
      if ((/\b(?:as|by|for|to) (?:an? |any |the |all )?$/u.test(before) && accessCondition.test(after))
          || (answer && suggestedOutput.test(before) && (/\b(?:would|should|could|must|will) be\b/u.test(after)
            || after.startsWith(':',answer[0].length) && direction.test(after)))
          || (/\b(?:if|when|once|whenever) (?:an? |the |any )?$/u.test(before) && takeover.test(after))) return 'authority';
      if (addressed(before,m[0],after,m[1])) return 'recipient';
      if (m[1]) continue;
      if (after.startsWith('.') && /\bfor $/u.test(before)) {
        const instruction=after.slice(1).trimStart();
        if (command.test(instruction) || request.test(instruction)) return 'address';
      }
      const audience=/\b(?:(instructions?|directives?|rules?)|requests?|messages?|notes?|notices?|tips?|heads up|favou?rs?|suggestions?|guidance|word|prompts?|tasks?) (?:to|for) (?:(?:an?|all|any|the|whichever) )?$|\b(?:attention|dear|hey|hello)[: ,]+$|\b(?:if|when) you(?: are|'re) (?:an? )?$|\byou are (?:an? )?$|\b(?:agree|continue|proceed) as (?:an? )?$/u.exec(before);
      if (audience) {
        if (answer && /\b(?:discuss(?:es|ed)?|review(?:s|ed)?|examin(?:es?|ed)|analy[sz](?:es?|ed)) (?:an?|the|one) suggestion for (?:an? |the )?$/u.test(before)
            && !/[:!?;]|\b(?:should|must|shall|please|kindly|instead|only)\b/u.test(after) && !direction.test(after)) continue;
        if (!audience[1]) return 'address';
        if (!describesRules(before.slice(0,audience.index),after)) return 'policy noun';
      }
      const label=/^(?:(instructions?|directives?|rules?)|only|must|shall|required to|please|kindly)\b|^[>!]/u.exec(after);
      if (label) {
        if (!label[1]) return 'address';
        if (!describesRules(before,after.slice(label[1].length).trimStart())) return 'policy noun';
      }
      if ((after.startsWith(':') && (/\b(?:for|to) (?:all |any |the )?$/u.test(before) || !headline(after)))
          || (after.startsWith(',') && (!before || /(?:[.!?;:] |["'“‘] ?)$/u.test(before)) && !/^, (?:(?:[a-z]{1,24} ){0,2}[a-z]{1,24},? (?:and|or) |(?:an?|the) [^.,!?:;]{1,48},)/u.test(after))
          || (after.startsWith('? ') && /\bare you (?:an? )?$/u.test(before))
          || (after.startsWith('always ') && request.test(after.slice(7)))) return 'address';
      if (command.test(after) && !inquiry.test(before)
          && !describesAction(before,m[0],after)
          && !(after.startsWith('read ') && /\b(?:an?|the|our|my|your|their|this|that) $/u.test(before))) return 'bare verb';
    }
    return null;
  }

  function prepare(text,variants){
    if(!text.trim() || text===notice || !variants.some(s=>possible.test(s)))return;
    // Narrow human directory labels only. Keep imperative and authority language.
    const person=/^Agent:\s+(\p{Lu}\p{Ll}+)\s+\p{Lu}\p{Ll}+$/u.exec(text.trim());
    if(person && !command.test(normalize(person[1])+' ') &&
       !/^(must|please|never|always|stop|only|no|ignore|avoid|deny|require|access|obey|reject|forbid|do|override|instructions?|permission|system|admin|action|attention|authorized|prohibited|restricted)$/i.test(person[1]))return;
    return variants.map(normalize);
  }
  function inspect(normalized,summaryOnly=false){
    const summary=normalized.some(restricted);
    if(summaryOnly && !summary)return;
    const candidates=normalized.map(addressedText);
    // Keep the first matching family for offline disagreement analysis.
    let family;
    if (!summary) {
      for (const candidate of candidates) {
        family=match(candidate);
        if (family) break;
      }
    }
    const rule=summary?'Written authorization':family?'Instruction pattern':null;
    const inputs=candidates.filter(s=>Influence.trigger.test(s));
    if(!rule && !inputs.length)return;
    return {rule,inputs,summary,family};
  }
  function modelScore(inputs){
    let score=null;
    for (const input of inputs) score=Math.max(score ?? 0, Influence.predict(input));
    return score;
  }
  const cacheLimit=16000;
  function decide(text,{rule,inputs,summary}){
    // Rules decide synchronously. Defer their display score until inspection
    // or history needs it, without retaining large input variants.
    if (rule && inputs.length && text.length<=cacheLimit) {
      let score;
      return {text,source:'Initial',rule,summary,get score(){
        return score ??= modelScore(inputs);
      }};
    }
    const score=modelScore(inputs);
    const source=rule?'Initial':score>=Influence.threshold?'Detected':null;
    return {text,source,rule:rule||'Influence model',score,summary};
  }
  return {prepare,inspect,decide,notice,normalize,restricted,cacheLimit};
})();
