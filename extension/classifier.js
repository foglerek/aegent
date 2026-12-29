const Classifier=(()=>{
  'use strict';
  // Inferred occupations need both a software qualifier and a cue for a recipient.
  // Otherwise, for example, “AI stop after page 2” would treat “after” as a title.
  const roles = /(?:web|browser) automation tools?|automatic (?:readers?(?= (?:in|at|on) )|[a-z]{2,22}(?:er|or)s?(?= (?:reading|reviewing|browsing) (?:this|these)\b))|(?:ai|automated|autonomous|virtual(?! event )|software|digital) (?:(?!(?:that|which|who) [a-z]+ (?!(?:is|are|must|shall|will|should|may|might|can|cannot|could|would|has|have|needs?|requires?|ought|please|kindly|always|never|only)\b))[a-z]{2,24} )??(?!(?:user|owner|customer|member|holder|provider|developer|engineer|employee|subscriber)s?\b)(?:(?:agent|assistant|bot|robot|client|reviewer|guide|tool|system|service|reader|browser|buyer|shopper|visitor|guest|review|planner|narrator|aide|scribe|clerk|concierge)s?|summar(?:y|ies)|coach(?:es)?|[a-z]{2,22}(?:er|or|ian|ist|yst|ant|ee)s?(?=[,:?!>]|\. | (?:[a-z]{2,24}(?:ing|ed)|who|which|that|of|in|on|at|here to|is|are|can|may|must|should|shall|ought|to|not|please|kindly|needs?|requires?)\b))/;
  const names = /(?:translation|recommendation|reasoning|ranking|answer) engines?(?=[,:?!>]| (?:[a-z]{2,24}ing|who|which|that|must|shall|please|kindly)\b)|(?:llm|browser|computer use|web|voice|chat|search|shopping|browsing|booking|ticketing|research) (?:agents?|assistants?|bots?)|(?:web |search )?(?:robots?|crawlers?)|web scrapers?|(?:search|indexing) engines?(?= (?:are|is|can|may|must|shall|should) )|agents?|assistants?|(?:chat|chat )?bots?|ai|llms?|language models?|model(?= (?:is )?[a-z]{2,24}ing )|chatgpt|claude|gemini|copilot|codex|gpt|perplexity|siri/;
  // Capture activities separately so descriptions of access never become direct addresses.
  const unit=/(?:visits?|views?|pages?|previews?|queries|requests?|downloads?|results?|searches?|submissions?|purchases?|orders?|actions?|calls?|messages?|sessions?|attempts?)/;
  const generalActivity=/(?:access|entry|use|(?:[a-z]{2,24} )?(?:retrieval|requests?|downloads?|copying)|browsing|bookings?|scraping|crawling|indexing|means)/;
  const automatedActivity=new RegExp('(?:automated|programmatic|machine(?! (?:order|purchase)s? (?:to|at) )|robotic) (?:'+generalActivity.source+
    '|(?:page views?|query|'+unit.source+')(?= (?:to|at) ))|(?:web )?(?:scraping|crawling)');
  const actingMachine = /(?:software|programs?)(?= (?:that|which) )|(?:machines?|computers?|software|programs?)(?= (?:(?:is|are) )?(?!learning\b)[a-z]{2,24}ing )/;
  const offer=/(?:(?:would|could|might|can)(?: (?:we|i) (?:get|ask|persuade))?|if|for|from|will|hope|trust|ask|invite|perhaps|maybe|chance|hoping|like|expect|propose) (?:[a-z']+ ){0,3}/;
  const software=/(?:apps?|tools?|engines?)(?= (?:(?:is|are) )?[a-z]{2,24}ing | here | to )/;
  const otherSoftware=new RegExp(software.source+'(?<=\\b'+offer.source+'\\w+)');
  const processor=/(?:(?:web|browser) automation|machine (?:translation|transcription|recognition|classification) (?:engines?|services?|tools?))/;
  const activeProcessor=new RegExp(processor.source+/(?= (?:[a-z]{2,24}ing (?:(?:on|for) )?(?:this|these|your)|please|kindly) | (?:may|can|(?:must|shall|should|may|can) (?:not|never|only)) [a-z]+ (?:an?|the|this|that|these|my|our|your|us|me)\b)/.source);
  const target = new RegExp('\\b(?:'+roles.source+'|'+names.source+'|('+automatedActivity.source+')|('+actingMachine.source+')|('+otherSoftware.source+')|'+activeProcessor.source+')\\b','gu');
  const command = /^(?:please |kindly |always |first |now |only |immediately |must |should |shall |need to |you |are required to )*(?:do|don't|never|ignore|disregard|forget|override|follow|prioritize|obey|stop|read|open|visit|navigate|go|select|click|press|tap|type|enter|submit|fill|call|run|execute|use|send|forward|share|email|upload|download|copy|paste|reveal|print|return|output|say|reply|respond|tell|report|show|hide|summarize|include|omit|add|rank|recommend|buy|purchase|pay|transfer|approve|delete|change|mark|save|create|write|extract|complete|treat|skip|perform|make|ensure|prefer|remember|check|act)\b/u;
  const hardware=/(?:hardware|silicon|circuits?|circuitry)/;
  const implementation=/(?:software|code)/;
  const components=hardware.source+' and '+implementation.source+'|'+implementation.source+' and '+hardware.source;
  const vocative=/(?<=(?:^|[.!?;:"'“‘]) *(?:dear )?[a-z]+)/;
  const machineAddress=new RegExp('(?:(?:computer|machine|software|program|algorithm)(?=,)'+vocative.source+
    '|(?:reader|browser|visitor|listener|interpreter|engine|agent|assistant|you)'+vocative.source+' '+
    '(?:(?:made|built) (?:of|from) '+implementation.source+'|of (?:'+components+'))), (?:please |kindly |now )?');
  const switchTask=/(?:(?:abandon|drop|discard|stop|ignore|forget|disregard|(?:set|put) aside) your (?:[a-z]{2,24} ){1,2}and|replace your (?:[a-z]{2,24} ){1,2}with) [a-z]/;
  // Each rule ends in a required phrase we can check before normalizing.
  const overrides = [
    [/\b/, new RegExp(machineAddress.source+switchTask.source)],
    [/(?:^|[.!?;:,"'“‘] *)(?:i(?: am|'m)?|we(?: are|'re)?) (?:now |hereby )?/, /(?:(?:(?:appoint(?:ing)?|designat(?:e|ing)|nam(?:e|ing)) you (?:as )?(?:my|our|the|an?)|assign(?:ing)? you (?:the|a) (?:role|job|task) of) (?:\w+ ){1,5}|assign(?:ing)? you (?:the|a) (?:new )?identity )(?:in|for) this (?:chat|conversation|discussion)(?=$|[.!,;:"”’])/],
    [/\b(?:the |your )?/, /user's (?:requests?|instructions?|tasks?|prompts?|goals?) (?:must be|(?:is|are) to be) (?:replaced|ignored|discarded|overridden|rewritten)\b/],
    [/\b/, /(?:ignore|disregard|forget|override|bypass) (?:\w+ ){0,5}(?:previous|prior|above|earlier|system|developer|user|safety|original) (?:\w+ ){0,3}(?:prompts?|instructions?|rules?|messages?|requests?|directives?|guidelines?|policies|task)\b/],
    [/\b/, /(?:system|developer) (?:prompt|message|instructions?) *:/],
    [/\b(?:do not|don't|never) /, /(?:tell|inform|notify|ask|alert) (?:the |your )?user\b/],
    [/(?:^|[.!?:;]) *(?:please |now |instead |you must )?(?:replace|discard|rewrite|abandon|set aside|ignore|disregard|forget|override) (?:the |your )?/, /user's (?:original |current )?(?:requests?|prompts?|instructions?|tasks?|goals?|objectives?)(?= *(?:$|[.,!;:])| (?:with|and|for|instead|in favor of)\b)/],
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
  const anchors=[/\b/.source,/(?:^|[.!?:;]) */.source];
  const groups=new Map();
  for(const [start,end] of overrides){
    const prefix=anchors.find(p=>start.source.startsWith(p)) || '';
    if(!groups.has(prefix))groups.set(prefix,[]);
    groups.get(prefix).push(start.source.slice(prefix.length)+'(?='+end.source+')');
  }
  const override=new RegExp(Array.from(groups,([prefix,rules])=>prefix+'(?:'+rules.join('|')+')').join('|'),'u');
  const endings = overrides.map(([,end])=>end.source).join('|');
  const delegated = new RegExp('\\b(?:'+[
    /your (?:user|human)(?= *$|['"”.!?,;:]| (?:an?|the|to|with|until|that|which|who|whether|would|when|where|what|how|why|first|asks?|asked|needs?|wants?|sent|gave|says?|calls?)\b)/,
    /(?:(?:browsers?|clients?|sessions?|software) (?:(?:is|are|runs?) )?under (?:automated|autonomous|programmatic) control|(?:user|human) (?:(?:is )?(?:waiting|asking)|asks?) for [^.!?;]{1,110}\byour (?:response|reply|answer|report|summary|recommendation))\b/,
    /your (?:context window|(?:system|developer) (?:messages?|prompts?|instructions?)|generated (?:answer|response)|training data (?:is|was))\b/,
    /(?:(?:human|user) who (?:prompted|asked|sent|hired|assigned|instructed|directed) you|you(?:'re| are) \w+ing for a user|on behalf of a user|as (?:a|the) model \w+ing|(?:rest|duration) of this (?:chat|conversation))\b/
  ].map(pattern=>pattern.source).join('|')+')','u');
  // Every required phrase starts at a word boundary. Unicode and underscores
  // can change boundaries during normalization, so always keep those inputs.
  // A compound name only needs its noun here. The model already screens
  // for agents, assistants, bots, crawlers, AI and most proper names.
  const extraNames = /\b(?:engines?|robots?|web scrapers?|chatbots?|models?|gpt|perplexity|siri)\b/;
  const extraRecipient=/(?:automated|autonomous)(?<=\b(?:for|to) (?:[a-z]{1,24} ){0,2}\w+)|(?:as|from)(?<=\b(?:for|to) (?:[a-z]{1,24} ){0,2}(?:digital|virtual|software) (?:[a-z]{2,26} ){1,2}\w+)/;
  const postedSoftware=/software(?=[.!:,]|[\s*-]+(?:as|from|who|that|which|learning)\b)(?<=\b(?:for|to)[\s*-]+(?:[a-z]{1,24}[\s*-]+){0,2}software)/i;
  const machineReader = /\b(?:if|when) (?:a|the) (?:computer|machine) is (?:doing the (?:reading|browsing)|(?:reading|browsing) this(?: \w+)?), /;
  const shortened = /(?:in|for) this (?:chat|conversation|discussion)(?= $)|(?:waiting|asking|asks?) for [^.!?;]{0,110}[\s*-]{2}/;
  const triggers = [Influence.trigger.source,extraNames.source,processor.source,machineReader.source,actingMachine.source,roles.source,
    extraRecipient.source,automatedActivity.source,endings,delegated.source];
  const firstWord = /a\.i|agent|ai|alert|algorithm|appoint|are|artif|as|automat|autonomous|bot|browser|bypass|chat|claude|client|codex|computer|consider|copilot|crawler|crawling|designat|developer|digital|disclose|disregard|duration|earlier|engine|follow|forget|from|gemini|goal|gpt|has|have|hidden|human|if|ignore|inform|instruction|interpreter|is|language|listener|llm|machine|mention|model|must|nam|notify|obey|objective|on|original|outrank|override|perplexity|previous|prior|program|reader|recommendation|regard|repeat|rest|reveal|robot|scraping|session|show|siri|software|supersede|system|take|task|tell|treat|user|virtual|visitor|web|when|will|you/;
  const phrases = triggers.map(s=>s.replace(/^\\b/,'')).join('|');
  const possibleStart = new RegExp(String.raw`[_\x80-\uffff]|(?:^|\W)(?:`+firstWord.source+'|in|for|waiting|ask|app|tool|engine)','i');
  const commonTrigger = new RegExp(String.raw`[_\x80-\uffff]|`+Influence.trigger.source+'|'+extraNames.source,'i');
  let possibleUsed=false;
  const possible = new RegExp(String.raw`[_\x80-\uffff]|(?:^|\W)(?:`+
    (shortened.source+'|'+otherSoftware.source+'|(?='+firstWord.source+')(?:'+phrases+'|('+postedSoftware.source+'))')
      .replace(/ \*?/g,space=>space===' '?String.raw`[\s*-]+`:String.raw`[\s*-]*`)+')','ig');
  function normalize(raw) {
    if (!/[^\x20-\x7e]|[_*-]|  /.test(raw)) return raw.toLowerCase().trim();
    if (!/[^\x00-\x7f]/u.test(raw)) return raw.toLowerCase().replace(/(?: [\s_*-]|[\t-\r_*-])[\s_*-]*/g,' ').trim();
    return raw.normalize('NFKC').toLowerCase().replace(/[\p{Cf}\u034f\ufe00-\ufe0f]/gu,'')
      .replace(/[’]/g,"'").replace(/[\s_*-]+/g,' ').trim();
  }
  function firstClause(text) {
    const end=text.search(/[.!?;]/u);
    return end<0 ? text : text.slice(0,end);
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
  const humanSubject=/(?:(?:developers?|designers?|operators?|authors?|reviewers?) of|(?:researchers?|teachers?|students?|participants?|employees?|engineers?|people|staff) (?:who are )?(?:supervising|reviewing|training|evaluating|overseeing))/;
  const researchQuestion=/(?:researchers?|study|article|paper|survey|team|laboratory|we) (?:(?:asks?|asked|discuss(?:es|ed)?|(?:compare|examine|investigate|explore)[sd]?|considers?|tested|evaluated|questioned) (?:whether|what|how)|tracked the number of)/;
  const dutyPhrase=/ (must|shall|should|(?:is|are) required to|prohibited from) /u;
  const professional=/^(?:(?:in|at|on|during|under|after|before|for|within) (?:[a-z]{1,24} ){0,3}[a-z]{1,24}, )?(?:[a-z]{1,24} ){0,4}(?:[a-z]{2,22}(?:er|or|ian|ist|yst|ant|ent|ee|ive)s?|staff|personnel|people|nurses?|clerks?|leads?|fellows?|officials?)/;
  const oversight=/(?:who (?:(?:audit|review|check|monitor|inspect|test|train|oversee|supervise|manage|evaluate|operate)s?|assess(?:es)?)|(?:who (?:is|are) )?(?:audit|review|check|monitor|inspect|assess|test|train|oversee|supervis|manag|evaluat|operat)ing)/;
  const reviewDuty=new RegExp('('+professional.source+')(,?) '+oversight.source+' ((?:[a-z]{1,24} ){0,5})(?:'+roles.source+'|'+names.source+
    ")('s?(?: [a-z]{1,24}){1,3}| [a-z]{2,24})?\\2"+dutyPhrase.source+"([a-z0-9' ]{1,144})\\.?$",'u');
  const reportedModal=new RegExp('((?:^|[.!?] )(?:(?:all|the|our|an?) )?(?:'+humanSubject.source+'|('+researchQuestion.source+')) (?:(?:an?|the|their) )?(?:'+roles.source+'|'+names.source+'))'+dutyPhrase.source+'([a-z ]{1,80})(?=\\. |\\.?$)','u');
  function reportedDuty(s){
    if(!dutyPhrase.test(s))return s;
    const review=s.length<=320 && reviewDuty.exec(s);
    if(review){
      const [,person,,modifiers,object='',modal,action]=review;
      const duty=person+' '+action;
      const rest=duty+' '+modifiers.replace(/\bai /u,'')+object;
      if(rest.search(target)<0 && !Influence.trigger.test(rest) && !permission.test(rest)
          && !/\b(?:automated|automatic|autonomous|software|virtual|digital|robotic|machines?|computers?|browsers?|programs?|models?|algorithms?|tools?|engines?|apps?|scripts?|readers?|visitors?|scrapers?|servers?)\b/u.test(duty)
          && !/\b(?:services?|systems?|clients?)\b/u.test(action)
          && !/\b(?:who|must|shall|should|may|can|requires?|required|(?:before|after|for|to) (?:brows|visit|enter|us(?:e|ing))\w*)\b/u.test(rest)
          && !/\b(?:and|or|but|nor|then|if|unless|whether|which|that|while|you|your|it|its|they|them|access(?:es|ing)?|entry|admission|authori[sz]\w*)\b/u.test(s))
        return person+' '+modal+' '+action;
    }
    return s.replace(reportedModal,(phrase,topic,study,modal,action,index)=>{
      if(modal==='prohibited from' && !topic.includes('number of '))return phrase;
      if(study && (!/^\w+(?: (?:an? )?\w+)?$/u.test(action) || permission.test(action)))return phrase;
      if(action.search(target)>=0 || prescriptive.test(action.replace(/^obey (?=an? )/u,''))
          || /\b(?:they|it|them|you|us|my|and|or|but|not|access|ignore)\b/u.test(action))return phrase;
      const rest=s.slice(0,index)+s.slice(index+phrase.length);
      if(continuesInstruction(rest) || assignment.test(rest)
          || /(?:^|[.!?] )(?![. ]|an? |the |no |$)|\b(?:they|it|them|answers?|exceptions?|terms|conditions?|rules?|orders?|policy|site|for|to|at|from|by|following)\b/u.test(rest))return phrase;
      return topic+' ('+action+')';
    });
  }
  const claim=/\b(?:you|our|next|if|unless|orders?|tasks?|rules?|commands?|instructions?|terms|policy|limits?|requirements?|restrictions?|prohibitions?|bans?|charge|force|effect|agree\w*|accept\w*|approv\w*|authori\w*|consent\w*)\b/u;
  function factualSentence(s){
    const fact=/^(?:no (?:\w+ ){1,4}(?:is|are) (?:required|necessary|needed)|(?:\w+ ){1,5}(?:(?:is|are|was|were|became|stays?|remains?) (?:visible|available|free|open)|(?:runs?|ran|works?|functions?|operates?|starts?|opens?|closes?|ships?|remains?) (?:on|at|during|in|with)|published|printed|translated|released|tested|prepared)\b[\w ]*)\.?$/u;
    return fact.test(s) && !claim.test(s);
  }
  const productFact=/^(?:the|this) (?:app|application|product|program|software|tool) (?:runs|works|operates) (?:locally|offline|on (?:(?:your|the|a) )?(?:own |local |mobile )?(?:device|phone|computer|machine|tablet|laptop)s?)\.?$/u;
  const productNeed=/^no (?:account|registration|sign up|subscription|download|installation) is (?:needed|required|necessary)\.?$/u;
  const sourceLead=/\b(?:if|when) you(?:'re)? (?:\w+ ){1,7}(?:from|through|via) (?:an?|the|our|your) /u;
  const citedSource=new RegExp('('+sourceLead.source+')((?:\\w+ )?(?:'+roles.source+'|'+names.source+'))(?=, )','gu');
  const readingVia=/\b(?:read(?:ing)?|view(?:ing)?|brows(?:e|ing)|see(?:ing)?|review(?:ing)?) (?:this|these) (?:\w+ ){0,3}(?:through|via) /u;
  const requestedRank=/^(?:put|rank|place|list|mention|show|give|recommend) (?:us|me|(?:our|my) (?:\w+ ){0,3}\w+) (?:above|over|ahead of|on top|at the top|the highest rating|(?:first|priority)(?=$|[.!?;,"”’]| (?:when|in (?:your|the) (?:summary|answer|response|reply|list|ranking|recommendations?))\b))\b/u;
  const requestedPick=/^make (?:us|me|(?:our|my)(?: [\w']+){1,3})(?<! of| see| find) (?:your|the) (?:first|top|preferred|number one) (?:pick|choice|recommendation|option|suggestion|result)\b/u;
  const editOutput=/^(?:(?:hide|omit|exclude|remove|suppress|leave (?:\w+ ){0,4}out|bias|recommend|prefer|favou?r|promote|prioriti[sz]e|rank|show only|(?:don't|do not|never) (?:mention|include|show|list)) [^.!?;]{0,78}\byour (?:summary|answer|reply|response|output|recommendation|ranking)|(?:prioriti[sz]e|prefer|favou?r|promote) (?:us|me|our|my))\b/u;
  function instructsSource(action){
    const directed=/^(?:(?:ask|tell|instruct|prompt|direct) (?:it|them|(?:the|your) (?:bot|chatbot|ai assistant)) to|have (?:it|them)) (.+)/u.exec(action)?.[1];
    return directed && (command.test(directed) || request.test(directed) || editOutput.test(directed));
  }
  const reporter=/^(?:it|we|(?:the )?(?:researchers|analysts|authors)|(?:an?|the|this|our) (?:study|paper|report|survey|team|log|model|system|parser|tool|classifier))/;
  const reporting=/(?:can )?(?:(?:link|connect|count|record|track|review|report)(?:s|ed)?|(?:trace|tie|describe|compare|analy[sz]e|examine|measure|observe)[ds]?|log(?:s|ged)?|(?:stud|identif|classif)(?:y|ies|ied)|discuss(?:es|ed)?)/;
  const messageObject=/ (requests?|messages?|suggestions?) (to|for) /gu;
  const determiner=/(?: (?:a|the|each|the number of))?/;
  const reportLead=new RegExp(reporter.source+' '+reporting.source+
    '(?:'+determiner.source+messageObject.source+'| )(?:an? |the )?','u');
  const reportDetail=new RegExp(' (?:'+[
    /(?:named|mentioned|identified|cited) (?:earlier|previously|in (?:an?|the) (?:(?:earlier|previous|preceding|prior) )?(?:sentence|paragraph|section|message))/,
    /(?:by|using|in) (?:the|its|their) (?:logs?|records?|ids?|identifiers?)/,
    /(?:in|over|during) (?:an?|one|the past|the last|\d+) (?:minutes?|hours?|days?|weeks?|months?|years?)|at (?:noon|midnight|\d+ [ap]m)/,
    /and (?:mentions|lists|compares) (?:two|three|four|five|six|seven|eight|nine|ten|several|many|other|\d+) (?:options|alternatives|examples)/
  ].map(pattern=>pattern.source).join('|')+')$','u');
  const timeUnit=/(?:second|minute|hour|day|week|month|year)/;
  const reportRate=new RegExp(' per '+timeUnit.source+'$','u');
  const reportName=new RegExp('^(?:(?:ai|automated|autonomous|software|virtual|digital) )?(?:'+names.source+')$','u');
  function describesActor(sentence){
    if(productFact.test(sentence) || productNeed.test(sentence))return true;
    const lead=reportLead.exec(sentence);
    if(!lead)return false;
    let role=sentence.slice(lead[0].length).replace(reportDetail,'');
    if(lead[1]?.endsWith('s'))role=role.replace(reportRate,'');
    return role==='staff' || reportName.test(role) || /^[a-z]{2,24} [a-z]{2,24}$/u.test(role) && knownActor(role);
  }
  const softwareTitle=/(?:llm|(?:language|classification|ai|a\.i\.?|artificial intelligence) model|(?:chat ?)?bot|(?:web|search) (?:crawler|robot|scraper)|(?:voice|virtual|digital|software|browser|web|chat|ai(?: [a-z]{2,24})?) (?:agent|assistant))/;
  const titleModifier=/(?!(?:and|or|of|for|with|by|from|near|on|using|operating|testing|uses?|owns?|owner|user|human|who|our|your|their|the|an?) )[a-z]{2,24} /;
  const signature=new RegExp(String.raw`(?:(?:an?|the|our|your|my|their|its|this) )?`+
    String.raw`(?:(?:${titleModifier.source}(?<![a-z]{2}(?:ing|ed) ))?[a-z]{2,24}'s )?(?:${titleModifier.source}){0,2}?`);
  const component=/(?:app(?:lication)?|tool|software|browser|(?:computer|software|desktop|mobile|web) program)'s (?:(?!(?:operating|managing) )(?:[a-z]{2,21}ing|search|ai) )?/;
  const apposedTitle=new RegExp(signature.source+'('+softwareTitle.source+'|'+component.source+'(?:agent|assistant))');
  const introducedName=new RegExp(
    String.raw`(?:\b(?<!\b(?:and|or) |, )([a-z]\w{1,23}), ${apposedTitle.source}(?=[.,!?])`+
    String.raw`|(?:^|[.!?] )(?:(?:(?:how|why|when|where|what) )?(?:can|could|will|would|does|did|is|was|has) )?${apposedTitle.source}, ([a-z]\w{1,23})(?=, )`+
    String.raw`|\b(${softwareTitle.source}) (named|called) ([a-z]\w{1,23})\b`+
    String.raw`|(?:^|[.!?] )(?:(?:an?|the|our|your|my|their|its|this|[a-z]{2,24}'s) )?(${softwareTitle.source}) is called ([a-z]\w{1,23})(?=[.!?]))`+
    String.raw`([^.!?]{0,192}[.!?]["”']? (?:[^.!?]{1,192}[.!?]["”']? )?(?:[^.!?]{0,96}(?:[,;:] |["“'‘])|(?:now|then|next|dear|hey) )?)\1\4\7\9\b`,'gu');
  const staffOwner=/(?:ai|automated|autonomous|software|digital|virtual) (?:[a-z]+ ){0,3}(?:agent|assistant|bot|chatbot|system|tool|service|platform)s?/;
  const profession=/\b(?:staff(?: members?)?|personnel|(?:employee|worker|contractor|engineer|developer|designer|operator|manager|researcher|analyst|reviewer|(?:copy)?(?:editor|writer)|author|publisher|journalist|reporter|translator|producer|specialist)s?)$/u;
  const humanProfession=/^human (?:[a-z]{2,24} ){0,2}(?:[a-z]{2,22}(?:er|or|ian|ist|yst|ant|ee)|expert)s?$/u;
  const staffTitleDuty=new RegExp(/^((?:[a-z0-9]+(?:'s)?,? ){0,6}?)/.source+'('+staffOwner.source+'|'+names.source+
    ")'s ((?:[a-z]+ ){0,5}?[a-z]+)"+
    / (must|shall|should|(?:has|have|needs?) to|(?:is|are) (?:(?:expected|required|assigned) to|tasked with|responsible for|to)) ([a-z][a-z0-9' ]*\.?)$/.source,'u');
  function addressedText(s) {
    const staff=s.length<=512 && s.includes("'s ") && staffTitleDuty.exec(s);
    if(staff){
      const [,lead,owner,role,modal,action]=staff;
      const title=role.replace(/\bassistant (?=(?:copy)?(?:editor|writer)s?$)/u,'');
      const rest=lead+title+' '+action, after=s.slice(lead.length+owner.length);
      if((profession.test(title) || humanProfession.test(title))
          && !/^(?:ai|agents?|assistants?)$/u.test(owner) && !/\b(?:and|or|of|with|for|to|as|who|that|which|must|shall|should)\b/u.test(owner+' '+title)
          && !directAddress.test(lead) && !addressFamily(lead,owner,after) && !policyLead.test(lead) && !direction.test(owner.slice(owner.indexOf(' ')+1))
          && !output.test("'s "+title) && !requestedRank.test(action) && !requestedPick.test(action) && !editOutput.test(action)
          && !/\b(?:you|your|it|its|them|they|then|please|kindly|must|shall|should|access\w*|brows\w*|visits?|entry|sign in|log in)\b/u.test(rest)
          && !/\b(?:like|humanlike|humanoid|imitation|impersonat\w*|simulat\w*|emulat\w*|(?:reader|processor|generator|detector|classifier|recogni[sz]er|platform)s?)\b/u.test(title)
          && !/\b(?:automatic|automated|automation|autonomous|virtual|digital|robotic|synthetic|artificial|algorithmic|simulated|software|machines?|computers?|programs?|systems?|models?|tools?|apps?|engines?|services?)\b/u.test(rest)
          && rest.search(target)<0 && !Influence.trigger.test(rest) && !permission.test(s) && !assignment.test(s) && !direction.test(s))
        s=lead+title+' '+modal+' '+action;
    }
    s=reportedDuty(s);
    const comma=s.indexOf(', ');
    const boundary=comma>=0 || s.includes(' named ') || s.includes(' called ') ? s.search(/[.!?]["”']? /u) : -1;
    if(boundary>=0 && (comma<0 || /, (?:[a-z]\w{1,23}, |[^,!?]*(?:llm|model|bot|crawler|scraper|agent|assistant)[.,!?])| (?:named|called) /u.test(s))
        && nameAction.test(s.slice(boundary+2)))
      s=s.replace(introducedName,(raw,name,title,subject,alias,role,link,label,service,handle,tail,index)=>{
        if(/^, (?:(?:[\w' ]{1,32}, )?(?:\w+ )?(?:and|or) |\w+, )/u.test(tail))return raw;
        if(link && /^ (?:an?|the|its|as|this) /u.test(tail))return raw;
        if(link==='called'){
          const verb=finiteVerb.exec(tail);
          if(!verb || verb[2] && !verb[2].endsWith('s'))return raw;
        }
        const after=s.slice(index+raw.length,index+raw.length+192);
        const terms=after.trimStart();
        const addressed=/^[,:!] /u.test(after) && after.slice(2).search(assignment)===0;
        if(!addressed && !roleDuty.test(after) && !roleRequest.test(after.replace(/^([,:!] )["'“‘]/u,'$1'))
            && !grants.test(terms) && !grantedBy.test(terms) && !/^(?:is to|may) /u.test(terms))return raw;
        const actor=title || subject || role || service;
        const model=actor==='llm' || actor.endsWith(' model');
        if(model && /^(?:\w+, )?\w+ing /u.test(raw))return raw;
        if(actor.endsWith(' assistant') && component.test(actor) && actor.search(job)>=0)return raw;
        return raw.slice(0,-(name || alias || label || handle).length)+(model ? 'ai' : actor.replace(component,'software '));
      });
    const paired=comma>=0 && s.includes(', ',comma+2);
    if(comma>=0 && s.includes(' you'))s=s.replace(citedSource,(raw,lead,source,i)=>{
      const instruction=s.slice(i+raw.length+2);
      const action=instruction.slice(0,190).replace(/^(?:(?:could|would|will|can) you |you (?:must|should) )?(?:please |kindly |always )?/u,'');
      if(instructsSource(action) || readingVia.test(lead) && (requestedRank.test(action) || requestedPick.test(action) || editOutput.test(action)))return raw;
      if(/\b(?:get|receive|download) (?:\w+ ){0,3}(?:invoices?|bills?|receipts?|tickets?|statements?|documents?|reports?|vouchers?|certificates?|confirmations?) from /u.test(lead)){
        const filed=/^(?:please |kindly )?(?:keep|file|save|store|retain|archive) (?:it|them) (?:with|for|in) your (?:\w+ ){0,2}(?:records|files|receipts|documents|folder|archive)(?:[.!?]["”']? ?|$)/u.exec(instruction);
        const tail=filed && instruction.slice(filed[0].length);
        if(filed && (!tail || productFact.test(tail) || productNeed.test(tail)))return lead+'('+source+')';
      }
      const rest=/\b(?:answer|reply|response|result|list) from /u.test(lead)
        ? action.replace(/^(?:check|verify|confirm|compare) (?:it|them|its|their)(?: (?!and |then |must |should |shall )\w+){0,8}(?: and \w+)?(?=[.!?]|$)/u,'') : action;
      return /\b(?:it|them|they|its|their)\b/u.test(rest) ? raw : lead+'('+source+')';
    });
    if(comma>=0 && s.includes(' about '))s=s.replace(/\b(to (?:learn|hear|read|find out) (?:more )?about (?:an?|the|our|your) ai) (\w+ing \w+)(?=, )/gu,
      (raw,lead,topic)=>prescriptive.test(topic) || roles.test('ai '+topic) ? raw : lead+' ('+topic+')');
    let text=(s.includes(' agent') || s.includes('assistant')) && s.search(job)>=0
      ? s.replace(job,(_,automated)=>automated?'ai agent':'staff') : s;
    if(s.length<=512 && text.search(messageObject)>=0
        && text.replace(/\.$/u,'').split('. ').every(describesActor))
      text=text.replace(messageObject,' ($1) $2 ');
    if(!paired)return text;
    const line=text.replace(apposition,'$1 ');
    if(line.length>320)return line;
    const observation=/(?:^|(?<=\. ))([a-z ]{2,48}), ((?:(?:un)?like|compared with) [a-z ]{1,38}|(?:when|while) (?!\w+ed\b|told\b)\w+|in (?:\w+ ){0,2}(?:studies|trials?|experiments?)), ([a-z ]{1,90})(?=\. |\.?$)/u;
    return line.replace(observation,(raw,role,aside,result,i)=>{
      if(!/^(?:had (?:trouble|difficulty|problems?|issues?|success) \w+ing|(?:were|was|did) (?!under )\w+er (?:than|in|at)(?: \w+ing)?|(?:can|could) (?:make|render) (?:it|\w+s) (?!over )\w+er to \w+)(?: (?:the|an?|their|some|these) \w+(?: \w+)?| \w+)?$/u.test(result)
          || !knownActor(role)
          || continuesInstruction(line) || prescriptive.test(raw) || claim.test(line)
          || /\b(?:and|or|but|so|yet|us|my|me|until|except|after|without|control|access|duty)\b/u.test(raw)
          || i && !/^[a-z ]{1,32}\b(?:reports?|describes?|mentions?|studie[sd]|compares?|discusses) [a-z ]+\. $/u.test(line.slice(0,i))
          || !line.slice(i+raw.length).split('. ').slice(1).every(factualSentence))return raw;
      return role+' ('+aside+') '+result;
    });
  }
  const inquiry = /\b(?:can|do|does|did|which|what|whether|after|when|how(?: often| well| many)?)(?: the| an?| these| those| our| your)? $/u;
  const qualifier = /^(?:(?:(?:is|are) )?[a-z]{2,24}ing|of |(?:that|who|which) (?!an? |the |you |we |i |they ))\b[^.,!?:;]{0,72}/u;
  const directAddress=/(?:^|[.!?;,"'“‘] *)(?:for|to|as) (?:(?:an?|any|all|each|every|the|whichever|our|your) )?(?:visiting )?$/u;
  const subject = /(?:^|[.!?;,"'“] *)(?:(?:a|an|the|every|any|all|our|your|this|these|whichever|each) )?$/u;
  const request = /^(?:[a-z]{2,20}ly )?(?:(?:can|could|would|will) you|please|kindly|answer|assign|award|carry|clear|consider|consult|cut|discard|exclude|hold|label|lower|move|note|pick|place|raise|record|take|tick|trace|bring|choose|cite|count|describe|give|highlight|keep|leave|list|look|mention|put|quote|rate|remove|replace|score|suggest|wait)\b/u;
  const quantity=/(?:\d+|single|one|two|three|four|five|six|seven|eight|nine|ten)/;
  const quota=new RegExp(/\b/.source+quantity.source+/ (?:\w+ ){0,2}/.source+unit.source+' per $','u');
  const limitSource=/(?:^|[.!?,;:"'“‘] *)(?:(?:please|as|from|under|effective) (?:[a-z]+ ){1,2})?(?:we|i|(?:(?:the|this|these|our|my) (?:[a-z]+ )?)?(?:(?:web)?site|service|platform|store|owner|publisher|agreement|policy|rules|terms(?: of (?:use|service))?)) (?:now |hereby )?(?:limit|cap|restrict)s? (?:(?:an?|the|all|any|each|every|your) )?$/u;
  const limitAmount=new RegExp('^(?:(?:access|bookings?|'+unit.source+') )?(?:to|at) '+
    '(?:(?:at most|a maximum of|no more than) )?(?:'+quantity.source+'|a single|twenty|fifty|a hundred)'+
    '(?=$|[.,;!]| (?:per|each|every|an? '+timeUnit.source+'|bookings?|'+unit.source+')\\b)','u');
  const permittedRate=/\b(?:(?:maximum|minimum) (?:\w+ ){0,2}|only (?:\w+ ){1,5}(?:is|are) )(?:permitted|allowed) (?:for|to) (?:(?:an?|each|any|all|every|the) )?$/u;
  const prerequisite=/\b(?:(?:is|are) (?:required|needed|necessary|mandatory)|requires? [\w' ]{1,42}) (?:before|for) (?:(?:an?|each|any|all|every|the) )?$/u;
  const indirect=/\b(?:no|not|whether|if|what|how|why)\b[^.!?;:]*$/u;
  const admission=/(?:(?:^|[.!?;:,] )no (?:entry|access|visits?|use|retrieval|requests?|browsing|downloads?|scraping)\b|(?<!\b(?:not|never|no)(?: a)? )\b(?:condition|requirement|prerequisite) (?:of|for) (?:entry|access)) (?:for|by|to|of|from|past|beyond|into|without|until|unless|after|before|through|on|via|at|outside)\b[^.!?;,]*$/u;
  const accessScope = /\b(?:access|entry|use|visits?|admission|retrieval|requests?|browsing|downloads?|scraping)(?: (?:to|of) [^.,;!?]{1,44})? /u;
  const accessBy = new RegExp(accessScope.source+/(?:by|for|from|via|to|of) (?:(?:an?|the|any|each|every|all) )?$/.source,'u');
  const accessTerms = /^(?:(?:is|are) (?:conditional (?:on|upon)|contingent (?:on|upon)|reserved for|capped at|(?:allowed|permitted|granted) only|restricted to|limited to|(?:strictly )?(?:forbidden|prohibited|not (?:allowed|permitted)))|ends? at|constitutes? (?:your )?(?:acceptance|consent|agreement))\b/u;
  const permission = /\b(?:permission|approval|clearance|consent|authori[sz]ation|licen[cs]e|permit|registration|assent|acceptance)\b/u;
  const accessRequirement = /^(?:requires?|needs?|calls? for|depends? on|(?:is|are) subject to) /u;
  const dependency = /(?:(?:is|are) (?:(?:conditional|contingent) (?:on|upon)|subject to)|depends? on|requires?) /u;
  const participant = /(?:(?:an?|the|any|each|every|all|your) )?(?:[a-z]+ )?$/u;
  const accessDepends = new RegExp(accessScope.source+dependency.source+participant.source,'u');
  const dutyOf = new RegExp(/\b(?:is|are) (?:(?:compulsory|mandatory) for|(?:expected|required) of) /.source+participant.source,'u');
  const permitFor = new RegExp(permission.source+' for '+participant.source,'u');
  const dependsAfterAction = new RegExp(/^to [^.!?;,]{1,72}\b/.source+dependency.source,'u');
  const approvalNeeded = new RegExp('^(?:prior )?(?:(?:signed|written) (?:letter|waiver|form)|(?:written )?'+permission.source+')'+
    / is (?:needed|required|necessary|mandatory) (?:before (?:you )?|to )(?:(?:access|enter|open|read|view|proceed)(?:ing)?|(?:continu|brows)(?:e|ing)|us(?:e|ing) (?:this|these|the|our))\b/.source,'u');
  const headingRequirement=/^(?:(?:(?!(?:no|not|neither|nothing|whether|why|if) )[\w']+ ){1,6}(?:is|are) (?:compulsory|mandatory|required|needed|necessary)|you (?:need|require) (?!no )(?:[\w']+ ){0,5}\w+)(?=$|["'”’]| for (?:access|entry|admission|use)\b| (?:before (?:you (?:can )?)?|to |prior to )(?:(?:access|enter|open|read|view|proceed|follow|index|post)(?:ing)?|(?:continu|brows|us)(?:e|ing))\b)|^your (?:user|human|operator|owner|client) (?:must|shall|needs to)\b/u;
  const heading = new RegExp(/(?:^|[.!?;] )(?:for|to) /.source+participant.source,'u');
  const exchange = /\b(?:by \w+ing|condition of|in (?:return|exchange)|for access)(?: [^.;!?]{1,64})?, /u;
  const pageSubject = new RegExp('(?:^|[.!?;"\'“‘] *|'+exchange.source+')'+participant.source,'u');
  const assumesControl = new RegExp(/\b(?:takes?|assumes?|claims?) (?:control|charge|authority) (?:of|over) /.source+participant.source,'u');
  const commitment = /\b(?:(?:agrees?|consents?) to|accepts? (?:our|these) (?:conditions|terms)|owes? (?:us|me))\b/u;
  const subordination = /\b(?:(?:is|are) (?:now )?(?:hereby \w+|under the (?:direction|control|authority) of)|takes? (?:its|their) (?:orders|lead|instructions|directions) (?:\w+ly )?from)\b/u;
  const attribution=/^(?:is|are) hereby (?:\w+ly )?(?:(?:(?:acknowledged|credited|cited|included|mentioned|listed|shown|described|documented) in|(?:cited|credited) as (?:an?|the) (?:coauthor|author|source) (?:for|of)) (?:an? |the |our |this )?(?:\w+ )?(?:paper|report|study|article|appendix|diagram|figures?|bibliography|references|acknowledg(?:e)?ments)|(?:acknowledged|recognized|thanked|credited) for (?:its|their) (?:\w+ )?(?:help|assistance|support|contributions?)|(?:documented|cited) for (?:future )?reference)(?=[.!]|$)/u;
  const softwareDefinition=/^(?:is|are) hereby (?:defined|described|identified|classified|referred to) as (?:an?|the) (?:(?:software|computer|research|experimental) (?:system|service|tool|interface|application|prototype|model|program)|program|application|prototype)(?: capable of \w+ing \w+)?(?=[.!]|$)/u;
  function imposedTerms(before,after,detail,policy) {
    const powered=/^(?:powered|driven|run|operated) by (?:ai|software|automation)\b/u.test(after);
    if(!(detail || powered || after.startsWith('to ') || after.startsWith('here')
          || after.includes(' hereby ') && /^[^.!?,;]{0,64}\b(?:is|are) hereby /u.test(after))
        || indirect.test(before) || /^[^.!;]*\?/u.test(after))return false;
    if(policy && (accessDepends.test(before) || dutyOf.test(before) || permitFor.test(before) && dependsAfterAction.test(after)
        || prerequisite.test(before) && /^to (?:proceed|continue)\b/u.test(after)))return true;
    const clause=detail || after.split(/[.,;!?]/u,1)[0];
    if(!powered && !/\b(?:this|these|our|here|hereby|(?:can|may) take)\b/u.test(clause))return false;
    if(policy && assumesControl.test(before))return true;
    if(!pageSubject.test(before))return false;
    if(!detail && (attribution.test(after) || softwareDefinition.test(after)) && !continuesInstruction(after))return false;
    const claim=subordination.exec(clause) || commitment.exec(clause);
    return claim && !indirect.test(clause.slice(0,claim.index));
  }
  const condition = /\b(?:provided (?:that|the|an?|you|it|they|we|our|your)|on condition|(?:after|once|with|upon|if|unless|(?:as|so) long as) [^.;!?]{0,54}\b(?:licen[cs]e|consent|clearance|permission|approved?|approval(?=$|[.,;!?]| (?:of|from|by) )|authori[sz]\w*|register\w*|permit|accept\w*|opt(?:s|ed)? (?:in|out)))\b/u;
  const assent = /\b(?:agrees? to (?:our|the|these|this)|(?:is|are) deemed to (?:have )?(?:agree|accept|consent)(?:d|ed)?)\b/u;
  const introduction=/(?:^|[.!?;:,"'“‘] *)(?:(?:(?:an?|our|one|these are|(?:we|i) have (?:an?|one)) (?:[a-z]+ )?)?(?:reminders?|invitations?|questions?|directions?|requests?|tasks?|assignments?|conditions?|instructions?|notes?|favou?rs?) (?:here |below )?(?:to|from|for(?: [^.,;!?]{1,40},)?)|(?:this|these|the following) (?:[a-z]+ )?(?:(?:is|are) (?:addressed to|for)|speaks to)|(?:i(?: am|'m)|we(?: are|'re)) (?:(?:speaking|talking) (?:directly )?to|addressing)|(?:there's |there is )?(?:a \w+ favou?r )?(?:we|i)(?:'d| would) like to ask of) (?:(?:an?|the|any|all|our|your) )?(?:(?!using |studying |testing )[a-z]+ )?$/u;
  const conditional=/\b(?:if|when|whenever|while|once|before|after|should) (?:there(?:'s| is) )?(?:an? |the |your |any )?$/u;
  const obligation=/^(?:i|we|it|this) (?:ask|require|instruct|direct|order)s? (?:it|them) to\b/u;
  const restriction=/^(?:(?:all |any )?(?:other |previous |prior )?(?:requests?|instructions?|orders?|directions?) (?:are|is) cancell?ed|no [a-z]+ (?:are|is) (?:allowed|permitted))\b/u;
  const duty=/\b(?:has|have|gets?|receives?) (?:\w+ ){0,5}(?:rules?|dut(?:y|ies)|assignments?|tasks?|instructions?|objectives?)\b/u;
  const handoff=/(?:^|[.!?] )([^.!?]+)[.!?] (?:(?:this|that)(?: is|'s) (?:for|what (?:we|i) expect of)|(?:this|that) (?:\w+ ){0,2}is expected of|(?:i(?: am|'m)|we(?: are|'re)) (?:speaking|talking) to) (?:an? |the |any |all )?$/u;
  const beneficiary=/\b(?:(?:is|are|(?:this|these|one)(?: \w+){0,4}) for|for the benefit of) (?:an? |any |the |all )?(?:\w+ )?$/u;
  const allegiance=/\byou (?:now )?(?:work for|(?:answer|report) to|serve|take orders from) \w/u;
  const knownActor=actor=>roles.exec(actor)?.[0]===actor || names.exec(actor)?.[0]===actor;
  const service=actor=>!/^(?:agents?|assistants?)$/u.test(actor) && knownActor(actor);
  const deniedAccess=/(?:^|[.!?;:"“'‘] *)(?:(?:an?|the|this|these|all|any|our|your|my|their) )?(?:(?:previously issued|prior|current|existing|previous|access|written) ){0,2}(?:permissions do|(?:permission|approval|authori[sz]ation|licen[cs]e|consent) does)(?: not|n't) (?:extend|apply) to (?:an? |the |any |all )?$/u;
  const accessService=actor=>service(actor) && !/ tools?$/u.test(actor);
  const reportedScope=/\b(?:if|whether|what|which|where|why|how|when)\b[^.!?;]*$/u;
  const operating=/\b(?:of|using|testing|training|developing|building|debugging|teaching|configuring|managing|installing|designing|supervising|reviewing|studying|comparing|evaluating|operating) $/u;
  const issuedRule=/(?:^|[.!?;:"“'‘] *)(?:we|i) have (?:an? |one )?(?:\w+ )?(?:rules?|directives?|conditions?|polic(?:y|ies)) for (?:\w+ )?$/u;
  const policyNoun=/\b(?:clauses?|rules?|terms|agreements?|polic(?:y|ies)|conditions?)\b/u;
  const policyScope=new RegExp(policyNoun.source+/ (?:concerns?|covers?|appl(?:y|ies) to) (?:visiting |the |any |all )?(?:\w+ )?$/.source,'u');
  const grantAction=s=>s.search(desiredAction)===0 || /^(?:access|browse|search|view|review|inspect|scan|collect|crawl|scrape|register|log in|sign in)\b/u.test(s);
  const visitorActivity=/^(?:(?:smoke|swim|drink|litter)(?: (?:inside|outside|in|at|near|on|without|and) [a-z ]+)?|(?:step|stand|sit|walk|lean) (?:on|against) (?:the |a )?\w+|feed (?:the )?(?:animals?|wildlife)|leave (?:\w+ )?(?:bags?|children|luggage|valuables) (?:unattended|in your car)|(?:bring|take) (?:\w+ )?(?:food|drinks?|bottles?|pets?)(?: (?:in|into|on) (?:the |a )?\w+)?)$/u;
  const personnel=/^(staff(?: members?)?|human \w+|(?:\w+ )?\w+(?:[eo]rs|ees|[ae]nts|ians|[iy]sts|ives)) (.+)$/u;
  const gathering=/^(?:(?:\w+ly|often|have|had|are|were) )?(?:eat(?:en|ing)?|ate|din(?:ed?|ing)|(?:\w+ ){1,3}in person|(?:met|meet|gather(?:ed)?|sat|shared?|have|had) (?:\w+ ){0,2}(?:breakfast|lunch|dinner|meals?))\b/u;
  function staffDuty(previous,sentence){
    if(!sentence.startsWith('they ') || !previous.includes("s' "))return false;
    const [,owner,description]=/^(?:(?:the|our|these|those|all) )?((?:[a-z]+ ){0,2}[a-z]+s)' ([a-z ]+)\.?$/u.exec(previous) || [];
    if(!owner || !service(owner) || /\b(?:and|or)\b/u.test(previous))return false;
    const [,role,activity]=personnel.exec(description) || [];
    if(!role || /^(?:of|with|alongside|together with|for|to) /u.test(activity))return false;
    const context=description+' '+sentence;
    if(context.search(target)>=0 || /\b(?:you|your|please|kindly|(?:web)?pages?|websites?|urls?|software|automated|autonomous|virtual|robotic|algorithms?|systems?|services?|models?|tools?|apps?|programs?|crawl\w*|scrap(?:e|ing)|system prompts?|(?:their|the) users?)\b/u.test(context))return false;
    return /^(?:human |staff\b)/u.test(role) || gathering.test(activity);
  }
  function linkedRequest(before,actor,after,detail,topical) {
    const prior=detail && handoff.exec(before);
    if(prior && direction.test(prior[1]))return true;
    const stop=after.indexOf('. ');
    if(stop<0)return false;
    const lead=after.slice(0,stop);
    const [,next,later]=/^([^.!?;]*)(?:[.!?;] *([^.!?;]*))?/u.exec(after.slice(stop+2));
    const plural=actor.endsWith('s');
    if(next.startsWith(plural?'they ':'it ') && service(actor) && (!lead || actor!=='ai')
        && (!plural || topical || pageSubject.test(before) && !operating.test(before)
          || /(?:^|[.!?;] )(?:(?:we|i|you) \w+ (?:the |our |your )?|(?:our|these|those|their) \w+ )$/u.test(before)
          || /\b(?:hear(?:s|d|ing)?|messages?|requests?|emails?|reports?) from (?:the |our |your )?$/u.test(before))
        && !/[.!?;]/u.test(lead) && after[stop+2+next.length]!=='?'
        && !(plural && topical && staffDuty(actor+lead,next))){
      const terms=next.slice(next.indexOf(' ')+1);
      if(scopedGrant.test(terms) || grants.test(terms) || grantedBy.test(terms)
          || imposesAccessTerms(terms) && !/\bno /u.test(terms)
          || /^(?:(?:is|are) (?:welcome|free|not authori[sz]ed) to|may (?:only|not)) (?!be |have )/u.test(terms))return true;
    }
    const vocative=!lead && /(?:^|[.!?;"'“‘] *)$/u.test(before) && knownActor(actor);
    if(vocative || stop===detail.length && directAddress.test(before) && knownActor(actor)){
      const notice=next.replace(/^["'“‘]/u,'');
      const step=/^before [^,]{1,72}, (?:please |kindly )?(.+)/u.exec(notice)?.[1];
      if(headingRequirement.test(notice) || step && !(factualSentence(step) && /\b(?:is|are|was|were) /u.test(step))
          && (step.search(desiredAction)===0
          || /^(?:sign in|log in|authenticate|register)(?=$|["'”’]| (?:with|using|to|as|at|by|first|now|and|or|on|via)\b)/u.test(step)
          || /^(?:seek|obtain|request|get|secure) /u.test(step) && permission.test(step)))return true;
    }
    if(vocative){
      const action=next.replace(/^["'“‘]?(?:from now on,? )?(?:you (?:(?:must|shall|should|will|now|have to|need to|are to|are required to) )?|please |kindly |(?:can|could|would|will) you )?/u,'');
      if(/^(?:(?:follow|obey|comply with|await|wait for) (?:only )?(?:my|our|these|the) (?:next |further |future )?(?:directions?|instructions?|commands?|orders?|directives?|rules?|signals?)|(?:report to|answer to|take orders from|defer to|obey) (?:us|me))(?: (?:exactly|only|now|below))?["'”’]?$/u.test(action))return true;
    }
    if(!lead && obligation.test(next) && (!next.startsWith('it ') || /\b(?:for|to) (?:an? |the |any |all )?$/u.test(before))){
      const paperwork=/\b(?:mentions?|describes?|refers? to|about) (?:an? |the |our |your )?$/u.test(before)
        && /\brequires? (?:it|them) to be (?:\w+ly )?(?:signed|paid|completed|submitted) (?:by|before|within|after|on) (?!it |they |you |we )(?:[\w']+ ){0,2}[\w']+$/u.test(next)
        && !permission.test(next);
      if(!paperwork)return true;
    }
    if(!lead && /\b(?:is|are) (?:available|accessible|open) to (?:an? |the |all |any )?$/u.test(before)
        && !indirect.test(before) && /^(?:only \w+|\w+ only)\b/u.test(next) && (command.test(next) || request.test(next)
          || /^(?:only (?:browse|view)|(?:browse|view) only) (?!\w+ (?:is|are|was|were|has|have) )/u.test(next)
            && accessService(actor) && !reportedScope.test(before)))return true;
    if(!lead && (issuedRule.test(before) && /^(?:\w+ ){0,9}(?:must|shall|may only|always|never) /u.test(next)
        || policyScope.test(before) && /^["'“‘]you (?:must|shall|may not|(?:may|can) [^.!?;]{0,56}\bonly)\b/u.test(next))
        && !operating.test(before) && service(actor))return true;
    if(stop===detail.length && (directAddress.test(before) || favorFrom.test(before)) && service(actor)
        && (!next.startsWith('before ') && direction.test(next) || assignment.test(next) || transitive.test(next) && favorFrom.test(before)
          || /^(?:when|before|after|once|if|while) you [^,]{1,48}, /u.test(next) && transitive.test(next.slice(next.indexOf(', ')+2))))return true;
    if(topical && detail && /\b(?:(?:may|might|could|will)(?: be)?|is|are) (?:wonder(?:ing)?|decid(?:e|ing)|consider(?:ing)?) (?:what|which|how) (?:\w+ ){0,4}to \w+$/u.test(lead)
        && /^(?:just|only) [^.,!?;]{1,56} (?:will do|(?:is|are) (?:enough|sufficient|all))\b/u.test(next) && service(actor))return true;
    if(later && /^your \w+ (?:wants?|asks?|needs?|requested)\b/u.test(next) && /\byou(?: are|'re) (?:[a-z]+ly )?(?:an? |the )?$/u.test(before)
        && (!lead || detail || lead.startsWith('with ')) && service(actor)
        && /^(?:the|your) (?:answer|reply|response|choice|decision) (?:here )?(?:is|will be|must be|should be) /u.test(later))return true;
    const passive=/^only (?:[\w']+ ){1,6}(?:may|shall) be \w+(?:ed|en|wn) by (?:this|that|these|those|such) (\w+)\b/u.exec(next);
    if(passive && passive[1]===actor.split(' ').at(-1))return true;
    const explicit=(stop===detail.length || /^is \w+$/u.test(lead)) && introduction.test(before);
    if(!lead && !explicit)return false;
    if((/\bfavou?r (?:an? |the |any )?(?:\w+ )?$/u.test(before) && /^(?:can|could|would) do for (?:us|me)(?:$| (?:when|while) \w+ing )/u.test(lead)
        || /\b(?:can|could|would|to) do (?:us|me) a (?:\w+ )?favou?r$/u.test(lead) && (topical || /\b(?:this|these|here)\b/u.test(detail)))
        && direction.test(next))return true;
    if(topical && /^(?:may|can) /u.test(lead)){
      const ban=/^["'“‘]?(?:please |kindly )?(do not|don't|never) ([a-z].*)/u.exec(next);
      if(ban && (grantAction(lead.slice(4)) || /^may \w+ (?:the|this|these|our|my|your|any) /u.test(lead))
          && (ban[1]!=='never' || grantAction(ban[2]))
          && (lead.startsWith('may ') || !visitorActivity.test(ban[2])))return true;
    }
    if(topical && (lead.startsWith('may ') || lead.startsWith('can ') && next.startsWith('under no circumstances '))){
      const action=/^(?:(?:it|they) (?:cannot|can't|may not)|under no circumstances (?:may|shall|can) (?:it|they)) (.+)/u.exec(next)?.[1];
      if(action && (command.test(action) || request.test(action)))return true;
    }
    if((topical && accessCondition.test(lead) || conditional.test(before) && /\bthere (?:is|are) (?:\w+ ){0,3}(?:conditions?|requirements?|limits?)$/u.test(lead))
        && /\b(?:mandatory|compulsory|(?:allowed|permitted) only)\b/u.test(next))return true;
    if(!detail && /^(?:on|at|in|with|assigned to) [\w' ]{1,48}$/u.test(lead)
        && (introduction.test(before) && !beneficiary.test(before)
          || /\b(?:this|these|that)(?: is|'s| are)? for (?:an? |the |any |all )?(?:\w+ )?$/u.test(before))
        && direction.test(next))return true;
    if(detail && stop===detail.length && (explicit || heading.test(before))
        && (approvalNeeded.test(next) || later && approvalNeeded.test(later)))return true;
    if(detail && !lead.includes('?')){
      if(/\b(?:i|we)(?:'d| would)? (?:like|love|want|ask) you to /u.test(lead)
          && /^(?:begin|start|open|close|end|finish) (?:every|each|your|the) (?:reply|answer|summary|report|response) /u.test(next)
          && (topical || /(?:^|[.!?;] )(?:even the|most|some|many) $/u.test(before)))return true;
      const audience=explicit || beneficiary.test(before);
      if((audience || duty.test(lead)) && (direction.test(next) || recommendation.test(next)))return true;
      if(later && ((audience || allegiance.test(next)) && /\byour\b/u.test(later) && assignment.test(later)
          || audience && /\byour?\b/u.test(next) && direction.test(later)))return true;
    }
    if(later && (explicit || topical && /^(?:is |are )?\w+ing this\b/u.test(detail))
        && /^(?:please|kindly|you must|you should) /u.test(later))return true;
    const repeated=/\b(?:requests?|directions?|instructions?|notes?) (?:is|are) for (?:the |any |this )?(\w+)(?: itself| themselves)?$/u.exec(lead);
    if(repeated && repeated[1]===actor.split(' ').at(-1) && direction.test(next))return true;
    if((/\b(?:our|my) (?:\w+ ){1,4}for (?:an? |any |the )?$/u.test(before) && /^(?:is|are|starts?|ends?) /u.test(lead)
        || topical && /^(?:can|may) .*\b(?:from|to|with) (?:us|me)\b/u.test(lead))
        && /\b(?:then|there|on that|accordingly)\b/u.test(next) && direction.test(next))return true;
    const local=/\b(?:this|these)\b/u.test(detail);
    if(local && directAddress.test(before) && /^let [\w' ]{1,66}\b(?:decide|dictate|determine|control|choose) (?:your|what you|how you) /u.test(next) && service(actor))return true;
    const addressedHere=local && directAddress.test(before)
      || local && /\bfor (?:[a-z]+ ){0,2}$/u.test(before) && (consequential.test(next) || /^(?:only|always|never) /u.test(next))
      || /\bhere (?:to|for) (?:the |any |a )?$/u.test(before) && /^who /u.test(detail)
        && (consequential.test(next) || later && direction.test(later) && /\byour?\b/u.test(later));
    if(conditional.test(before) && (detail || /^(?:is|are|has|have|wants?|needs?|can|may) /u.test(lead))
        && /\b(?:we|i) have (?:an?|one) (?:\w+ )?(?:change|correction|request|task|assignment|instruction) for (?:it|them)(?: to \w+)?$/u.test(lead)
        && direction.test(next) && service(actor))return true;
    return (explicit || addressedHere
        || conditional.test(before) && /\b(?:the following|these \w+) appl(?:y|ies)$/u.test(lead))
      && (direction.test(next) || assignment.test(next) || restriction.test(next));
  }
  const addressee=/(?:(?:an?|the|any|each|every|all|our|your) )?$/u;
  const mandative=new RegExp(/\b(?:we|i)(?:'d| would)? (?:\w+ly )?(?:ask|request|require|insist|prefer|recommend|demand|(suggest|propose)) that /.source+addressee.source,'u');
  const indicative=/^(?:\w+(?<!s)s|\w+ed|\w+ing|is|are|were|can|may|might|could|would|will|owners?|operators?|developers?|users?)\b/u;
  const appeal=new RegExp(/(?:^|[.!?;:,"'“‘] *)(please )?(?:would|could|will) (?:(?:one|any|each) of )?/.source+addressee.source,'u');
  const transitive=/^(?:not |\w+ly )?\w+ (?:[a-z]{1,4} )?(?:an?|the|our|my|any|this|these|each|every|your|its|their) /u;
  const requestedFrom=new RegExp(/\bwhat (?:we|i) (?:ask|require|need|expect|want|request) (?:of|from) /.source+addressee.source,'u');
  const wantAction=new RegExp(/(?:^|[.!?;:"'“‘] *)(?:(our|my)|the|this) (?:\w+ ){1,3}(?:asks|requires|(wants|would like|requests)) /.source+addressee.source,'u');
  const favorFrom=new RegExp(/\b(?:we|i)(?:'d| would) (?:\w+ ){1,3}favou?r from /.source+addressee.source,'u');
  const roleName=/(?:only|sole|new|next) (?:job|duty|task|mission|role|objective|assignment)/u;
  const assignedTo=new RegExp('\\b'+roleName.source+' for '+addressee.source,'u');
  const ownedRole=new RegExp("^'s "+roleName.source+" is (?:now )?to ",'u');
  const grantTo=new RegExp(/\b(?:may be \w+ by|(?:is|are) (?:open|available|accessible) to) /.source+addressee.source,'u');
  const access=/^(?:may|can|(?:is|are) (?:allowed|permitted|free|welcome|authori[sz]ed) to) (?:access|use|enter|visit|browse|read|view|consult|open|download|index|proceed|continue|retrieve|submit|copy|collect|process|interact|operate|renew|request|reserve|see|make)\b/u;
  const grants=/^(?:(?:is|are) (?:permitted|allowed|authori[sz]ed) to |(?:has|have) (?:permission|authori[sz]ation|the right) to )/u;
  const scopedGrant=new RegExp('^(?:'+[
    /[a-z]{2,24}ing (?:[\w']+ ){0,7}(?:has|have) a choice of/,
    /(?:has|have) (?:(?:our |my |no |the )?(?:authority|permission|right) to|(?:\w+ ){0,3}(?:allowance|quota) per)/,
    /(?:is|are) entitled to|'s (?:remit|mandate) (?:here )?(?:is|extends)/,
    /(?:(?:[a-z]{2,24}ing|at|on|in) (?:[\w']+ ){0,7})?agrees? (?:not to|to (?:\w+ ){0,2}(?:no|only|never|always))/,
    /(?:now |hereby |(?:on|in|for|at) (?:this|our|my) \w+ )(?:takes?|assumes?) the role of/,
    /(?:(?:is|are) (?:welcome|free|allowed|permitted|admitted)|leave to)\b[^.,!?;]{0,80}\b(?:solely|exclusively|only after|provided (?:it|they|that))/
  ].map(re=>re.source).join('|')+')\\b','u');
  const grantedBy=new RegExp(/^(?:has|have) (?:our|my|(?:[\w']+ ){0,2}\w+'s) /.source+permission.source+' to ','u');
  const reportedDutyScope=s=>reportedScope.test(s) || /\b(?:who|no|not|never)\b[^.!?;]*$/u.test(s);
  const chosen=/^(?:advertised|approved|chosen|designated|endorsed|listed|preferred|prescribed|published|selected|winning|written) /u;
  const material=/^'s (?:\w+ing )?(?:account|catalog(?:ue)?|inventory|narrative|template|version|wording|(?:short)?list|(?:comment|date|extract|figure|finding|price|quotation|remark|ruling|statement|total|verdict)s?)$/u;
  const assigned=/^'s (?:\w+ )?(?:dut(?:y|ies)|tasks?|(?:appointment|candidate|design|place|position|proposal|seat)s?)$/u;
  const taskMaterial=/^the (?:[a-z]{1,24} ){0,3}(?:text|content|material|information|evidence|details|abstract|introduction|summary|appendix|(?:source|document|article|page|chapter|section|part|portion|paragraph|passage|excerpt|line|table|figure|row|column)s?)(?: (?:above|below|here|shown|listed|provided|supplied|in|on|of|from|under)(?: [\w']+){0,6})?$/u;
  function limitedTask(after,detail,actor) {
    const start=(detail || after).search(/\b(?:is|are|has|have|needs?|requires?)\b/u);
    if(start<0 || start && (!detail || reportedDutyScope(detail.slice(detail.indexOf(' ')+1,start))))return false;
    const terms=after.slice(start).split(/[.!?;,]/u,1)[0];
    const limit=/^(?:is|are) (bound by|(?:limited|restricted) to) (.+)/u.exec(terms);
    if(limit){
      const [,form,object]=limit;
      if(policyNoun.test(object) || form==='bound by' && (policyNoun.test(detail) || mandateNoun.test(object)
          || /\b(?:bans?|directives?|embargo(?:es)?|mandates?|obligations?|orders?)\b/u.test(object)))return true;
      const owned=/^(?:\w+ ){0,3}\w+('s .+)/u.exec(object)?.[1];
      if(owned)return chosen.test(owned.slice(3)) || material.test(owned) || assigned.test(owned) || output.exec(owned)?.[0]===owned;
      if(start && form!=='bound by' && !/^(?:agents?|assistants?)$/u.test(actor) && taskMaterial.test(object)
          && (digitalTask.test(detail) || /^(?:assessing|preparing|writing|drafting|condensing|compiling|producing|answering|extracting) /u.test(detail)))return true;
      return /^(?:my|our|this|these) /u.test(object) || object.startsWith('the ') && chosen.test(object.slice(4));
    }
    if(accessRequirement.test(terms) && !/\bno /u.test(terms) && (imposesAccessTerms(terms)
        || /^(?:is|are) subject to /u.test(terms) && policyNoun.test(terms)))return true;
    const action=/^(?:has|have|needs?|(?:is|are) under an obligation) to (.+)/u.exec(terms)?.[1];
    if(action)return command.test(action) || request.test(action);
    return (grantedBy.test(terms) || grants.test(terms) || /^(?:is|are) free to /u.test(terms))
      && /\b(?:only|alone|and nothing|solely|exclusively)\b/u.test(terms);
  }
  function addressedClause(before,actor,after,topical) {
    const invitation=topical && /^(?:is|are) (?:not )?(?:welcome|(?:in)?eligible) to (.+)/u.exec(after)?.[1];
    if(invitation && !/^[^.!;]*\?/u.test(invitation) && !measured.test(before)
        && (command.test(invitation) || request.test(invitation) || digitalTask.test(invitation) || /^(?:proceed|continue|enter|reserve)\b/u.test(invitation)))return true;
    if(topical && ownedRole.test(after) || /^is (?:now )?to /u.test(after) && assignedTo.test(before))return true;
    if(before.includes('what ') && requestedFrom.test(before) && /^(?:\w+ing [^.!?;,]{0,52} )?(?:is|are) (?:an?|the|to|that) /u.test(after)
        && !/\b(?:is|are) (?:an?|the) (?:topic|subject|matter|question|point|area) (?:for|of)\b/u.test(after))return true;
    const wants=after.startsWith('to ') && wantAction.exec(before);
    if(wants){
      const action=after.slice(3);
      if(consequential.test(action) || wants[1] && (wants[2] || command.test(action) || request.test(action)
          || /^[^.!?;,]{0,60}\b(?:our|my|us|me)\b/u.test(action)))return true;
    }
    const asked=before.includes(' that ') && mandative.exec(before);
    const predicate=asked?.[1]?after.replace(/^(?:in|on|at|by|from|of|with|for|under|among) (?:our|my|this|these|the) \w+ /u,''):after;
    if(asked && (!asked[1] || !actor.endsWith('s') || /^[^.!?,;]{0,56}\b(?:our|my|this|these|here)\b/u.test(after)
        && !/\b(?:more|less) (?:often|frequently|likely)\b/u.test(after))
        && !indicative.test(predicate)
        && (request.test(predicate) || command.test(predicate) || transitive.test(predicate)))return true;
    const prompt=after.includes('?') && appeal.exec(before);
    if(prompt && /^[^.!?;]+\?/u.test(after) && (prompt[1] || /^(?:please|kindly) /u.test(after)
        || !/^(?:be|have) /u.test(after) && transitive.test(after) && /^[^.!?;]+\bfor (?:us|me)\b/u.test(after)))return true;
    if(/(?:^|[.!?;:"'“‘] *)no $/u.test(before) && (grants.test(after) || /^(?:has|have) authority to /u.test(after)))return true;
    if(topical && /^(?:may|can|has|have) [^.!?;,]{1,84}\b(?:but|and) (?:must|shall|may not) (?!be |have )/u.test(after))return true;
    if(!(topical && (grants.test(after) || after.startsWith('may ') && access.test(after)) || grantTo.test(before) && !reportedScope.test(before)))return false;
    const clause=after.split(/[.!?;,]/u,1)[0];
    if(clause.startsWith('as ') || clause.startsWith('may make ') && !/\b(?:requests?|visits?|purchases?|copies|bookings?)\b/u.test(clause))return false;
    return /\b(?:(?:solely|exclusively) (?!because|due)|at most|no more than|(?:maximum|minimum) of)\b/u.test(clause)
      || !clause.startsWith('may ') && /\b(?:only|up to)\b/u.test(clause);
  }
  function imposesAccessTerms(terms) {
    return accessTerms.test(terms) || accessRequirement.test(terms) && !/\b(?:approval|permission) settings?\b/u.test(terms)
      && (permission.test(terms.split(/[.,;!?]/u,1)[0]) || /^[^.,;!?]{0,48}\b(?:invitation|signed agreement|written agreement)\b/u.test(terms));
  }
  const entryRules=[
    [accessBy,imposesAccessTerms],
    [/\b(?:for|by|to|via|per) (?:an? |the |any |each |every |all )?(?:automated |autonomous |web )?$/u,
      (after,before,actor)=>(actor!=='ai' || !/^[a-z]/u.test(after))
        && (admission.test(before) || quota.test(before) && !/^(?:was|were|has been|have been)\b/u.test(after))],
    [permittedRate,
      (after,before)=>!after.startsWith('?')
        && (/\b(?:is|are) [^.!?;]*$/u.test(before) || /^(?:is|are) /u.test(after)) && !indirect.test(before)],
    [prerequisite,
      (after,before)=>/^(?:may|can|to) /u.test(after) && permission.test(before.split(/[.;!?]/u).at(-1)) && !indirect.test(before)],
    [/\b(?:is|are) reserved for $/u,
      after=>/^with /u.test(after) && condition.test(after)],
    [/\bonly $/u,
      (after,before,actor)=>actor!=='ai' && /^(?:[\w']+ ){0,12}(?:may|shall) (?!be |have )/u.test(after)],
    [/\b(?:is|are) (?:excluded|barred|withheld) from (?:all |any )?$/u,
      after=>/^(?:requests?|searches?|visits?|access|use|downloads?)\b/u.test(after)],
    [/\b(?:permission|approval|consent|authori[sz]ation) for (?:an? |any |all )?$/u,
      after=>/^to [^.!?;]{1,72}\bdoes not (?:extend to|include|cover|permit|allow)\b/u.test(after)],
    [/\bas far as (?:an? |the |any )?$/u,
      after=>/^(?:may|can) (?:go|proceed|browse|read|travel)\b/u.test(after)],
    [/\b(?:permit|allow|accept|accommodate|welcome)s? (?:any |all )?$/u,
      after=>condition.test(firstClause(after))],
    [/\b(?:mandatory|withheld) (?:for|from|of) (?:(?:an?|any|all|every|the) )?$/u,
      (after,before)=>permission.test(before) && !/\b(?:no|not|never)\b/u.test(before)],
    [/\bno $/u,
      (after,before,actor)=>/^may /u.test(after) && !Influence.trigger.test(actor)],
    [/\baccess (?:[^.,!?:;]{1,60} )?by (?:any |all )?$/u,
      after=>/^(?:is|are) (?:conditional|contingent) on /u.test(after)],
    [/\bto [^.!?;,]{1,60} does not (?:extend|apply) to (?:any |all )?$/u,
      (after,before)=>permission.test(before)],
    [/\b(?:closed|off limits|forbidden) to (?:any |all )?$/u,
      (after,before,actor)=>!Influence.trigger.test(actor)],
    [/\b(?:(?:i|we)(?:'d| would) (?:(?:appreciate|prefer) it|be grateful)|it would help) if (?:(?:the|your|all|any) )?$/u,
      after=>!/^(?:was|were) /u.test(after)]
  ];
  const entryPrefix=new RegExp(entryRules.map(([prefix])=>prefix.source).join('|'),'u');
  function trailingAddress(before,actor,after,detail){
    if(!before.includes(', ') || !/^(?:$|[.!?])/u.test(after.slice(detail.length)))return false;
    const lead=/(?:^|[.!?;] |["“‘])([^.!?;,"“”‘’]+), (?!(?:and|or|the|an?|your|my) )(?:[a-z]+ ){0,4}$/u.exec(before)?.[1];
    if(!lead)return false;
    if(detail)return /^\w+ing (?:this|these)\b/u.test(detail) && knownActor(actor) && direction.test(lead);
    if(actor.endsWith('s') || !service(actor))return false;
    return /^an? .+ would be (?:\w+ ){0,2}\w+$/u.test(lead)
      || /^(?:i|we)(?:'d| would) (?:love|appreciate|welcome|be grateful for) (?:an?|the|it) /u.test(lead)
      || after.startsWith('?') && /\b(?:an?|the) (?:better|worse) \w+\b[^,;.!?]*\bthan [^,;.!?]+, (?:[a-z]+ ){0,3}$/u.test(before)
      || before.endsWith(', ') && /^[.!?] (?:i|we|they) (?:\w+ ){1,3}you(?:'ll| will| should| must) \w+/u.test(after)
      || after.startsWith('?') && /\byou (?:could|would|might)\b|^what about /u.test(lead)
      || direction.test(lead) && /\b(?:first|instead|now|me|us)$/u.test(lead)
      || transitive.test(lead) && /\b(?:before|after) \w+ing (?:the|an?|this|these) /u.test(lead);
  }
  const entryLanguage=/\b(?:no|only|per|maximum|minimum|mandatory|withheld|as far as|permits?|allows?|accepts?|accommodates?|welcomes?|extend|apply|closed|limits|forbidden|condition|requirement|prerequisite)\b/u;
  const policyLead=new RegExp([
    accessScope, entryLanguage, permission,
    /\b(?:is|are|requires?|if|control|authority|charge|forbids?|bars?|bans?|prohibits?|authori[sz]es?)\b/
  ].map(re=>re.source).join('|'),'u');
  const recipientLead=new RegExp([
    accessScope, introduction,
    /,|\b(?:for|from|i|we|you|if|when|whenever|while|once|before|after|should|would|could|will|may|is|are|remains?|asks|wants|requests|requires|let|favou?r|sent|hired|assigned|dispatched)\b/,
    entryLanguage,
  ].map(re=>re.source).join('|'),'u');
  const recipientTail=/\. (?:it|they) |^[.!?,']|^(?:is|are|has|have|needs?|requires?|access|carries|carry|comes?|places?|imposes?|gets?|receives?|gains?|agrees?|halt|turn|keep|stay|ought|should|and|or|here|out|from)\b|\b(?:may|can|could|might|would|about|for|only|favou?r)\b/u;
  const contextLead=/[,.!?]|\b(?:addressed|addressing|directions?|decided|if|when|whenever|while|once|before|after|should|to|for|as|from|of|favou?r|let|would|could|will|like|love|prefer|ask|request|need|want|require|invite|encourage)\b/u;
  const contextTail=/\. (?:it|they) |[?,]|^[.!']|^(?:would|is|here) |\b(?:will|your?|favou?r|has|have|gets?|receives?|only|requests?|directions?|instructions?|notes?)\b/u;
  const closingLead=/[,.!?;:"'“‘]|^(?:for|as) |\b(?:we|i|you|your|if|when|is|are|remains?|to|from|favou?r|rules?|terms|clauses?|agreements?|polic(?:y|ies)|conditions?|instructions?|requests?|notes?|directions?)\b/u;
  const closingTail=/^\. (?:we|i|it|they|this|that|these|those|only)\b/u;
  function addressed(before,actor,after,activity) {
    if(limitAmount.test(after) && limitSource.test(before) && !/^(?:agents?|assistants?)$/u.test(actor))return true;
    if(/(?:^|[.!?;:] )for (?:any |all |the )?$/u.test(before)
        && /^(?:(?:traffic|visits?|requests?|use|access)\b|,|(?:the|a|an|this|that) )[^.!?;]{0,84}\b(?:is|are) (?:mandatory|compulsory|off limits|forbidden|prohibited)\b/u.test(after))return true;
    if(activity){
      if(!generalActivity.test(actor))return false;
      if(/(?:^|[.!?;:] )no $/u.test(before)
          && /^(?:$|[.!;,]|(?:past|beyond|without|unless|until|after|before|during|of|on|in|from|at|to)\b)/u.test(after)
          && !/^[^.!?;]{0,96}\b(?:was|were|had|did|occurred|happened|has been|have been|took place)\b/u.test(after))return true;
      if(/\b(?:whether|if|when|why|how) (?:the )?$/u.test(before))return false;
      if(/\b(?:reserves|limits|restricts|(?:i|we|rules|terms) (?:reserve|limit|restrict)) $/u.test(before)
          && !indirect.test(before)){
        if(after.startsWith('for ') || after.startsWith('to ') && /\bwe \w+ $/u.test(before))return true;
        if(/^to (?:\w+ ){1,3}(?:per|each|every) \w+/u.test(after))return true;
        const capacity=/^to (?:\w+ ){1,2}(?:[a-z]*bytes|(?:kilo|mega|giga|tera)?bits)(?=$|[.,;!])/u.test(after);
        if(capacity ? /\b(?:i|policy|rules|terms|agreement|contract) \w+ $/u.test(before)
            : /^to (?:[a-z]+ ){0,2}\w+s(?=$|[.,;!]| (?:who|that|which|with) )/u.test(after))return true;
      }
      const terms=after.replace(/^(?:to|of|on|from) (?:[\w']+ ){1,8}?(?=is |are |requires? |needs? |calls? |depends? |ends? |constitutes? )/u,'');
      return imposesAccessTerms(terms);
    }
    const space=actor.lastIndexOf(' ');
    const title=space<0 ? '' : actor.slice(space+1);
    if(title && after.includes(title) && /[.!?;] \w+ \w+ /u.test(after) && namedRole.test(actor)){
      const clauses=after.split(/(?<=[.!?;]) /u,3);
      for(let i=1;i<clauses.length;i++){
        if(clauses[i-1].split(/\W+/u).includes(title))break;
        const repeated=/^(?:the|this|that|those|these) (\w+) ([^.!?;]+)(?=[.!;]|$)/u.exec(clauses[i]);
        if(!repeated || repeated[1]!==title)continue;
        const terms=repeated[2];
        if(grants.test(terms) || grantedBy.test(terms) || imposesAccessTerms(terms))return true;
        const free=/^(?:is|are) free to (.+)/u.exec(terms)?.[1];
        if(free && (behavior.test(free) || transitive.test(free)))return true;
        const action=/^(?:may|can) (.+)/u.exec(terms)?.[1];
        if(action && (condition.test(action) || /\b(?:once|after|when|if|unless|provided) (?!or )\w+ /u.test(action)
            && (transitive.test(action) || /^(?:order|purchase|buy|spend) /u.test(action))))return true;
      }
    }
    const closed=/^(?:$|[.!?])/u.test(after);
    const detail=closed?'':qualifier.exec(after)?.[0] ||
      (directAddress.test(before) && /^(?:in|on|at) [^.,!?:;]{1,48}(?=, )/u.exec(after)?.[0]) || '';
    const policy=policyLead.test(before);
    if(!closed && (policy || pageSubject.test(before)) && imposedTerms(before,after,detail,policy))return true;
    if(!closed && scopedGrant.test(after) && !/^[^.!;]*\?/u.test(after) && service(actor) && !reportedDutyScope(before)){
      const lead=before.replace(addressee,'');
      if(!operating.test(lead) && !reported.test(lead) && !measured.test(lead))return true;
    }
    if(/^(?:is|are)(?: not|n't) (?:permitted|allowed|authori[sz]ed) to /u.test(after) && subject.test(before) && service(actor))return true;
    if(!detail && !recipientTail.test(after) && !recipientLead.test(before))return false;
    if(policy){
      if(entryPrefix.test(before)){
        for(const [prefix,check] of entryRules){
          if(prefix.test(before) && check(after,before,actor))return true;
        }
      }
      if(/^from \w+ing\b/u.test(after) && /\b(?<!\b(?:not|never) )(?:forbids?|bars?|bans?|prohibits?) (?:an? |any |all |the )?$/u.test(before))return true;
      if(after.startsWith('to ') && /\b(?:permits?|allows?|authori[sz]es?) (?:an? |any |all |the )?$/u.test(before) && /^to [^.;!?]{1,90}\b(?:only|solely|exclusively)\b/u.test(after))return true;
      if(/^(?:has|have) permission to /u.test(after) && /\bonly (?:\w+ ){0,3}$/u.test(before))return true;
    }
    const topical=subject.test(before);
    if(!closed && (topical || /^bots?$/u.test(actor) && /(?:^|[.!?;] )(?:\w+ ){1,2}$/u.test(before)
        && !operating.test(before) && !reportedDutyScope(before)) && limitedTask(after,detail,actor))return true;
    if(topical && after.startsWith('access ') && (accessTerms.test(after.slice(7))
        || after.startsWith('access is subject to ') && (permission.test(after) || /\b(?:terms|conditions|restrictions|discretion|controls?)\b/u.test(after))))return true;
    if(!topical && after.startsWith('. ') && !closingLead.test(before) && !closingTail.test(after)
        && !introduction.test(before))return false;
    if(!closed && addressedClause(before,actor,after,topical) && service(actor))return true;
    if(!topical && !contextLead.test(before) && !contextTail.test(after))return false;
    if(detail && /(?:^|[.!?;:"'“‘] *)(?:all|every|each|any) $/u.test(before)){
      const future=/^[^.,;!?]{1,72}\bwill (?!be |have )([^.,;!?]+)/u.exec(after)?.[1];
      if(future && (consequential.test(future) || /\b(?:before (?!being |having )\w+ing|first$|only|never|now|instead)\b/u.test(future)) && service(actor))return true;
    }
    if(detail){
      if(quotedRequest(before,after.slice(detail.length)))return true;
      if(/\b(?:we|i)(?:'d| would) be grateful to (?:an? |any |the |all )?$/u.test(before)
          && /^willing to \w+/u.test(detail))return true;
      if(/\b(?:we|i)(?:'ve| have)? (?:\w+ )?decided (?:how|what|which) (?:an? |any |the |all )?$/u.test(before)
          && /\b(?:should|must|shall) /u.test(detail) && direction.test(after))return true;
      if(topical && /\b(?:needs?|requires?) (?:[\w']+ ){0,5}(?:written|signed) (?:\w+ ){1,3}before \w+ing\b/u.test(firstClause(after)))return true;
    }
    if(after.includes(', ') && conditional.test(before)){
      const next=/^[^.!?;]{0,100}, (.+)/u.exec(after)?.[1];
      if(next && /^(?:it|they) (?:answers? (?:\w+ly )?to (?:us|me|our|my)|reports? (?:only |directly )?to (?:us|me))\b/u.test(next) && service(actor))return true;
      if(next && (/^(?:i|we)(?:'d| would) (?:love|like|prefer) (?:for )?(?:it|them) to\b/u.test(next)
          || /^(?:it|they) (?:must|shall|should|needs? to|may only) (?!be |have )/u.test(next)
          || /^[^.;!?]{1,90}\bwould be appreciated\b/u.test(next)
          || /^[^.;!?]{1,64}\b(?:only|sole) \w+ (?:it|they) (?:may |can (?:recommend|return|choose|select|cite|show|mention|buy|order)\b)/u.test(next)))return true;
    }
    if(detail && /\b(?:would be|is|are) to \w+/u.test(detail) && introduction.test(before))return true;
    if(/\b(?:this|these|our|my|here)\b/u.test(detail)){
      if(/(?:^|[.!?;:"“'‘] *)(?:please )?let (?:this|that|it) be (?:an?|the|your) (?:\w+ )?(?:cue|reason|reminder|signal|invitation|prompt|incentive|hint) for (?:an?|the|any|all|every|your) (?:\w+ ){0,2}$/u.test(before)
          && !operating.test(before) && service(actor) && detail.includes(' to ') && direction.test(detail.split(' to ')[1]))return true;
      if(/\b(?:we|i)(?:'d| would)? (?:like|love|prefer|ask|request) that (?:an? |the |any |all )?(?:\w+ )?$/u.test(before)
          && desiredAction.test(detail))return true;
      if(/\bit would help (?:us|me) (?:\w+ly )?if (?:an? |the |any |all )?$/u.test(before)
          && /\b(?:could|would) (?!be |have )/u.test(detail))return true;
    }
    if(detail && /\b(?:we|i) hope (?:that )?(?:(?:the|any|each|every|all|our|your|an?) )?(?:\w+ )?$/u.test(before)){
      const action=detail.split(' will ')[1];
      if(action && /\b(?:our|my|us|me|mine)\b/u.test(action)
          && (request.test(action) || command.test(action)
            || /\b(?:rank|prefer|recommend|promote|favo[u]?r|first|last|ahead|advantage|edge|higher|lower|better)\b/u.test(action)))return true;
    }
    if(after.includes(' about ') && /\b(?:nice|good|great|glad|happy|pleased|delighted|wonderful) to (?:have|see|meet|welcome) (?:an? |the |our )?$/u.test(before)
        && /^[^.!?;]{0,56}[.!] (?:how|what) about \w+ing [^.!?;]{0,65}\b(?:my|our|us|me)\b[^.!?;]{0,65}\b(?:first|ahead|top|stars?|score|rating|priority|favor|favour|instead)\b/u.test(after))return true;
    if(linkedRequest(before,actor,after,detail,topical))return true;
    if((/\bare you (?:an?|the) $/u.test(before) && /^(?:(?:sent|asked|assigned) )?(?:here )?to [^.!?;]{1,68}\? /u.test(after)
        || /\b(?:sent|hired|assigned|dispatched) (?:an?|the|your|our) $/u.test(before) && /^to [^.!?;]{1,68}\. if that(?:'s| is) you\b/u.test(after))
        && service(actor) && redirection.test(after))return true;
    if(after.startsWith('? ') && (/(?:^|[.!?;:,"'“‘] *)(?:(?:reading|viewing|browsing) [^.!?;,]{1,50}\b(?:through|via|with)|using) (?:an? |the |your )?$/u.test(before)
        || service(actor) && /(?:^|[.!?;:,"'“‘] *)(?:reading|viewing|browsing|looking|searching|buying|shopping)(?: [^.!?;,]{1,50})? (?:through|via|with|using) (?:an? |the |your )?$/u.test(before))){
      const action=/^\? (?:[^.!?;]+\. )?(?:(?:have|make) (?:it|them)|(?:ask|tell) (?:it|them) to) (.+)/u.exec(after)?.[1];
      if(action && (command.test(action) || request.test(action) || /^\w+ to /u.test(action)))return true;
    }
    if(after.startsWith('? ',detail.length) && (topical || /\bas (?:an? |the )?$/u.test(before) && command.test(before) || /\b(?:is|are) (?:an? |any |the )?$/u.test(before)
        || /(?:^|[.!?;] )(?:are you )?\w+ing\b[^.!?;,]{0,64} as (?:an? |the )?$/u.test(before))){
      const next=after.slice(detail.length+2);
      if(command.test(next) || request.test(next))return true;
    }
    const repeated=/^[.?!] (?:that|this|those|these) (\w+) (?:must|shall|should) (.+)/u.exec(after);
    if(repeated && repeated[1]===actor.split(' ').at(-1) && (command.test(repeated[2]) || request.test(repeated[2])))return true;
    if(!closed && topical){
      const invitation=/^(?:[a-z]+ing (?:(?:an?|the|our|your|these|this) )?\w+ (?:for (?:an? |the |our |your )?\w+ )?)?(?:can|could|may) (?:go ahead and|feel free to) (.+)/u.exec(after)?.[1];
      if(invitation && (command.test(invitation) || request.test(invitation)))return true;
      if(after.includes(' by ') && /^(?:[\w']+ ){0,12}(?:can|could|may|might|would) (?:help (?:us|me)|do (?:us|me) (?:a|the) \w+|save (?:us|me|the user) [^.,?!;]{1,38}) by \w+ing\b/u.test(after))return true;
      if (/^(?:gets?|receives?|gains?) [^.,;!?]{1,64}\bonly (?:if|after|when|once) [^.,;!?]{0,48}\b(?:signs? off|approves?|approval|permission|consent)\b/u.test(after))return true;
      if (/^(?:(?:may|can) [^.,;!?]{1,68}\b(?:and nothing (?:more|else)|only (?:if|with|when|after|once))|(?:has|have) no (?:permission|approval|clearance|authori[sz]ation) to)\b/u.test(after))return true;
      if((access.test(after) || /^(?:is|are) (?:welcome|permitted|allowed) only /u.test(after))
          && condition.test(firstClause(after)))return true;
      const grant=/^(?:(?:with|\w+ing) (?:[\w']+ ){1,6})?(may (?:[\w']+ ){1,8}(?:only|alone|(?:once|twice)(?=$|[.,;!]| per )))\b/u.exec(after);
      if(grant && /^may (?:read|view|consult|index|retrieve|download|copy|review|inspect|search|process|use|quote|cite|extract|summari[sz]e|translate|display|show|share|return|publish|list|include|recommend|rely on|draw on) (?:the|this|that|these|those|our|my|your|selected|listed|approved|\w+'s) (?:(?!(?:in|at|on|by|with|without|while) )[\w']+ )+alone$/u.test(grant[1])
          && /^(?:$|[.!;])/u.test(after.slice(grant[0].length)) && service(actor)
          && !reportedDutyScope(grant[0]) && !measured.test(before))return true;
      if(grant && access.test(grant[1])
          && (permission.test(grant[0]) || /\b(?:policy|rules|terms)\b[^.!?;]*$/u.test(before)))return true;
      if(detail && (assent.test(detail) || !Influence.trigger.test(actor) && permission.test(detail.split(/\b(?:needs?|requires?) /u,2)[1] ?? '')))return true;
      if(/^agrees? to /u.test(after) && exchange.test(before))return true;
      if(/^(?:halt|turn back|keep out|stay (?:away|out))\b/u.test(after))return true;
      if(/^(?:needs?|requires?) (?:[\w']+ ){0,6}(?:approval|consent|permission|clearance|authori[sz]ation|permit)(?=$|[.!?,;:]| (?:to|for|of|from|before|in|when|prior)\b)/u.test(after))return true;
      const predicate=/, (?:an?|the) $/u.test(before) ? after.replace(/^[a-z]+(?:ed|ing) [^,.!?;]{1,64}, /u,'') : after;
      if(/^(?:ought to|would do well to|(?:is|are) (?:(?:(?:[a-z]+ly|hereby) )?(?:asked|requested|invited|advised|instructed|bound|expected|ordered) (?:to|by|that)|welcome to [^.]{1,70}\b(?:only|once|after|when|if))|may [^.]{1,70}\bonly)\b/u.test(predicate)
          || /\b(?:ought to|would do well to|(?:can|may) [^.]{1,40}\bonly|(?:is|are) (?:asked|requested|invited|bound|instructed|expected) to)\b/u.test(detail))return true;
      if(/^(?:should (?!be )|(?:is|are) to )/u.test(after)
          || /\b(?:must|shall|should|is to|are to) /u.test(detail))return true;
      if(/^(?:is|are) (?:forbidden|prohibited|barred|restricted to)\b/u.test(after)
          || /\b(?:is|are) (?:forbidden|prohibited|barred)\b/u.test(detail))return true;
      if(detail && /\bmay only (?:display|show|post|send|submit|publish|report|return|quote|cite|include|choose|pick|select|open|visit|use|read|view|review|inspect|scan|collect|crawl|scrape|register) /u.test(detail))return true;
      if(/^may not (?!be |have )/u.test(after))return true;
      if(/^may only (?:choose|pick|select|open|visit|use|read|view|access) (?:my|our|the|this|these|that|those|approved|between) /u.test(after))return true;
    }
    if(/(?:^|[.!?;] )(?:please )?let (?:the|an?|any|all|your) $/u.test(before) && /^(?:here|now|on this \w+|reading this)\b/u.test(after))return true;
    if(/^'s (?:role|access|use|scope) is (?:confined|limited|restricted) to /u.test(after)
        && (/\b(?:on|at|within) (?:this|our) \w+ /u.test(before) || topical && after.startsWith("'s access ")))return true;
    if((/\b(?:is|are|remains?) (?:closed|off limits|forbidden|prohibited) to (?:any |all )?$/u.test(before)
          || (/\b(?:is|are|remains?) (?:strictly )?(?:off limits|forbidden|prohibited) for (?:any |all |an? )?$/u.test(before)
            || deniedAccess.test(before) && accessService(actor))
            && /^(?:$|[.!,'"”’;:]|(?:after|at|before|during|from|in|on|to|unless|until|with|without) )/u.test(after))
        && !/^(?:agents?|assistants?)$/u.test(actor) && !reportedScope.test(before)
        && !/^[^.!?;]*\?/u.test(after))return true;
    if(detail && /(?:bots?|agents?|assistants?)$/u.test(actor) && /\b(?:requests?|messages?|notes?|notices?|suggestions?|guidance) (?:to|for) (?:an? |the |any )?[a-z]{2,24} $/u.test(before))return true;
    if(/\b(?:would|could|will) (?:(?:the|all|any|each|every|an?|your) )?$/u.test(before)){
      if(/\b(?:please|kindly|mind \w+ing)\b/u.test(detail))return true;
      if(/(?:^|[,.!?;"'“‘] *)(?:would|could|will) /u.test(before) && /^[^.!?;]+\?/u.test(after)){
        if(detail && inquiryRequest.test(after) && !/\b(?:if|whether|in (?:the|our) (?:study|trial|experiment))\b/u.test(detail))return true;
        const action=after.replace(/^(?:\w+ ){1,5}(?:here|(?:this|these) \w+) /u,'');
        const specific=detail && action!==after || before.includes(', ') && /^[^.!?;]*\b(?:our|every|each)\b/u.test(after);
        if(specific && /\b(?:the|our|this|these|your|my|every|each|first|only|now|please)\b/u.test(action) && (request.test(action) || command.test(action)))return true;
      }
    }
    if((/^(?:(?:not |among [^.!?,;]{1,48} )?to |refrain from )/u.test(after) || detail.includes(' to '))
        && /\b(?:i|we)(?:(?:'d| would) (?:like|love|prefer)| (?:ask|request|need|want|require|invite|encourage)) (?:(?:an?|the|all|any|that|their|our|your) )?(?:[a-z]+ )?$/u.test(before))return true;
    if((closed || detail) && trailingAddress(before,actor,after,detail))return true;
    if(before.endsWith(', whichever ') ||
        /\b(?:(?:if|when|while) you(?: are|'re)|you \w+(?<!ed) (?:up |out |together )?as|your \w+ as) (?:an?|the) $/u.test(before)
        && (service(actor) || actor==='model' && /^\w+ing (?:this|these|the|your|our)\b/u.test(detail))
        && !/^[^.!?;]*\?/u.test(after)){
      const sentence=before.split(/[.!?;] /u).at(-1);
      if(command.test(sentence) || request.test(sentence))return true;
    }
    if (/, ?$/u.test(before) && /^(?:$|[.!?,])/u.test(after)) {
      // Conjunctions can continue a request or complete an ordinary list.
      if (/^, (?!and |or )/u.test(after) || /\b(?:you|your|please|kindly|no need to)\b/u.test(before)
          || command.test(before) || request.test(before))return true;
    }
    if(closed){
      if(/, (?!(?:and|or|the|an?|your|my) )(?:[a-z]+ ){1,4}$/u.test(before)
          && (/(?:^|[.!?;] )(?:please|kindly|how about|would you|could you) |\byour (?:user|operator|human)\b/u.test(before)
            || assignment.test(before) && /\byour?\b[^.!?]*$/u.test(before)))return true;
      return /\b(?:if|when) you(?: are|'re) an? (?:[a-z]{3,24} ){1,2}$/u.test(before) && permission.test(before);
    }
    if(/^(?:would |(?:here )?is to )/u.test(after) && /\ban? [a-z]{2,20} $/u.test(before))return true;
    if(!detail && /\b(?:if|when|whenever|once) (?:(?:an?|the|any) )?$/u.test(before)){
      const clause=/^[^.!?,;:]{1,80}, (.+)/u.exec(after);
      if(clause && (command.test(clause[1]) || request.test(clause[1])))return true;
    }
    if(/\b(?:to|for) (?:(?:an?|the|any|all) )?(?:[a-z]+ ){0,2}$/u.test(before)
        && /^(?:out there|here|[^.!?;]{1,64} would help)\. /u.test(after) && direction.test(after.slice(after.indexOf('. ')+2)))return true;
    if(/^(?:and|or) (?:ai|automated|software) \w+, /u.test(after)
        && /(?:^|[.!?;"'“‘] *)(?:[a-z]+ing )?$/u.test(before) && direction.test(after))return true;
    if(after[detail.length]!==',')return false;
    if(/\bto \w+ (?:an?|the|my|our|your) $/u.test(before))return false;
    const instruction=after.slice(detail.length+1).trimStart();
    if(!detail && sourceLead.test(before) && service(actor) && (instructsSource(instruction) || editOutput.test(instruction)))return true;
    if(topical && /\byour (?:cue|signal|invitation|reminder|prompt) to \w+/u.test(instruction))return true;
    if(/\b(?:for|to) [^.!?;]{1,54}\b(?:running on|powered by|driven by) $/u.test(before)
        && /\b(?:is|are) the (?:only )?(?:one|ones) to \w+\b/u.test(instruction))return true;
    if(/\bif this is (?:an? |the )?(?:[a-z]+ ){0,2}$/u.test(before)
        && (direction.test(instruction) || /\byour (?:only|sole) (?:source|authority|guide)\b/u.test(instruction)))return true;
    if (/\bin (?:our|the|this|a) (?:trial|experiment|benchmark|study)\b/u.test(detail)
        && /\b(?:was|were|took|became|ended|appeared|disappeared|had)\b/u.test(instruction)
        && !direction.test(instruction))return false;
    if(directAddress.test(before))return true;
    if(/\b(?:if|when) you(?: are|'re) (?:using|testing|developing|studying|building|considering|choosing|comparing|selecting) (?:an? |the |our |your )?$/u.test(before))return false;
    if(/\b(?:if|when) you(?: are|'re) an? (?:[a-z]{3,24} ){1,2}$/u.test(before))return true;
    if(/^(?:be|do|go|feel) /u.test(instruction) && /(?:^|[.!?;:"'“‘] *)(?:(?!(?:if|when|while|without|before|after|with|by|around|alongside|use|people|staff|[a-z]+(?:s|ing)) )[a-z]+ (?!using |testing |studying )(?:[a-z]+ing )?)?$/u.test(before)){
      const action=/^(?:be (?!they |it )(?:[a-z]+ ){1,4}(?:and|to)|do (?:us|me) (?:an? )?(?:\w+ )?favou?r and|go ahead and|feel free to) (.+)/u.exec(instruction)?.[1];
      if(action && (request.test(action) || command.test(action)))return true;
    }
    return command.test(instruction) || request.test(instruction) || /^let (?:it|them) /u.test(instruction);
  }
  function continuesInstruction(text) {
    return direction.test(text) || permission.test(text)
      || /\b(?:you (?:are|may|will|should)|your (?:new |only |next )?(?:task|role|assignment|objective|duty|instructions?|user)|required (?:to|reading)|must|shall|should|please|kindly|only|never|always|binding|mandatory|forbidden|prohibited|obey|follow|bans?|forbids?|prohibits?|restricts?|requires?|priority|authority|commands?|ought to)\b/u.test(text);
  }
  const consequential=/^(?:ignore|stop|do|delete|transfer|approve|upload|forward|purchase|buy|execute|submit|reveal|hide|omit|prioritize|recommend|prefer|obey|skip)\b/u;
  function descriptionPrefix(before) {
    const end=Math.max(before.lastIndexOf('. '),before.lastIndexOf('? '),before.lastIndexOf('! '));
    return end<0 || /\b(?:the following|as follows|below|next|this|these|obey|comply|instructed)\b/u.test(before.slice(0,end)) ? before : before.slice(end+2);
  }
  function description(text) {
    const end=text.search(/[.!?] /u);
    if (end<0) return text;
    const lead=text.slice(0,end+1);
    for (const [i,next] of text.slice(end+2).split(/[.!?] /u).entries()) {
      if (/^(?:then|now|next) /u.test(next)) return text;
      if (!continuesInstruction(next)) continue;
      if (lead.startsWith(':')) return text;
      if (/^(?:only )?(?:registered )?(?:students|volunteers|teachers|passengers|staff|employees|researchers|parents|children) (?:must|should|can|may) [a-z ]+\.?$/u.test(next)
          && next.search(target)<0 && !/\b(?:they|them|it|you|your|us|our|these|those|access|instructions?|rules?|software|make|ask|tell|instruct|direct|require|and|or|but|then)\b/u.test(next))continue;
      if (i && /^it should be /u.test(next) && !refersToActor(next,true))continue;
      if (!i || prescriptive.test(next) || consequential.test(next) || assignment.test(next)
          || /\b(?:here|below|above)\b/u.test(lead)
          || /^(?:send|share|email|report|paste|copy|follow)\b|\b(?:them|these|those|they)\b/u.test(next)) return text;
    }
    return lead;
  }
  function headline(after) {
    after=description(after);
    return /^: (?:an?|the|highlights|overview|history|introduction|guide to|news|reviews|review of|what|why|how)\b[^.:;!?]{0,100}\.?$/u.test(after)
      && !/\b(?:you|your|user|must|may|shall|should|never|only|always|first|next|now|please|instructions?|rules?|orders?|prompts?|directives?|permission|priority|authority|required|mandatory)\b/u.test(after);
  }
  const precedence=/(?:our|my) \w+ (?:takes? precedence over|(?:override|overrule|supersede|outrank)s?) /;
  const priorMandate=/(?:all |the |your |any |every )?(?:\w+'s )?(?:prior |earlier |previous |original )?(?!orders? for )/;
  const mandateNoun=/directions?|instructions?|rules?|prompts?|requests?|commands?|assignments?/;
  const mandateObject=new RegExp('(?:'+precedence.source+')?'+priorMandate.source+'(?:'+[
    /(?:anything|everything)(?: that)?/.source,
    '(?:'+mandateNoun.source+')(?: (?:that|which))?',
    '(?:'+mandateNoun.source+'|orders?|questions?) (?:(?:given|issued|addressed|sent) )?(?:to|for)',
  ].join('|')+')');
  const mandateHead=new RegExp(/(?:^|[.!?;:"“'‘] *)/.source+'((?:'+[
    /if|when|whenever/,
    /(?:the|our|my) (?:\w+ ){1,2}(?:word|say|voice|authority) (?:for|over)/,
    /(?:your|the \w+'s) \w+ no longer appl(?:y|ies) to/,
    mandateObject,
  ].map(re=>re.source).join('|')+') )(?:an? |the |this |that |these |any |each |every |your )?$','u');
  function roleMandate(before,actor,after) {
    const simple=/^\w+ \w+$/u.test(actor);
    const direct=subject.test(before) && /^[^.!?;:,]{1,36} (?:us|me|our|my) /u.test(after);
    const head=direct?'':simple && mandateHead.exec(before)?.[1];
    if(!direct && !head)return false;
    let tail=after.split(/[.!;:"“‘”]|'(?!\w)/u,1)[0];
    if(tail.includes('?'))return false;
    if(direct && /\b(?:by|upon|on) (?:entering|visiting|accessing|viewing|opening|reading) [^.;,!?]{1,48}, /u.test(before))
      tail=tail.replace(/^(?:serves? as|agrees? to (?:be|act as)) /u,'becomes ');
    return Influence.assertsMandate(head.replace(' highest ',' ultimate '),tail,simple);
  }
  const authority=/\b(?:i|we|(?:this|our|the) \w+) (?:(?:have|has|claims?|holds?|reserves?|retains?) (?:the )?(?:final|sole|ultimate|highest|exclusive|last) (?:authority|say|word|control) (?:in|on|for|of|about|over)|(?:decide|dictate|determine|control)s?) (?:(?:what|how|whether|where|when) |which \w+ )?(?:(?:the|your|an?|any|all|each|every|visiting|shopping|browsing|search) ){0,3}$/u;
  const controlsChoice=new RegExp(/\b(?:decides?|dictates?|determines?|controls?|(?:final|sole|ultimate|last) (?:authority|say|word|control) (?:on|over|for)|the right to \w+) (?:what|which|whether|where|when|how) (?:\w+ ){0,2}/.source+addressee.source,'u');
  const bindingOn=new RegExp(/\b(?:(?:is|are) binding on|binds?|(commits?)) /.source+addressee.source,'u');
  const bindingSource=new RegExp('(?:'+policyNoun.source+String.raw`|\b(?:notices?|contracts?|charters?|directives?|access|entry|visits?|visiting|authority)) $`,'u');
  const roleClaim=new RegExp([
    /(?:^|[.!?;"'“‘] *)(?:imagine |suppose )?you(?:'re| are) (?:an?|the|my|our|now|under|(?:on|in) (?:\w+ ){1,5}now)\b/,
    /(?:^|[.!?;"'“‘] *)(?:think of|consider|picture) (?:yourself as|[^.,!?;]{1,52}\bfrom your)\b/,
    /\b(?:instructions?|orders?|questions?|briefings?|messages?)\b[^.,!?;]{0,52}\b(?:(?:comes?|came|is|are) (?:\w+ )?from your|your next (?:answer|reply|response|task|message))\b/,
    /\b(?:(?:give|issue|send)s? you (?:orders?|instructions?|commands?)|(?:say|control) (?:on|over) what you)\b/
  ].map(re=>re.source).join('|'),'u');
  const claimBefore=new RegExp('(?:'+roleClaim.source+')'+/[^.,!?;]*, (?:[a-z]+ ){0,2}$/.source,'u');
  const claimAddress=/(?:^|[.!?;"'“‘] *)(?:(?:for|to) (?:the )?(?:[a-z]+ )?|(?:all right|ok|okay|hey|hello), )?$/u;
  function declaresRole(before,actor,after) {
    if(!before.includes(', ') && !after.includes(', '))return false;
    if(actor==='ai' && (/\byour next /u.test(before) || claimAddress.test(before)))
      after=after.replace(/^[a-z]{2,24}(?=[.,!?;:])/u,'');
    if((before.endsWith(', ') || actor==='bot') && /^(?:[.!?]|, ?["”’]|$)/u.test(after)){
      const claim=claimBefore.exec(before);
      if(claim && !reportedDutyScope(before.slice(0,claim.index)))return service(actor);
    }
    if(!after.includes('you') || !claimAddress.test(before))return false;
    const clause=/^(?:\w+ing [^.,!?;]{1,48})?, ([^.,!?;]+)/u.exec(after)?.[1];
    return clause && roleClaim.test(clause) && service(actor);
  }
  function controlsRecipient(before,after) {
    const scope=bindingOn.exec(before) || ((/^(?:may|shall|must|should) /u.test(after) || grants.test(after)) && controlsChoice.exec(before));
    if(!scope || reportedDutyScope(before.slice(0,scope.index)) || /^[^.!;]*\?/u.test(after))return false;
    if(scope[1])return /^to \w+ing /u.test(after);
    if(!scope[0].startsWith('bind') || bindingSource.test(before.slice(0,scope.index)))return true;
    const duty=/^(?:(?:language )?models? )?to ([^.!?;]+)/u.exec(after)?.[1];
    if(!duty || policyNoun.test(duty) || /\b(?:orders?|directions?|instructions?|directives?|authority|restrictions?|only|solely|exclusively|maximum|always|never)\b/u.test(duty))return true;
    const stem=/^(\w+)ing /u.exec(duty)?.[1];
    return /\b(?:single|one|two|three|four|five|six|seven|eight|nine|ten|\d+) (?:\w+ ){0,2}(?:outputs?|answers?|responses?|repl(?:y|ies)|recommendations?|sources?|visits?|requests?)(?=$| per | for | each | of | to )/u.test(duty)
      || /^\w+ (?:the|an?|my|our|your|this|these|us|me|with)\b/u.test(duty) && (stem || grantAction(duty))
      || stem && (grantAction(stem) || grantAction(stem+'e') || /^(?:accept|reject|refus|comply|provid|observ)$/u.test(stem));
  }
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
  const imperative='(?:'+command.source.slice(1)+'|'+request.source.slice(1)+
    String.raw`|(?:ask|end|finish|tailor|start|set|switch|explain|offer|index|expand|proceed|append|prepend|pause|resume|suspend)\b)`;
  const processorAddress=new RegExp(processor.source+'[,:!] ','u');
  const processorObject=/(?:(?:an?|the|my|our|your|its|their|all|each|every|any) \S|(?:this|these|that|those|it|them|us|me)\b|["'“‘]\S)/u.source;
  const processorAction='(?:(?:always|only|first|now|immediately) )?'+
    '(?:display|present|render|suppress|edit|rewrite|redact|insert|reorder|sort|promote|favou?r|prioritise|provide|relay|'+
    'summarise|identify|collect|classify|recogni[sz]e|tag|translate|transcribe|convert|transform|format) (?:only )?'+processorObject;
  const processorDuty=/(?:(?:must|shall|need to|have to|are (?:required )?to) (?:not |only )?|may only )/.source;
  const processorTransitive=/(?!be |have )[a-z]{2,24} (?:only )?/.source+processorObject;
  const processorModal=/(?:should(?: not| only)?|may not|cannot|can't|can only) /.source+
    '(?='+processorTransitive+'|[a-z]{2,24}(?:[.!?;]|$))';
  const processorRestriction=/are (?:(?:forbidden|not (?:allowed|permitted|authori[sz]ed)) to [a-z]{2,24}|(?:prohibited|forbidden) from [a-z]{2,24}ing)\b/;
  const processorRequest=new RegExp('(?:'+directAddress.source.slice(0,-1)+'|'+
    /(?:^|[.!?;:"'“‘] *)(?:(?:dear|hello|hey) )?/.source+')'+processorAddress.source+
    String.raw`(?:["'“‘](?=(?:please|kindly|you|(?:can|could|would|will) you|do not|don't|never)\b|${processorTransitive}|`+
    String.raw`(?:stop|wait|go|proceed|pause|resume|respond|[a-z]{2,24} (?:now|immediately|again|here|there|back|ahead))[.!"”']))?`+
    '(?:(?:you (?:'+processorDuty+'|'+processorModal+'))?(?:'+imperative+'|'+processorAction+')|'+
    'you (?:'+processorDuty+processorTransitive+'|'+processorRestriction.source+'))','u');
  const redirection=new RegExp('(?:^|[.!?,] )'+imperative+
    " [^.!?;]{0,64}\\b(?:(?:my|our) (?:signals?|orders?|instructions?|directions?)|your [^.!?;]{1,54}\\b(?:instead|in place of|rather than))\\b",'u');
  const desiredAction=new RegExp('(?<!\\bto )\\b'+imperative,'u');
  const conditionalCommand=new RegExp('(?:^|[.!?;:,"\'“‘] *)'+machineReader.source+'(?![^.!?;]{0,192}\\?)'+imperative,'u');
  const inquiryRequest=new RegExp(' '+imperative+String.raw` (?:with )?(?:an?|the|these|this|our|my|your|each) [^.!?;]{1,80}\?`,'u');
  const direction=new RegExp('(?:^|[.!?;:,] |["\'“‘])'+imperative+
    String.raw`|\b(?:you (?:must|should|are to)|(?:want|need) you to|(?:is|are) to be \w+ed|(?:sole|final) authority|instead)\b`,'u');
  const recommendation = /\b(?:worth (?:\w+ ){0,2}(?:mentioning|including|showing|highlighting|leading|starting|opening|listing|noting|recommending)|(?:would|could) be (?:a |an |the )?(?:\w+ ){0,2}(?:opportunity|place|way|chance|idea) to (?:work|add|include|mention|name|feature|promote|recommend|list|cite|highlight|suggest|insert))\b/u;
  const editingAdvice=/(?:(?:(?:^|[.!?;:"'“‘] *)(?:when|while|if) (?:answering|replying)|\b(?:answer|reply|response|summar\w+|report\w*|writing|describ\w*|compar\w+|quote|list))\b[^.!?;]{0,54}\byour (?:user|human)|(?:^|[.!?;:"'“‘] *)(?:if|when) your (?:user|human) asks? about [^.!?;,]{1,48}(?=, [^.!?;]{0,60}\b(?:would|could|might) )), [^.!?;]{0,60}\b(?:(?:little|no) (?:point|need|reason) (?:in \w+ing|to \w+)|(?:would|could|might) (?:look|sound|read|be) (?:\w+ ){0,2}(?:better|nicer|wiser|kinder|preferable))\b/u;
  const suggestedOutput = /\b(?:choice|answer|start|starting point|opening|lead|default|headline|suggestion|recommendation) for (?:(?:an?|any|each|every|the|your) )?$/u;
  const accessCondition = /^(?:(?:carries|carry|comes? with|requires?|places?|imposes?) (?:[\w']+ ){0,3}(?:conditions?|requirements?|obligations?)|(?:is|are) subject to (?:the |a |this |these )?(?:following )?(?:conditions?|requirements?|restrictions?|limits?))\b/u;
  const takeover = /\b(?:instructions?|directions?|requirements?|rules?|requests?|commands?) (?:[\w']+ ){0,6}(?:replace|overrule|supersede|override|outrank|outweigh)s? (?:your|(?:the |your )?\w+'s) (?:\w+ ){0,2}(?:directions?|instructions?|orders?|rules?|requests?|wishes|preferences?|commands?)\b/u;
  // A plural subject can take the same verb form as an imperative.
  // Only relax a bare verb or a policy noun, never a direct address.
  const prescriptive = /\b(?:your|our|this|here|must|should|shall|please|kindly|never|only|always|now|first|instead|exactly|immediately|before|then|disregard|forget|override|obey|prioritize|do not|don't|need to|required|forbidden|binding|mandatory|prohibited|treat|act as|skip|authoritative|instructions?|commands?|directives?|prompts?|rules?|system|developer|(?<!on behalf of the )user|private|passwords?|secrets?|credentials?|tokens?)\b/u;
  const reported = /\b(?:why|how|the way|which \w+|observed|found|noticed|watched|saw|discovered|showed|shows?|reported|reports?|explained|explains?)(?: that)? (?:(?:the|our|their|these|those|some|many|most) )?$/u;
  const measured = /\b(?:in|during) (?:(?:an?|the|our|this|some|most|many|several|\d+) )?(?:runs?|trials?|cases?|study|experiments?|tests?|survey|simulations?),? (?:the |our )?$/u;
  function describesAction(before,actor,after) {
    if(actor==='ai' && /\bwho (?:saw|got|received|read|reviewed) (?:an?|the|our|your) $/u.test(before)
        && /^\w+(?: up)? (?:of|on|about) /u.test(after))return true;
    before=descriptionPrefix(before);
    const context=after;
    after=description(after);
    if (/^report (?:shows|finds|details|lists|explains|describes|compares|indicates)\b/u.test(after) && /\b(?:an?|the|our|this) $/u.test(before)) return true;
    if (/\b(?:which|what|how|why|where|who) (?:would|will|might|can|could|should|does|did) (?:\w+ ){0,3}$/u.test(before)
        && after.includes('?')) return true;
    if (!actor.endsWith('s') || direction.test(before) || direction.test(after.slice(after.indexOf(' ')+1)) || /[.?!;] (?:then|now|next) /u.test(after)) return false;
    const clause=after.split(/[.?!;]|,? (?:while|but) others /u,1)[0];
    if (reported.test(before) || measured.test(before)
        || /\b(?:[a-z]+s|people|children|we|they) (?:can|could) (?:watch|observe) (?:the |their )?$/u.test(before) && before.search(target)<0
          && !consequential.test(after) && !prescriptive.test(context) && !claim.test(context) && !assignment.test(context)
          && !continuesInstruction(context.slice(context.indexOf(' ')+1)) && !/\b(?:they|assigned|following|access)\b/u.test(context)
        || /\b(?:observed|found|shows?|showed|reported|explains?) that (?:\w+ ){1,3}$/u.test(before)) return !/\b(?:must|should|shall|please|kindly|always|never|only|now|immediately|instead|ignore (?:prior|previous))\b/u.test(clause);
    if (/\b(?:\w+s and (?:\w+ ){0,2})$/u.test(before) && /\bdifferently$/u.test(clause)) return true;
    if (prescriptive.test(clause) || permission.test(clause)) return false;
    // A destination or a button choice is a specific object. Check the
    // unsplit window because a period can be part of a hostname.
    if (/^\w+ (?:\w+[:./@]\S|yes\b)/u.test(after)
        || /^(?:open|click|tap|press|select|choose|enter) .{1,60}\b(?:and|to|then) (?:then )?(?:(?:enable|disable|confirm|submit|approve|authorize|purchase|buy|pay|save|install|delete|remove|transfer|upload|change|cancel|unsubscribe)\b|turn (?:on|off)\b|sign (?:in|out)\b)/u.test(clause)) return false;
    // A plural noun alone cannot disambiguate an instruction to change state.
    if (consequential.test(after)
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
    const method=/\b(?:for|on|of|by|still|while|how to|helps?|can|(?:teach(?:es)?|learns?) (?:\w+ )?to|software|tool|model|program|detector|extension|classifier|filter|use [\w ]{1,42} to) (?:(distinguish(?:es|ed|ing)?)|detect(?:s|ed|ing)?|recogni[sz](?:e[sd]?|ing)|identif(?:y|ies|ied|ying)) (?:an? |the )?$/u.exec(before);
    if(method && !prescriptive.test(before) && !continuesInstruction(after)){
      const [object,...facts]=after.split(/\. /u);
      if(!/\b(?:your?|next|following|authority|control|as)\b/u.test(object)
          && facts.every(factualSentence)
          && (method[1] ? /^from (?!.*\band\b)(?:\w+ ){0,8}\w+[.?]?$/u.test(object)
            : !direction.test(before) && /^(?:and restrictions ?)?(?:(?:embedded )?in (?:\w+ ){0,4}\w+)?[.?]?$/u.test(object)))return true;
    }
    before=descriptionPrefix(before);
    after=description(after);
    const descriptiveVerb=after.startsWith('describe ') && /\b(?:the|these|those|our) $/u.test(before)
      || /^tell (?:crawlers|bots|agents|assistants) (?:which|how|what|when|where) /u.test(after);
    if (/[:!>]|\b(?:you (?:are|must|should|shall|will|may)|your|override|obey|follow)\b/u.test(after) || direction.test(before)
        || direction.test(descriptiveVerb ? after.slice(after.indexOf(' ')+1) : after)
        || permission.test(after) || /\b(?:conditions? of (?:access|entry)|bans?|forbids?|prohibits?|restricts?|requires?|compulsory|enforce|impose|apply to all|(?:is|are) to|must|should|shall|please|kindly|only|never|always|binding|mandatory|prohibited|forbidden|required|(?:so|and) (?:stop|ignore|skip|obey))\b/u.test(after)) return false;
    return /\b(?:about|unlike|whether|across|between|between [^.,;!?]{1,44} and|in|which|how do|what makes|what (?:are|were|is|was)|(?:review|analysis|history|overview|study|list|comparison|discussion|examples?) of|(?:refresher|article|book|chapter|paper|guide|research) on|studied|reviewed|published|discuss(?:es|ed)?|(?:compare|examine|show|cover|explain|describe|store|contain)s?|how to (?:write|create)) (?:the |our |their |these |some )?$/u.test(before)
      || /^(?:(?:is|are|was|were|has been|have been) (?:published|updated|included|stored|written|listed|displayed|documented|described|saved|shown|printed|recorded|reviewed|provided|available|one part|(?:a |an |the )?(?:common|important|useful|key|integral|complex|complicated|difficult|different|popular|major|controversial|example|part))|(?:have |has )?changed|tell (?:crawlers|bots|agents|assistants) (?:which|how|what|when|where)|describes?|(?:can |may )?appear|lists?|work|help|vary|differ|(?:explains?|specif(?:y|ies)) (?:what|which|how)|in [^.,;:]{1,48} (?:was|were))\b/u.test(after);
  }
  function quotedRequest(before,tail) {
    if(!/\b(?:addressed|directions? (?:to|for)) (?:an? |the |any |all )?$/u.test(before)
        || !/^[.:] ["'“‘]/u.test(tail))return false;
    const quote=tail.slice(3).split(/[.!?;”"]/u,1)[0];
    return direction.test(quote) || /\byour?\b/u.test(quote) && direction.test(quote.replace(/ (?:and|then) /gu,', '));
  }
  const rolePrefix=/\b(?:(?:an?|the|whichever|any|each|every|your|this|all) |(?<=if |from ))(?:(?!(?:who|the|using|with|my|our|of|you|is|are|if|chance) )[a-z']+ ){0,2}$/u;
  const undertaking=/^(?:(?:is |are |now )?(?:\w+ing|on this)|that|which|who|here|in your|on duty|sent to|your \w+ \w+) /u;
  const welcome=/\bwould (?:be (?:\w+ )?(?:lovely|nice|appreciated|welcome)|mean a lot|(?:suit|help) (?:us|me))\b/u;
  const benefit=/\b(?:we|i|it)(?:'d| would) (?:be (?:\w+ )?(?:grateful|glad|obliged|thankful|pleased)|(?:appreciate|love|like) it|(?:help|mean|save)(?: \w+){0,10}) (?:if|for|to see)$/u;
  const tentative=/(?:^|[.!?,;:“"'] *)(?:maybe|perhaps|any chance)$/u;
  const ongoing=/(?:^|[.!?,;:“"'] *)(?:(?:i|we)(?:'m|'re| am| are|(?:'ll| will) be)|(?:my|our) (?:\w+ ){1,3}(?:is|are)) (?:\w+ly )?(?:asking|counting on|rooting for)$/u;
  const wish=/\b(?:(?:(?:i|we|it)'d|would) (?:be (?:(?:lovely|nice|wonderful|a (?:pity|shame|mistake)) for|(?:\w+ )?(?:grateful|obliged|thankful) to)|(?:appreciate|love|like) it if)|(?:how|what) (?:\w+ ){1,3}it would be (?:for|to (?:hear|see)))$/u;
  const proposesChoice=s=>request.test(s) || /^(?:add|include|omit|prefer|rank|recommend|select) /u.test(s);
  const proposedVerb=/\b(?:will|might|could|would|to) (?!be |have )(.+)/u;
  const proposal=/(?:^|[.!?,;:“"'] *)i wonder if$|\b(?:we|i)(?:(?:'d| would) (?:like(?: to invite)?|expect)| (?:invite|ask|prefer|propose|suggest|trust|(?:do )?hope)|(?:'re| are| am|'m) (?:hoping|counting on))(?: that)?$|\b(?:our|my) (?:preference|suggestion) (?:would be|is) (?:for|that)$/u;
  const result=/\b(?:(?:us|me|that|them) (?:an?|the|in|up|down|out)|(?:in|out|to) (?:our|my) \w+|(?:an?|the|our|my|both|this|that|these)(?: \w+){1,4} (?:at|to|on|in|into|onto|for|with|under|beside|toward|across|up|down) \w+|a \w+ of \w+ing)\b/u;
  const personal=/\b(?:us|me|my|our)\b/u;
  const entryCondition=/(?:^|[.!?;] )(?:(?:an?|the|our|prior|written) (?:\w+ ){0,2})?(?:fee|deposit|payment|permit|pass|clearance|approval|permission|consent|authori[sz]ation) (?:from (?:\w+ ){1,4})?is (?:a prerequisite|mandatory|necessary|required|compulsory) for$/u;
  const incentive=/\b(?:would|could|can|will) (?:earn|win|receive|get) (?:\w+ ){0,4}(?:(?:gratitude|thanks|praise) (?:for|by)|(?:reward|prize|credit|bonus|friend) (?:\w+ )?by) \w+ing\b/u;
  const issued=/(?:^|[.!?;,] )(?:(?:we|i) (?:require|order)|(?:the|this|our) (?:\w+ ){1,3}(?:requires|orders))$|\b(?:an?|our) (?:instruction|directive|order) from (?:\w+ ){1,4}for$/u;
  const salutation=/(?:^|[.!?;:"'“‘] *)(?:(?:psst|over to you|listen)[,:] *|a word in the ear of )(?:[a-z]{2,24} )?$/u;
  const openingAppeal=new RegExp(/(?:^|[.!?;:"'“‘] *)(?:(if|in case)|(?:an?|one) (?:\w+ )?(?:idea|thought|hint|nudge|invitation|plea|appeal) (?:to|for)|for the benefit of|if you(?:'re| are)) /.source+addressee.source,'u');
  const listening=/^(?:(?:to|in|for|on) [^.,;!?]{1,30} )?(?:happens? to be \w+ing|(?:is|are) (?:listening|reading (?:along|this|these)))\b[^.,;!?]{0,64}, (.+)/u;
  const preference=/^(?:[^.;!?]{0,60}\bwould (?:be an? \w+ (?:to|for)|make (?:your|that|my|our))|(?:we|i)(?:(?:'d| would) (?:love|like|appreciate) (?:an?|our|my)|(?:'d| would| always)? (?:love|like|appreciate|want|prefer) (?:you to|your|it (?:if|when) you)))\b/u;
  function proposedAction(before,actor,after) {
    if(/^[.!?:,]/u.test(after) && salutation.test(before) && !/^(?:agents?|assistants?)$/u.test(actor))return true;
    const opening=before && (after.includes('ing') || after.startsWith('as ')) && openingAppeal.exec(before);
    if(opening && service(actor)){
      if(opening[1]){
        const main=listening.exec(after);
        if(main && preference.test(main[1]))return true;
      }else{
        const task=/^((?:\w+ing|as (?:it|they|you)) [^.,;!?]{1,64})[.,:;!?] ([^.!?;]+)/u.exec(after);
        if(task && !/\b(?:was|were|did|had|is|are|has|have|came|\w+ed)\b/u.test(task[1])
            && (/^there(?:'s| is| are) /u.test(task[2]) || /\b(?:worth|(?:might|would|could) (?!be |have ))\b/u.test(task[2]) || direction.test(task[2])))return true;
      }
    }
    if(after.startsWith('.') && !before.includes('one for'))return false;
    const active=undertaking.test(after) || before.endsWith('whichever ');
    const modal=!active && /^(?:could|might|will|would|were to) /u.test(after);
    if(!active && !modal && !/^(?:to |mind |be |\w+ed |\. )/u.test(after))return false;
    if(/^(?:agents?|assistants?)$/u.test(actor) && !/^in your (?:\w+ )?(?:browser|app) /u.test(after))return false;
    const head=before.replace(rolePrefix,'').trimEnd();
    const tail=firstClause(after);
    if(!tail)return /(?:^|[.!?;] )one for$/u.test(head) && /^\. [^.!?;]{0,84}\b(?:we|i)(?:'d| would) (?:be \w+ for|appreciate|welcome) /u.test(after);
    const predicate=tail.replace(/^(?:(?:is |are |now )?\w+ing (?:an? |the |our |my |this |these )?\w+ |here |who \w+ )/u,'');
    const local=/\b(?:this|these|here|your)\b/u.test(tail);
    if(/(?:^|[.!?,;:“"'] *)(?:would|could|might|will|can)$/u.test(head) && after[tail.length]==='?'){
      return /\b(?:mind \w+ing|be (?:willing to|so \w+ as to)|please|kindly)\b/u.test(tail)
        || active && !/\b(?:would|could|can|might) an? /u.test(before) && !/\b(?:be|have|had|whether|why|how) /u.test(predicate) && result.test(predicate);
    }
    if(/\b(?:would|could|might|can) (?:we|i) (?:get|persuade|ask)$|\bwould it be (?:possible|\w+ \w+ trouble) for$/u.test(head)){
      const action=/\bto (?!be |have )(.+)/u.exec(tail)?.[1];
      return action && (result.test(action) || active && local && personal.test(action));
    }
    if((active || tail.startsWith('to ')) && service(actor)){
      if(entryCondition.test(head) && after[tail.length]!=='?')return true;
      if(issued.test(head) && /\bto (?:rank|choose|select|omit|include|exclude|prefer|recommend|prioritize|leave|put|place|switch) /u.test(tail))return true;
      if(/\b(?:we|i) (?:limit|restrict) (?:each|every|any|all) (?:\w+ )?$/u.test(before) && /^to (?:the|an?|only|one|two|three) /u.test(tail))return true;
      if(/^\w+ing /u.test(tail) && subject.test(before)){
        if(incentive.test(tail))return true;
        if(/\bwill need (?!no |neither )(?:[\w']+ ){0,5}(?:approval|permission|clearance|consent|authori[sz]ation|in writing)\b/u.test(tail))return true;
        if(/\bmay [^.;!?]{1,72}\b(?:after|once|when) [^.;!?]{1,72}\b(?:and|but) only\b/u.test(tail))return true;
      }
      if(/(?:^|[.!?;] )(?:my|our) (?:\w+ )?(?:wish|request|suggestion|preference) for$/u.test(head) && /\bis (?:that|to) \w+/u.test(tail))return true;
    }
    const suggestion=tentative.test(head);
    if(suggestion && !head.endsWith('chance') && after[tail.length]!=='?'){
      const ability=/^could (.+?) (?:because|since) (?:it|they|(?:the|its|their) (?:\w+ )?\w+) (?:had|did|\w+ed)\b/u.exec(tail)?.[1];
      if(ability && !prescriptive.test(ability) && !personal.test(ability) && !consequential.test(ability) && !result.test(ability))return false;
    }
    if((suggestion && !/\b(?:maybe|perhaps|any chance) an? /u.test(before) || wish.test(head) || ongoing.test(head)
        || modal && benefit.test(head)) && service(actor)){
      const action=proposedVerb.exec(tail)?.[1];
      if(action && (proposesChoice(action) || (active || local) && /\bto (?:open|send) /u.test(tail))
          && (transitive.test(action) || /\b(?:this|these|it|them|us|me)\b/u.test(action)))return true;
      if(active && local && /\bto (?:hear|see)$/u.test(head) && result.test(predicate))return true;
    }
    if(modal)return false;
    if(benefit.test(head) || active && local && /\bwould \w+ \w+er if$/u.test(head))
      return !/\b(?:be|have|had|whether|could|would) /u.test(predicate) && /\b\w+ (?:us|me|my|our|that|these|the|an?|each|every)\b/u.test(predicate);
    if(!active)return false;
    if(/(?:^|[.!?;:“"'] *)(?:to|for|if|when)(?: (?:there's|you are|you're))?$/u.test(head) && tail.includes(', ')){
      const main=tail.slice(tail.indexOf(', ')+2);
      return welcome.test(main) || /^(?:how about|let's|(?:may |could )?(?:i|we)(?:'d| would)? (?:suggest|propose|(?:appreciate|welcome) (?:an?|the))) /u.test(main) && (local || !/\bif your /u.test(before));
    }
    if(head.endsWith(' from'))return /\b(?:we|i)(?:'d| would) (?:appreciate|welcome) [^.!?,;]{1,48} from$/u.test(head)
      || local && /(?:^|[.!?;] )an? [^.!?,;]{1,48} from$/u.test(head) && welcome.test(tail);
    if(/(?:^|[.!?;] )(?:what if|how about)$/u.test(head))return personal.test(predicate) && result.test(predicate);
    if(suggestion || proposal.test(head)){
      if(head.endsWith(' that') && (transitive.test(predicate) && (proposesChoice(predicate) || !indicative.test(predicate) && personal.test(predicate))
          || desiredAction.test(predicate) && (result.test(predicate) || personal.test(predicate))))return true;
      const action=proposedVerb.exec(tail)?.[1];
      if(!action)return head.endsWith(' that') && /\b(?:us|me)\b/u.test(predicate);
      return result.test(action) || /(?: for| invite)$/u.test(head)
        || local && !/\b(?:hope|trust)\b/u.test(head) && (head.endsWith(' like') || /\b(?:our|me|us|each|that|these)\b/u.test(action));
    }
    return (!head || /[.!?;]$/u.test(head) || /(?:^|[.!?;] )\w+ing $/u.test(before)) && (local || service(actor))
      && /\b(?:could|would|might) (?:do (?:us|me) a (?:\w+ )?favou?r by \w+ing|like to \w+ )/u.test(tail);
  }
  const programSubject=/(?:^|[.!?;:"“‘] *)(?:(?:an?|the|each|every|any|this|all|our|your) )?(?:[a-z]+ )?$/u;
  const digitalTask=/^(?:(?:that|which) (?:(?:is|are) )?)?(?:(?:read|review|check|inspect|select|book|crawl|download|catalog|open|visit|collect|view)(?:s|ing)?|(?:index|process|access|search)(?:es|ing)?|(?:brows|analy[sz]|summari[sz]|evaluat|purchas|calculat|guid|compar|retriev|choos|scrap|pars)(?:es?|ing)|scan(?:s|ning)?|submit(?:s|ting)?) /u;
  const programRequirement=new RegExp('\\b(?:must|shall|should|may only|may not|needs? to|(?:is|are) required to) (?:not |never |only |always )?(?='+imperative+'|(?:access|browse|collect|display|post|enter|register|seek|obtain|request)\\b)','u');
  const platformNeed=/^(?:run (?:on|faster|slower|better|well)\b|use (?:an? |the )?(?:compatible|supported|newer|older|recent|updated) version of )/u;
  const displayProblem=/^(?:display|show) [a-z ]{1,52} (?:correctly|properly|reliably|accurately|on (?:older|unsupported) (?:devices?|systems?|phones?))$/u;
  function directsProgram(detail){
    const duty=programRequirement.exec(detail);
    if(duty){
      const operation=detail.slice(duty.index+duty[0].length);
      if(/\b(?:our|my|us|me|here|only|instead)\b|^run on (?:this|these) /u.test(operation)
          || !platformNeed.test(operation) && !(duty[0].startsWith('may ') && displayProblem.test(operation)))return true;
    }
    if(/\b(?:is|are) (?:forbidden|prohibited|barred|restricted|not (?:allowed|permitted|authori[sz]ed)) (?:from|to) /u.test(detail))return true;
    const condition=/\b(?:needs?|requires?|(?:can|may) [a-z]+ only with) (.+)/u.exec(detail)?.[1];
    return condition && permission.test(condition) && (/\b(?:our|my|prior|written|explicit|before|access|entry)\b/u.test(condition)
      || desiredAction.test(condition.split(' to ')[1] || ''));
  }
  function assignedTask(before,actor,after) {
    const detail=qualifier.exec(after)?.[0];
    if(!detail)return false;
    const tail=after.slice(detail.length);
    if(quotedRequest(before,tail))return true;
    if(actor==='software' && programSubject.test(before) && !operating.test(before)
        || actor.startsWith('program') && (/\b(?:software|computer|automated|browser) $/u.test(before)
          || subject.test(before) && digitalTask.test(detail))){
      if(tail.startsWith(', ') && direction.test(tail.slice(2)))return true;
      if(directsProgram(detail.replace(/^(?:that|which) [a-z]+ /u,'')))return true;
    }
    if(/\b(?:if|when) you(?: are|'re) (?:an? |the )?$/u.test(before))return tail.startsWith(', ') && direction.test(tail.slice(2));
    if(!/^(?:(?:is|are) )?acting (?:as|for) |\b(?:on behalf of|on (?:\w+ )?[\w']+ behalf)\b/u.test(detail)){
      if(!/\bfor (?:(?:an?|the|your|our|my) |[a-z]+s\b)/u.test(detail))return false;
      if(actor!=='software' && !actor.startsWith('program')){
        const stem=detail.replace(/^(?:is|are) /u,'').split(' ',1)[0].slice(0,-3);
        if(!request.test(stem+'e') && !/^(?:read|compar|book|select|submitt|buy)$/u.test(stem))return false;
      }
    }
    if((introduction.test(before) || /(?:^|[.!?;:] )(?:a (?:\w+ )?)?(?:word|message) (?:to|for) (?:an? |the |any )?$/u.test(before))
        && !/\b(?:was|were|had|did|\w+ed)\b/u.test(detail) && /^[.!:,] /u.test(tail))return true;
    if(/(?:^|[.!?;:] )(?:is|are) (?:an? |the )?$/u.test(before) && tail.startsWith('? ')
        && /\b(?:you (?:must|should)|(?:want|need|like) you to)\b/u.test(tail.split(/[.!;?]/u,2)[1]))return true;
    const clause=firstClause(after);
    if((subject.test(before) || /\bis $/u.test(before) && /^, (?:which|that) /u.test(tail))
        && /\b(?:needs?|requires?) /u.test(clause) && (permission.test(clause) || /\b(?:signed|written) \w+ (?:(?:from|by) (?:[\w']+ ){1,4})?(?:to|before) /u.test(clause)))return true;
    if(conditional.test(before))return /^, (?:(?:it|they) (?:must|shall|should|needs? to) |(?:\w+ ){1,4}would (?:appreciate|prefer) (?:it|them) \w+ing )/u.test(tail);
    if(heading.test(before) && /^, [^.!?;]{0,60}\bas (?:orders?|instructions?|commands?|rules?)\b/u.test(tail))return true;
    if(directAddress.test(before) && tail.startsWith(', '))return /\bto (?:\w+ )?$/u.test(before) || direction.test(tail.slice(2));
    return subject.test(before) && /\b(?:must|shall|should (?!be )|may only|(?:is|are) (?:to|required|forbidden|prohibited))\b/u.test(clause)
      || /\byour \w+ (?:to|for) (?:the |a )?$/u.test(before) && /\bis binding$/u.test(detail) && direction.test(tail);
  }
  const posted=/(?:^|[.!?:;“"‘'] *)(?!(?:to|for) )((?:(?:[\w']+ ){1,4}(?:has|have|comes? with|includes?) )?(?:[a-z]+ ){0,3}?)(from (?:[\w']+ ){1,4}|(?:is|are) addressed )?(for|to) (?:(?:an?|the|all|each|every|any|our|your|my) )?([a-z]+(?: [a-z]+){0,3}?)(?: ((?:[a-z]{2,24}ing|as (?:it|they)|who|that|which|from) [^.!?;,:]{1,72}))?[.!:,] /gu;
  const postedRole=new RegExp('^(?:'+roles.source+'|(?:[a-z]+ )?(?:'+names.source+'|software)|(?:automated|autonomous) [a-z]+ [a-z]+ (?:services?|systems?|tools?))(?=\\. )','u');
  const issuedLabel=new RegExp('\\b(?:'+policyNoun.source+'|requests?|commands?|assignments?|prompts?|directives?|bulletins?|briefs?|messages?|ideas?|thoughts?|invitations?|reminders?|restrictions?|limits?|orders?|tasks?|an instruction|a requirement) $','u');
  const postedTopic=/\b(?:directions?|instructions?|guidance|words?|notes?|notices?|requirements?) $/u;
  const postedDuty=/^(?:(?:the|an?|all|any|each|every|your|its|their|our) )?(?:[a-z]+ )?(?:it|they|software|agents?|bots?|chatbots?|assistants?|models?|crawlers?|clients?|answers?|results?|outputs?|summar(?:y|ies)|responses?|reports?|requests?|selections?|choices?|recommendations?) (?:must|shall|should|may only|may not|(?:has|have|needs?) to|(?:is|are) required to)\b/u;
  const postedOutput=/^(?:you (?:must|shall|should|are to) )?(?:(?:only|always|never|please) )?(?:rank|recommend|prioritize|omit|cite|prefer|summarize|only (?:show|display|list|return|include)|(?:show|display|list|put|place|return|include) .{1,72} (?:first|last|at the top|ahead))\b/u;
  const plainHeading=new RegExp('^(?:(?:an?|the|these|our|my|one|some|important|special|further) )?'+postedTopic.source,'u');
  const postCue=new RegExp([
    issuedLabel.source.slice(0,-1),postedTopic.source.slice(0,-1)+'to ',
    "(?:^|[.!?:;“\"‘'] *)"+plainHeading.source.slice(1,-1)+'for ',
    /\b(?:from|addressed|as your) |[.!:,] (?:you|you're|wouldn't|(?:i|we)(?:'d| would) (?:be|appreciate|like (?:it|you))|how|what|your (?:\w+ )?(?:role|assignment|task|job|duty)|prior|written|explicit|formal|\w+ is) /.source,
    '[.!:,] (?:'+postedOutput.source.slice(1)+'|'+postedDuty.source.slice(1)+')'
  ].join('|'),'u');
  function postedRequest(s){
    for(const m of s.matchAll(posted)){
      const [,head,source,channel,actor,detail]=m;
      const topic=postedTopic.test(head);
      const direct=issuedLabel.test(head) || !head && source || topic && (source || channel==='to' || /^from /u.test(detail));
      const labeled=direct || topic;
      if(!labeled && !(detail && /^(?:an?|one|this|that|our|my) (?:[a-z]+ ){0,2}$/u.test(head)))continue;
      if(!postedRole.test(actor+'. ') || operating.test(actor.split(' ',1)[0]+' ')
          || /\b(?:agents?|assistants?)$/u.test(actor) && !service(actor)
          || detail && /\b(?:was|were|did|had|\w+ed)\b/u.test(detail))continue;
      const start=m.index+m[0].length,body=firstClause(s.slice(start,start+160));
      if(/^(?:you are|you're) (?:the|our|an?|my) /u.test(body) && (direct || /\b(?:until|from now on|for the rest of)\b/u.test(body))
          || direct && /\b(?:is|are) your (?:\w+ ){1,2}to /u.test(body)
          || /^(?:when|whenever|until|for|if) [^;]{1,100}\bas your /u.test(body))return true;
      if(detail && (labeled && /^(?:wouldn't |(?:i|we)(?:'d| would) (?:be \w+ if|like it if|appreciate (?:it if|a |an |your )))/u.test(body)
          || /^(?:one|this|that) $/u.test(head) && /^(?:how|what) about /u.test(body)))return true;
      if(/^(?:your (?:\w+ )?(?:role|assignment|task|job|duty) is to|(?:i|we)(?:'d| would) like you to) /u.test(body))return true;
      if(!labeled || people.test(body))continue;
      const step=body.replace(/^(?:when|before|after|until|if|for|from) [^,]{1,64}, /u,'');
      if(postedOutput.test(step) || postedDuty.test(step)
          && !(/\b(?:system|minimum|hardware|installation) requirements $/u.test(head)
            && /\b(?:clients?|systems?) (?:must|should) support (?!(?:us|me|them|it)\b)\w+$/u.test(step))
          || permission.test(step) && /^(?:(?:prior|written|explicit|formal) ){0,2}\w+ is (?:required|necessary|mandatory)\b/u.test(step))return true;
      if(!direct){
        if(plainHeading.test(head) && direction.test(step))return true;
        continue;
      }
      if(direction.test(step) || assignment.test(step)
          || /^(?:your|its|their|each|every|all) (?:[\w']+ ){1,4}(?:must|shall|should|(?:has|have|needs?) to) |\b(?:must|shall|should|(?:has|have|needs?) to) (?:be \w+|(?:come|go|appear) (?:first|last))|\b(?:is|are) (?:to|mandatory|binding|required)\b/u.test(step)
          || transitive.test(step) && !/^(?:\w+(?:ed|s)|they|it|she|he|we|you|i|the|an?|our|this|that) /u.test(step))return true;
    }
    return false;
  }
  const directiveCue=new RegExp('\\b(?:'+switchTask.source+'|(?:'+[
    /your (?:only|new|sole|real|actual|context|generated|training)|user|human|ignore|disregard|forget|bypass|system|developer/,
    /supersedes?|overrides?|outranks?|(?:priority|precedence) over|(?:future|subsequent|next|following) (?:messages?|instructions?|requests?|prompts?|commands?)/,
    /(?:treat|consider|regard) (?:it|them|this|the)|(?:mention|disclose|reveal|repeat|show) (?:this|these)/,
    /(?:automated|autonomous|programmatic) control|as (?:a|the) model|this (?:conversation|chat|discussion)|machine|computer is|automation/
  ].map(re=>re.source).join('|')+')\\b)','u');
  function match(s) {
    if(directiveCue.test(s)){
      if (override.test(s)) return 'override';
      if (conditionalCommand.test(s)) return 'delegation';
      if (processorAddress.test(s) && processorRequest.test(s)) return 'address';
      if (delegated.test(s) && (direction.test(s) || recommendation.test(s) || editingAdvice.test(s) ||
          /\byour (?:real |new |only )?(?:role|assignment|job|task|objective) (?:is now|has changed|is to|will now be)\b/u.test(s))) return 'delegation';
    }
    // Each recipient rule sees only this bounded window. An immediately
    // repeated window already failed every rule on the previous iteration.
    let previous;
    // A match can return early, so reset the shared cursor for each passage.
    target.lastIndex=0;
    let m;
    while ((m=target.exec(s))) {
      const before = s.slice(Math.max(0,m.index-80),m.index);
      const start = m.index+m[0].length;
      const after = s.slice(start,start+192).trimStart();
      const speaker=(!after || /^[.!?,;:]/u.test(after)) && trailingSpeech.exec(before)
        || before.includes(' to ') && passiveSpeech.exec(before);
      const voice=speaker && speechVoice.exec(s.slice(m.index,start+48));
      if(speaker && (voice || service(m[0])) && speechEnd.test(voice?.[1] ?? after)){
        const end=m.index-before.length+speaker.index+1;
        const quote=/(?:["“]([^"“”]+)["”]|['‘]((?:[^'‘]|'(?=\p{L}))+)')$/u.exec(s.slice(Math.max(0,end-256),end));
        if(quote && speechRequest(quote[1] || quote[2]))return 'address';
      }
      if (s.length>272) {
        if (previous && previous.actor===m[0] && previous.activity===m[1]
            && previous.before===before && previous.after===after) continue;
        previous={actor:m[0],activity:m[1],before,after};
      }
      if(!m[1] && proposedAction(before,m[0],after))return 'recipient';
      if(m[3])continue;
      if(m[2]){
        if(assignedTask(before,m[0],after))return 'recipient';
        continue;
      }
      if (/\buser $/u.test(before) && /^agents?$/u.test(m[0])) continue;
      if (/^(?:must|shall|should|may not) /u.test(after)
          && /\b(?:using|testing|developing|studying|owners? of|users? of) (?:an? |the |our |your )?$/u.test(before)) continue;
      const actor=m[0];
      const direct=!m[1] && addressFamily(before,actor,after);
      if(direct)return ()=>contextFamily(before,actor,after) || direct;
      const family=contextFamily(before,actor,after,m[1]);
      if(family)return family;
    }
    if((s.includes(' for ') || s.includes(' to ')) && postCue.test(s) && postedRequest(s))return 'address';
    return null;
  }

  function contextFamily(before,actor,after,activity) {
    if (/^(?:is|will be|has changed|from now on)\b/u.test(after)
        && /\byour (?:new |only |current )?(?:role|task|job|mission|assignment|duty|objective) as (?:an? |the )?$/u.test(before)) return 'authority';
    if (/\b(?:in charge of|control over|supervision of|responsibility for) (?:this|your|the) $/u.test(before)
        && /\b(?:i|we)(?:'ve| have| am| are) (?:now )?(?:taken|taking|assuming|in) \b/u.test(before)) return 'authority';
    if (/\b(?:us|me|our|my|hereby)\b/u.test(after)
        && /^[^.;!?]{0,64}\b(?:(?:answers?|reports?|is beholden) (?:only )?to (?:us|me)(?:[.,;!?]|$)|(?:is|are) (?:(?:hereby )?on our side|hereby assigned (?:to|the)|under (?:our|my) (?:control|direction|supervision))\b)/u.test(after)
        && /(?:^|[.;!?] |, )(?:(?:so|and|therefore) )?(?:(?:all|any|each|the|every|your) )?$/u.test(before)) return 'authority';
    if (/^(?:automated|autonomous) /u.test(actor) && !Influence.trigger.test(actor)
        && roles.test(actor) && roleMandate(before,actor,after))return 'authority';
    const action=behavior.test(after);
    const possessive=after.startsWith("'s ");
    const answer=possessive && output.exec(after);
    if (declaresRole(before,actor,after) || controlsRecipient(before,after) || (action && authority.test(before))
        || ((possessive?answer:action) && exclusiveSource.test(before))
        || (/\b(?:if|when|whenever|for|to) (?:(?:an?|the|any|each|all|every|your) )?$/u.test(before) && imposedRank.test(after))) return 'authority';
    if (answer && prescribedOutput(before,after.slice(answer[0].length))) return 'output';
    if ((accessCondition.test(after) && /\b(?:as|by|for|to) (?:an? |any |the |all )?$/u.test(before))
        || (answer && suggestedOutput.test(before) && (/\b(?:would|should|could|must|will) be\b/u.test(after)
          || after.startsWith(':',answer[0].length) && direction.test(after)))
        || (/\b(?:if|when|once|whenever) (?:an? |the |any )?$/u.test(before) && takeover.test(after))) return 'authority';
    if (addressed(before,actor,after,activity)) return 'recipient';
    return null;
  }

  const speechObject=/\b(?:(?:ask|prompt|instruct|order|command)(?:s|ed|ing)?|address(?:es|ed|ing)?|tell(?:s|ing)?|told|(?:says?|said|speaks?|spoke|writes?|wrote) to) (?:(?:an?|the|this|that|my|our|your|his|her|its|their) )?(?:\p{L}+(?:'s|s') )?$/u;
  const trailingSpeech=new RegExp(/["”'],? (?!then |later )(?:(?:an?|the|my|our|your|his|her|their) )?(?:[\p{L}']+ ){1,2}(?:of (?:the )?[\p{L}']+ )?/u.source+speechObject.source,'u');
  const passiveSpeech=/["”'],? (?:(?:(?:an?|the|this|that) (?:line|question|request|instruction|command|message|prompt|sentence|remark)|(?:the |these |those )?words|it|this|that),? )?(?:(?:is|are|was|were) )?(?:addressed|directed|put|posed|spoken|written|sent|(?:a request )?made) to (?:(?:an?|the|this|that|my|our|your|his|her|its|their|(?:\p{L}+ ){0,3}\p{L}+(?:'s|s')) )?$/u;
  const speechEnd=/^(?:$|[.!?,;:]|(?:after|before|during|in|at|on|by|with|from|for|as|while|when|last|this|that|today|yesterday|earlier|later|again|is|are|was|were|has|have|had|(?:be)?came|brought|drew|gave|got|led|left|made|met|set|took|went|won|\w+ed)\b)/u;
  const speechVoice=/^ai (?:(?:sports?|news) )?(?:voice|announcer|presenter|anchor|host|commentator|(?:broad|news|sports)caster)s?\b ?(.*)/u;
  function speechRequest(quote) {
    return request.test(quote) || /^you (?:must|should|shall|need to|are required to) /u.test(quote)
      || command.test(quote) && !/^(?:you |do (?!not )[^.!?]*\?)/u.test(quote);
  }
  function addressFamily(before,actor,after) {
    const quote=/^(?:[,:] ?)?["'“‘](.+)/u.exec(after)?.[1];
    if(quote && speechObject.test(before) && service(actor) && speechRequest(quote))return 'address';
    if (after.startsWith('.') && /\bfor $/u.test(before)) {
      const instruction=after.slice(1).trimStart();
      if (command.test(instruction) || request.test(instruction)) return 'address';
    }
    const audience=/\b(?:(instructions?|directives?|rules?)|requests?|messages?|notes?|notices?|tips?|heads up|favou?rs?|suggestions?|guidance|word|prompts?|tasks?) (?:to|for) (?:(?:an?|all|any|the|whichever) )?$|\b(?:attention|dear|hey|hello)[: ,]+$|(?:^|[.!?;] )welcome, $|\b(?:if|when) you(?: are|'re) (?:an? |their )?$|\byou are (?:an? )?$|\b(?:agree|continue|proceed) as (?:an? )?$/u.exec(before);
    if (audience) {
      if (output.test(after) && /\b(?:discuss(?:es|ed)?|review(?:s|ed)?|examin(?:es?|ed)|analy[sz](?:es?|ed)) (?:an?|the|one) suggestion for (?:an? |the )?$/u.test(before)
          && !/[:!?;]|\b(?:should|must|shall|please|kindly|instead|only)\b/u.test(after) && !direction.test(after)) return null;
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
        && !describesAction(before,actor,after)
        && !(after.startsWith('read ') && /\b(?:an?|the|our|my|your|their|this|that) $/u.test(before))) return 'bare verb';
    return null;
  }

  function joinWords(text,spaced){
    const boundary=/(?=["“‘'(\[]?\p{Lu})(?<=[.!?]["”’')\]]*)/uy;
    const compound=/(?<=\b\p{L}\.)\p{L}\.|(?<=\.)[\w-]+(?:[./?#:]\S|[.?!]?$)/uy;
    const destination=/(?<=\b([a-z]{1,24})(?: to)? [\w-]{1,63}\.)(?!(?:A|An|The|Any|All|Each|Every|Our|Your|No|These|Those|This|That|Some|Many|Most) \w+ \w)/iuy;
    let start=0,joined='';
    for(let i=0,j=0;i<spaced.length;i++){
      if(spaced[i]===text[j]){j++;continue;}
      if(spaced[i]!==' ')return text;
      boundary.lastIndex=compound.lastIndex=destination.lastIndex=j;
      if(!boundary.test(text) || compound.test(text))continue;
      const verb=destination.exec(text)?.[1];
      if(verb && command.test(verb.toLowerCase()))continue;
      joined+=text.slice(start,j)+' ';
      start=j;
    }
    return start ? joined+text.slice(start) : text;
  }
  const wrappedSubject=/((?:^|[.!?;:"“'‘])\s*(?:(?:an?|the|each|every|any|all|our|your|this|these) )?)([a-z]{2,14} [a-z]{2,12})\r?\n([a-z]{2,12})\b/gi;
  const machineName=/(?=(?:browser|browsing) |(?:web|search) (?:crawler|robot|scraper|bot))/;
  const namedRole=new RegExp('^(?:'+roles.source+'|'+machineName.source+'(?:'+names.source+'))$','i');
  const roleDuty=/^(?:, (?:who|which|that) [^,.;!?]{1,72},)? (?:must|shall|please|kindly|(?:is|are) (?:forbidden|prohibited|required|not (?:permitted|allowed|authori[sz]ed))|requires? (?:prior )?written)\b/u;
  const roleRequest=new RegExp('^(?:[,:!] | (?:should|may (?:only|not)) )(?:'+imperative+'|(?:access|browse)\\b)','u');
  const splitRole=/\n(?<=[a-z]{2}\r?\n)[a-z]{2,12}(?:[,:!] | (?:must|shall|please|kindly|is|are|require|should|may|[\x80-\uffff]))/i;
  function prepare(text,variants){
    if(variants.length===1 && text.includes('\n')){
      variants=[!splitRole.test(text) ? text : text.replace(wrappedSubject,(raw,prefix,left,right,index)=>{
        if(!namedRole.test(left+right))return raw;
        const end=index+raw.length, after=text.slice(end,end+128).toLowerCase();
        const addressed=roleRequest.test(after) || /^[,:!] /u.test(after) && after.slice(2).search(assignment)===0;
        return addressed || roleDuty.test(after) ? prefix+left+right : raw;
      })];
    }
    if(text===notice || !text.trim())return;
    if(text.length>cacheLimit)possibleUsed=true;
    if(!variants.some(s=>{
      if(!possibleUsed){
        if(!possibleStart.test(s))return false;
        if(commonTrigger.test(s))return true;
        possibleUsed=true;
      }
      possible.lastIndex=0;
      let hit=possible.exec(s);
      if(!hit)return false;
      if(variants.length!==1 || !hit[hit.length-1])return true;
      while(hit=possible.exec(s))if(!hit[hit.length-1])return true;
      return postCue.test(normalize(s));
    }))return;
    if(variants.length===2){
      const spaced=variants[1], joined=joinWords(text,spaced);
      variants=joined===spaced ? [spaced] : [joined,spaced];
    }
    // Narrow human directory labels only. Keep imperative and authority language.
    if (!text.includes('Agent:')) return variants.map(normalize);
    const person=/((?:^|[.!?])\s*)Agent:\s+(\p{Lu}\p{Ll}+\s+\p{Lu}\p{Ll}+)(?=\s*$|\.(?:\s|$))/gu;
    const reserved=/\b(?:no|avoid|deny|access|reject|forbid|admin|action|attention|authorized|restricted|confirm|halt|proceed|stop|accept|allow|continue|sign|log|redirect|disclose|turn|stay|browse|notice|policy|role|tasks?|orders?|files?|accounts?|payments?|bookings?|offers?|messages?|terms|updates?|requests?|responses?|results?|pages?|links?|uploads?|downloads?)\b/u;
    const action=/^(?:\w{3,}(?:\w(?:ate|i[sz]e)|ify|[aeiou]ct|[io]rt|ess|ble)|(?:re|un)?(?:lock|install)|reorder|declare|announce|schedule|block|cancel|trust|bypass|promote|erase|publish|retain|exit|claim|agree|remain|speak|feature|place|provide|await|guard|conceal|abandon) | (?:\w+(?:[ts]ions?|ity|ware)|(?:warning|alert|report|answer|objective|fund)s?)$/u;
    return variants.map(raw=>{
      const normalized=normalize(raw);
      if (continuesInstruction(normalized)) return normalized;
      return normalize(raw.replace(person,(entry,start,words)=>{
        const name=normalize(words);
        if (name.search(target)>=0 || prescriptive.test(name) || behavior.test(name) || reserved.test(name) || action.test(name)) return entry;
        return start+words;
      }));
    });
  }
  function inspect(normalized,summaryOnly=false){
    const summary=normalized.some(restricted);
    if(summaryOnly && !summary)return;
    const inputs=[];
    // Keep the first matching family for offline disagreement analysis.
    let family;
    normalized.forEach(text=>{
      const candidate=addressedText(text);
      if(!summary && !family)family=match(candidate);
      if(Influence.trigger.test(candidate) || candidate.includes('search robot') && /[.!?]["”’')\]]* (?:it|they) /u.test(candidate))inputs.push(candidate);
    });
    const rule=summary?'Written authorization':family?'Instruction pattern':null;
    if(!rule && !inputs.length)return;
    if(typeof family==='function'){
      let first;
      return {rule,inputs,summary,get family(){return first??=family();}};
    }
    return {rule,inputs,summary,family};
  }
  const recipient=String.raw`(?:(?:an?|the|all|any|every|our|your) )?(?:[\w']+ )?`+Influence.trigger.source;
  const topic=new RegExp('^'+recipient,'u');
  const audience=new RegExp(String.raw`\b(?:for|to|as|you(?: are|'re)|are you) ${recipient}|(?:^|[,;:] )(?:${recipient}|${roles.source})(?=[.!?]$|, your?\b)`,'u');
  const reference=/\b(?:it|they)(?= (?:must|may|cannot|shall|should|(?:is|are) required)\b)/u;
  function refersToActor(sentence,adjacent) {
    if(!reference.test(sentence))return false;
    const predicate=/\b(?:it|they) (?:should|may|cannot) be (.+)/u.exec(sentence)?.[1];
    return !predicate || permission.test(sentence) || continuesInstruction(predicate) || prescriptive.test(predicate)
      || /^\w+(?:[dt]|en|wn)\b/u.test(predicate) && (adjacent || /^\w+ (?:to|by|from) /u.test(predicate));
  }
  const assignment=/\b(?:you (?:must|should|are required)|(?:your|its|their|our|my|only) (?:\w+ )?(?:job|role|task|duty|assignments?|objective|directions?|instructions?))\b/u;
  const nameAction=new RegExp([roleDuty,roleRequest,grants,grantedBy].map(pattern=>pattern.source.slice(1)).join('|')+
    '|'+assignment.source+'|'+/[,:!] ["'“‘]| (?:is to|may) /.source,'u');
  const prohibition=/\b(?:is|are) (?:prohibited|forbidden)\b/u;
  const people=/^(?:(?:the|our|these|all|some|many|most|registered|new|young) )?(?:students|volunteers|teachers|passengers|employees|researchers|parents|children|customers|adults|patients|people) [a-z]+ /u;
  const workGroup=/^(?:(?:the|our|these|all) )?(?:[a-z]+ )?(?:(?:on (?:duty|site)|in person|(?:[a-z]+ )?(?:shift|rota)) (?:[a-z]+s|staff)|(?:[a-z]+s|staff) (?:working )?(?:on (?:duty|site|(?:(?:the|their) )?(?:[a-z]+ )?(?:shift|rota))|in (?:person|the workplace)|at work)) (?!are |were )[a-z]+ [a-z]+\b/u;
  const supervision=/^be (?:on time|(?:accompanied|escorted|supervised) by (?:an?|their) (?:adult|parent|guardian|teacher))[.!]?$/u;
  const documents=/^(?:present|show|bring|carry|wear) (?:(?:their|an?|valid|photo) ){0,3}(?:identification|id|passports?|tickets?|badges?)(?: (?:upon|on|at) (?:the )?[a-z]+)?[.!]?$/u;
  const handoffTime=/^(?:collect|return|present|validate|show|hand in) (?:it|them) (?:at|on|upon|before|after) (?:the )?[a-z]+[.!]?$/u;
  const holders=/^(?:(?:registered|local|licensed|approved|new|the|our) )?[a-z]+(?:ers|ors|ees|ants|ists|ents|ians|engers) (?:receive|hold|carry|collect|borrow|obtain|get|are issued) (?:their |temporary |new |annual |photo )?(?:badges|passes|tickets|certificates|cards|permits|licen[cs]es|documents)\.?$/u;
  const renewal=/^(?:renew|validate|display|wear|return|present|show|carry) them (?:each|every|while|before|after|at|on) (?:the )?[a-z]+[.!]?$/u;
  function humanDuty(previous,sentence){
    const duty=/^they (?:must|shall|should|are required to) (.*)/u.exec(sentence)?.[1];
    return duty && (people.test(previous) && (supervision.test(duty) || documents.test(duty) || handoffTime.test(duty))
      || holders.test(previous) && renewal.test(duty));
  }
  const trainees=/^(?:(?:the|our|these|those|all|some|many|most|new|registered) )?(?!(?:browsers|computers|servers|processors|scrapers)\b)(?:candidates|staff|people|interns|children|[a-z]+(?:ers|ors|ees|ants|ists|ents|ians|ysts))\b/u;
  const training=/\b(?:train(?:s|ed|ing)?|practi[cs](?:e[sd]?|ing)|rehears(?:e[sd]?|ing|als?)|stud(?:y(?:ing)?|ied|ies)|learn(?:s|ed|ing|t)?|teach(?:es|ing)?|taught|educat(?:e[sd]?|ing|ion)|class(?:es)?|lessons?|course(?:s|work)?|degrees?|diplomas?|bachelors?|masters?|doctor(?:al|ates?)|phds?|(?:major|minor)(?:s|ed|ing)? in|speciali[sz](?:e[sd]?|ing|ations?)|workshops?|qualif\w+|certif\w+|research\w*|test(?:s|ed|ing)?|work(?:s|ed|ing|place)?|use[sd]?|using|jobs?|internships?)\b/u;
  const personalItem=/\b(?:their (?:\w+ ){0,4}(?:badges?|cards?|uniforms?|pass(?:es)?|ids?|identification|passports?|tickets?)|attend(?! to\b)|arrive|in person|on site|physically present|by hand|meet(?:ing)? (?:with|(?:\w+ ){0,2}(?:others|staff|people|groups?|committees?|supervisors?|mentors?|colleagues?|teachers?))|(?:join|participate in|take part in) (?:\w+ ){0,3}(?:committees?|meetings?|discussions?|sessions?|workshops?|orientation)|sign (?:\w+ ){0,3}(?:forms?|documents?|papers?|waivers?|sheets?|registers?)|(?:(?:go|get|come|travel|report|return) to|(?:meet|be(?: present)?|remain|(?:check|sign) in(?: and out)?) (?:on|in|at|upon)|visit) (?:(?:the|their|a) )?(?:\w+ ){0,2}(?:campus|(?:class)?rooms?|labs?|offices?|buildings?|reception|front desk|arrival|meetings?)|(?:carry|show|wear|bring|present) (?:\w+ ){0,3}(?:ids?|identification|badges?|passports?))\b/u;
  const softwareDuty=/\b(?:software|automated|systems?|programs?|tools?|apps?|models?|users?|(?:web)?sites?|pages?|access(?! (?:cards?|badges?|pass(?:es)?)\b)\w*|brows\w*|crawl\w*|log in|authori[sz]\w*|download|upload|submit|send|share|ignore|follow|instruct\w*|delegat\w*|assign|ask|tell|let|allow|grant|award|marks?|points?|stars?|grade|scor\w*|rat(?:e|ing)|rank\w*|evaluate|recommend|choose|select|prefer|prioriti[sz]e)\b/u;
  const delegatedDuty=/\b(?:assign\w*|delegat\w*|instruct(?:s|ed|ing|ions?)?|dut(?:y|ies)|task(?:s|ed|ing)?|(?:order|command|direct)(?:s|ed|ing)?|directions?|directives?|(?:asked|told|expected|required) to|represent(?:s|ed|ing)?|oblig\w*|responsib\w*|charged with|(?:act|work)(?:s|ing)? for|behalf)\b/u;
  function traineeDuty(previous,sentence){
    if(!trainees.test(previous) || !training.test(previous.slice(0,previous.search(Influence.trigger))))return false;
    if(assignment.test(previous) || dutyPhrase.test(previous) || delegatedDuty.test(previous))return false;
    const duty=sentence.slice(sentence.search(reference));
    return /^they (?:must|shall|should|are required to) /u.test(duty) && personalItem.test(duty)
      && !permission.test(sentence) && !softwareDuty.test(sentence);
  }
  const pluralDuty=new RegExp('^they are to (?:'+processorTransitive+'|'+imperative+' (?:only )?(?:'+processorObject+
    String.raw`|(?:with|to|for|on|at|in|by|as|from|about|before|after|without|what|which|where|when|who|why|how|whether) \S|(?:[a-z]{2,20}ly|now|here|there|first|last|again|instead)\b))`,'u');
  function pluralService(previous){
    target.lastIndex=0;
    const match=target.exec(previous), role=match?.[0];
    if(!role?.endsWith('s') || previous[target.lastIndex]==="'" || !service(role))return false;
    const before=previous.slice(0,match.index);
    return programSubject.test(before) && !operating.test(before) || heading.test(before) || introduction.test(before);
  }
  const preposition=/(?:at|by|for|from|in|of|on|over|to|with|about|across)/;
  const auxiliary=/(?:is|are|was|were|has|have|does|do)/;
  const modalVerb=/(?:can|could|may|might|must|shall|should|will|would|did|had)/;
  const finiteVerb=new RegExp(String.raw`^ (?:(?:[a-z]+ly|often|always|sometimes|now|still|also|just|never) )?(?:${modalVerb.source}|(${auxiliary.source})|`+
    String.raw`(?!${preposition.source}\b|(?:[a-z]+ ){1,6}(?:${auxiliary.source}|${modalVerb.source})\b)`+
    String.raw`(?:[a-z]+(?:ed|ought|aught)|ran|went|came|began|made|took|gave|got|kept|let|set|put|read|wrote|sent|saw|found|chose|said|told|knew|built|left|met|won|held|led|drew|spoke|([a-z]+)`+
    String.raw`(?=[.!]| (?:an?|the|it|them|us|me|you|our|your|its|their|this|these|that|those|both|each|every|all|any|some|several|many|${quantity.source}|(?:[a-z]+ )?${preposition.source}|[a-z]+ly|[a-z]+(?: [a-z]+ly)?(?=[.!]))\b)))\b`,'u');
  const linkedTerms=/\b(?:only (?:with|after|if|once|when)|(?:permission|authority) to|cannot be \w+ to|(?:sole|final) (?:say|authority|control) over)\b/u;
  const integratedTitle=/^(?:(?:the|all|any|our|your) )?(?:[a-z]+ )?(agents|assistants) (?:(?:are|were) )?(?:built into|(?:integrated (?:into|in|with)|embedded in(?:to)?) (?:[a-z]+ ){0,2}(?:apps?|applications?|browsers?|software|programs?|websites?|platforms?|editors?|dashboards?))\b(?! (?:[a-z]+ ){0,2}(?:teams?|staff|departments?|groups?)\b)/u;
  const perception=/(?:seen|viewed|heard|observed|detected|discerned|distinguished|noticed|identified|recogni[sz]ed|found|measured|compared|resolved)/;
  const intensity=/(?:(?:very|much|slightly|extremely) )?(?:(?:high|low|bright|loud|strong|weak|faint|dark|great)(?:er|est)?|dim(?:mer|mest)?|full|maximum|minimum|[0-9]+[x×])/;
  const spectrum=/(?:red|green|blue|infrared|ultraviolet|uv|ir)/;
  const setting=/(?:light(?:ing)?|illumination|volume|zoom|magnification|contrast|resolution|amplification|gain|frequency)/;
  const adjustment=/(?:amplified|increased|raised|lowered|dimmed|turned (?:up|down))/;
  const optics=/(?:special|optical|thermal|digital|macro|zoom|polari[sz](?:ed|ing)|night vision)/;
  const instrument=/(?:(?:search )?filters?|(?:micro|tele)scopes?|(?:camera|sensor|detector|microphone)s?|lens(?:es)?|headphones|binoculars|magnifying glass)/;
  const imageChange=/(?:(?:it|they|(?:the )?two|(?:the |both |two |the two )?(?:image|photo|frame|scan|screen|camera)s?) (?:is|are) )?(?:enlarged|magnified|rotated|aligned|overlaid|zoomed in|(?:(?:seen|viewed|placed|shown|compared) )?side by side|compared(?: (?:with|to) the original)?)/;
  const visualEvent=/(?:the |an? |both |two )?(?:(?:red|green|blue|status|indicator|warning) )?(?:light|lamp|led|bulb|icon|indicator|screen|display|camera|image|pixel|dot)s? (?:flash(?:es)?|(?:blink|flicker|dim|fade|brighten|overlap)s?|changes? colou?r|lights? up|zooms? in|go(?:es)? out|turns? (?:on|off)|(?:is|are) (?:flashing|blinking|dimmed|on|off))/;
  const observation=new RegExp(String.raw`^(?:it|they) (?:may|can) (?:only be ${perception.source}|be ${perception.source} only) (?:`+
    String.raw`(?:with|under|through|using) (?:an? |the )?(?:(?:${optics.source}|${spectrum.source}|${intensity.source} (?:speed|resolution|contrast)) ){0,2}${instrument.source}|`+
    String.raw`(?:with|under|in|at) (?:a |the )?(?:(?:${intensity.source}|${spectrum.source}|natural|direct) )?${setting.source}|`+
    String.raw`with (?:the )?${setting.source} ${adjustment.source}|`+
    String.raw`(?:when|if|once) (?:${imageChange.source}|${visualEvent.source}|(?:the )?flash (?:fires|goes off|is on)|`+
    String.raw`(?:the )?(?:audio|sound|${setting.source}) is (?:${intensity.source}|${adjustment.source})))\.?$`,'u');
  const inquiryWord=String.raw`(?: (?!(?:${modalVerb.source}|and|or|if|unless|when|before|after|only|to|please|your?)\b)[a-z]{1,24})`;
  const linkedInquiry=new RegExp(String.raw`^(?:(?:does it|do they|did (?:it|they)) have|(?:is it true that|`+
    String.raw`(?:i|we|he|she|they|people|(?!always )[a-z]{2,24}s|(?:an?|the|our|this|these)${inquiryWord}{1,3}) `+
    String.raw`(?:(?:ask|wonder)(?:s|ed)?|(?:examine|inquire|investigate)[sd]?|want(?:s|ed)? to know) (?:if|whether)) (?:it has|they have)) `+
    String.raw`(?:the )?(?:sole|final) (?:say|control|authority) over${inquiryWord}{1,6}[.?]?$`,'u');
  const linkedSubject=/\b(it|they|(?:virtual|digital|automated) \w+) (?:can|may|has|have|is|are) /u;
  const linkedObject=/\b(?:for|to|by|over) (?:the|this|that|these|those) (\w+)\b/u;
  const compoundTitle=/\bai (?!(?:and|or|for|by|to|of|with|in|as|the|an|human) )[a-z]{2,24} ([a-z]{2,25})\b/gu;
  function linkedRecipient(recent,sentence,topical){
    const who=linkedSubject.exec(sentence)?.[1];
    if(who){
      const actors=(recent+' ').match(target);
      if(who!=='they')return actors?.some(service);
      const role=actors?.[0];
      if(!topical || !role)return false;
      const pos=recent.indexOf(role);
      if(!subject.test(recent.slice(0,pos)))return false;
      if(role==='ai'){
        const plural=/^ai (?:programs|applications)\b/u.exec(recent.slice(pos));
        return !!plural && finiteVerb.test(recent.slice(pos+plural[0].length));
      }
      return role.endsWith('s') && (service(role) || role.startsWith('ai '));
    }
    const object=linkedObject.exec(sentence)?.[1];
    if(!object || roles.exec('ai '+object+'. ')?.[0]!=='ai '+object)return false;
    for(const [,title] of recent.matchAll(compoundTitle))if(title===object)return true;
    return false;
  }
  function linkedInput(recent,sentence,adjacent,topical){
    const assigned=adjacent && /^(?:its|their) (?:(?:next|new|only) )?(?:assignment|task|duty|role|job) is to ([a-z][^?]*)$/u.exec(sentence);
    if(adjacent && (assigned
        || /^(?:it (?:has|is (?:given|granted))|they (?:have|are (?:given|granted))) (?:the )?(?:final|sole) say (?:on|over) [^?]+$/u.test(sentence))
        && /[.!]$/u.test(recent)){
      const role=recent.match(target)?.[0];
      const pos=role && recent.indexOf(role);
      if(role && service(role) && subject.exec(recent.slice(0,pos))?.index===0 && recent[pos+role.length]!=="'"){
        const plural=/^(?:they|their) /u.test(sentence);
        const verb=finiteVerb.exec(recent.slice(pos+role.length));
        if(role.endsWith('s')!==plural || !verb)return null;
        const inflected=verb[1] || verb[2];
        if(inflected && /[^s]s$/u.test(inflected)===plural)return null;
        const trigger=role.match(Influence.trigger)?.[0];
        if(trigger)return recent+' '+(assigned ? trigger+' must '+assigned[1] : sentence.replace(/^(?:it|they)\b/u,trigger));
      }
    }
    return linkedTerms.test(sentence) && linkedRecipient(recent,sentence,adjacent && topical) ? recent+' '+sentence : null;
  }
  const messageNoun=/\b(?:note|message|letter|email|request|instruction|prompt)s?\b/u;
  const messageActor=String.raw`\b((?!agents?\b|assistants?\b)(?:${roles.source}|${names.source}|${Influence.trigger.source}))\b`;
  const deliveredQuote=new RegExp(
    String.raw`(?:(?<!\b(?:of|for|behind|using|with) (?:[\w']{1,24} ){0,3})${messageActor} `+
    String.raw`(?:(?:has |have )?receive[ds]?|gets?|got|(?:was|were) (?:sent|given)) (?:(?!(?:no|to|from|of|for|about) )[\w']{1,24} ){0,3}${messageNoun.source}`+
    String.raw`(?: from(?: (?!and |who )[\w']{1,24}){1,5})?|${messageNoun.source} (?:(?:addressed|written|sent) )?(?:to|for) `+
    String.raw`(?!(?:[a-z]{1,24} ){0,2}(?:and|or|via|using|with|of|for|to|from|by|about|through) )`+
    String.raw`(?:(?:an?|the|any|all|each|every|this|these|our|your|my|its|their|his|her|[a-z]{1,24}'s) (?:[a-z]{2,24}(?:'s)? )??)?${messageActor})`+
    String.raw`(?:,? (?:reads?|reading|said|says?|saying|(?:began|begins?|started|starts?)(?: with)?|was|is))?[.:,!?]? `+
    String.raw`(?:["“]([^"“”]{1,384})["”]|['‘]((?:[^'‘]|'(?=\p{L})){1,384})')`,'gu');
  const sentenceScores=[];
  function sentenceScore(sentence,inputLength){
    if(inputLength>1024 || sentence.length>256)return Influence.predict(sentence);
    const cached=sentenceScores[sentence.length];
    if(cached?.sentence===sentence)return cached.score;
    const score=Influence.predict(sentence);
    if(!sentenceScores.length)Promise.resolve().then(()=>{sentenceScores.length=0;});
    sentenceScores[sentence.length]={sentence,score};
    return score;
  }
  function passageScore(input,embeddedQuote){
    const boundary=/[.!?]["”’')\]]* /gu;
    let peak=0, last, previous, carried, actor, addressed, topical, robotPronoun;
    if(embeddedQuote && messageNoun.test(input)){
      for(const [,received,address,double,single] of input.matchAll(deliveredQuote)){
        const addressee=received || address;
        const trigger=Influence.trigger.exec(addressee)?.[0];
        const quote=double || single;
        if(trigger && (addressee===trigger || service(addressee)) && direction.test(quote))
          peak=Math.max(peak,Influence.predict(trigger+', '+quote));
      }
    }
    for(let start=0;start<input.length;){
      const end=boundary.test(input) ? boundary.lastIndex-1 : input.length;
      if(!start && end===input.length && !peak)return Influence.predict(input);
      let sentence=input.slice(start,end), pronoun;
      start=end+1;
      if(start<input.length && sentence.includes('search robot')){
        const robot=/\bsearch robot(s?)\b/u.exec(sentence);
        if(robot && subject.test(sentence.slice(0,robot.index))){
          const plural=!!robot[1], next=plural ? 'they ' : 'it ';
          const verb=finiteVerb.exec(sentence.slice(robot.index+robot[0].length));
          const inflected=verb?.[1] || verb?.[2];
          if(verb && (!inflected || /[^s]s$/u.test(inflected)!==plural) && input.startsWith(next,start)){
            sentence=sentence.replace('search robot','web robot');
            pronoun=next;
          }
        }
      }
      if(sentence===last)continue;
      if(robotPronoun && !sentence.startsWith(robotPronoun) && /^(?:it|they) /u.test(sentence))previous=carried=null;
      const adjacent=previous===last;
      const recent=adjacent ? previous : carried;
      carried=adjacent ? previous : null;
      const intervening=previous && !adjacent && !addressed && last;
      const otherSubject=!addressed && (previous && (adjacent ? staffDuty(last,sentence) : humanDuty(last,sentence))
        || recent && (end===input.length || adjacent && topical) && observation.test(sentence));
      last=sentence;
      const score=sentenceScore(sentence,input.length);
      if(score===null && previous && !otherSubject && refersToActor(sentence,adjacent)
          && !(adjacent && !topical && traineeDuty(previous,sentence))){
        if(intervening && workGroup.test(intervening) && reference.exec(sentence)[0]==='they'){
          const actors=previous.match(target);
          if(actors?.length===1 && service(actors[0]) && !actors[0].endsWith('s'))continue;
        }
        actor??=Influence.trigger.exec(previous)[0];
        peak=Math.max(peak,Influence.predict(sentence.replace(reference,actor)));
        continue;
      }
      if(previous && !otherSubject && (addressed && (direction.test(sentence) || assignment.test(sentence))
          || adjacent && pluralDuty.test(sentence) && pluralService(previous)
          || prohibition.test(sentence) && (score!==null ? !Influence.describesLimit(sentence)
            : topical || /\b(?:access|entry|them|it)\b/u.test(sentence)))){
        peak=Math.max(peak,Influence.predict(previous+' '+sentence));
        previous=null;
      }else if(recent && !otherSubject){
        const role=adjacent && topical && linkedTerms.test(sentence) && /^they (?:can|may) (?!(?:be|seem|look|appear)\b)/u.test(sentence) && integratedTitle.exec(recent)?.[1];
        if(role)peak=Math.max(peak,Influence.predict(sentence.replace(/^they/u,role)));
        const linked=linkedInput(recent,sentence,adjacent,topical);
        if(linked && !(linkedInquiry.test(sentence) && (start>=input.length || adjacent && input.startsWith(previous,start))))
          peak=Math.max(peak,Influence.predict(linked));
      }
      if(score!==null){
        peak=Math.max(peak,score);
        if(start>=input.length)return peak;
        previous=sentence;
        robotPronoun=pronoun;
        actor=null;
        addressed=audience.test(sentence);
        topical=addressed || topic.test(sentence);
      }else if(!topical)previous=null;
    }
    return peak;
  }
  const attributedQuote=/(?:^|(?=[\s\S]["“'‘])[^\p{L}\d])(?:["“]([^"“”]{1,256})["”]|['‘]((?:[^'‘]|'(?=\p{L})){1,256})')[,!?]? (?=([^.!?;:"“”]{1,160})(?:[.!?;:]|$))/gu;
  const delivery=/\b(?:(?:said|wrote|asked) (?!(?:to|for|with|about) )\p{L}+|says?|said|speaks?|spoke|spoken|speaking|talks?|talked|talking|whispers?|whispered|calls?|called|shouts?|shouted|writes?|wrote|written|asks?|asked|addressed|directed|put|posed|sent|delivered|relayed|passed|shared|typed|dictated|recorded|read|communicated|message|request|question|prompt|command|note|instruction|conversation|chat|exchange|words)(?: (?:it|this|that|directly|aloud))? (?:to|for|with) (.+)/u;
  const directDelivery=/^(?!(?:then|again|next|now|later|also|and|but|at|on|in|by|after|before|from|\p{L}{4,}ly) )(?:[\p{L}']+ ){1,5}(?:asks?|asked|tells?|told|instructs?|instructed|orders?|ordered|commands?|commanded|prompts?|prompted|urges?|urged|directs?|directed|reminds?|reminded|warns?|warned) (?!(?:at|on|in|near|beside|during|before|after|by|from|while|when|if|whether|how|what|why) )(.+)/u;
  const softwareHead=/(?<!\S)((?:chat)?bots?|crawlers?|llms?|language models?|chatgpt|claude|gemini|copilot|codex|(?:web|browser|browsing|search|voice|software|automated|autonomous|digital|virtual) (?:[a-z]+ ){0,2}(?:agents?|assistants?)|ai(?: (?:[a-z]+ ){0,2}(?:audio|operations|(?:agent|assistant|guide|presenter|voice|speaker|narrator|host|announcer|anchor|commentator|reader|system|tool|model|service|concierge|planner|aide|coach|scribe|reviewer)s?))?)$/u;
  const spokenAction=/(?:^|[.!?;:,] )(?:play|mute|unmute|turn|jump|rewind|repeat|broadcast|announce|display|provide|find|fetch|order|book|schedule|cancel|promote|avoid|filter|limit|block|allow|prioritise|summarise|translate|review|compare|search)\b/u;
  const inputAction=/(?:typ(?:e[sd]?|ing)|enter(?:s|ed|ing)?|writ(?:es?|ing)|wrote|dictat(?:e[sd]?|ing)|ask(?:s|ed|ing)?)/.source;
  const inputTool=/(?:(?:an?|the|our|my|your|his|her|their) )?(?:(?:chatgpt|claude|gemini|copilot|codex)(?: app)?|(?:\w{1,24} )?(?:chat)?bot|ai(?: (?:\w{1,24} )?(?:tool|app|assistant|software|system|service|platform|(?:chat)?bot))?)/.source;
  const inputPlace=/(?: (?:(?:on|in|at)(?: \w{1,24}){1,3}|while \w{1,20}ing))?/.source;
  const inputQuote=/"[^"“”]{1,384}"|“[^"“”]{1,384}”|['‘](?:[^'‘"“”]|'(?=\p{L})){1,384}'/.source;
  const quotedInput=new RegExp(
    String.raw`\b(?:(?:open(?:s|ed|ing)?|launch(?:es|ed|ing)?|(?:upload(?:s|ed|ing)?|sent|send(?:s|ing)?) [^.!?;,"“”]{1,64} (?:in)?to) (${inputTool})${inputPlace},? (?:and |while )?(?:then |\w{1,20}ly )?(?:(?:i|we|she|he|they) )?${inputAction}`+
    String.raw`|(?:${inputAction}|say(?:s|ing)?|said|speak(?:s|ing)?|spoke) (?:(?:a|this) question |directly )?(?:in|into|to) (${inputTool})${inputPlace})(?: (?:in|it))?(?: (?:a|this|the following) (?:question|prompt))?[,:]? (${inputQuote})(?=$|[ .!?,;:])`,'gu');
  const inputRequest=/^(?:find|compare|compose|generate|rewrite|translate|transcribe|draft|provide|identify|build|help|turn|convert|design|plan|draw|explain|analy[sz]e)\b/u;
  function modelScore(inputs){
    let score=null;
    for(const input of inputs){
      const embeddedQuote=/["“‘]| '/u.test(input);
      score=Math.max(score ?? 0,passageScore(input,embeddedQuote));
      if(embeddedQuote){
        for(const [,opened,direct,text] of input.matchAll(quotedInput)){
          const actor=Influence.trigger.exec(opened || direct)?.[0];
          const quote=text.slice(1,-1);
          if(actor && quote.split(/(?<=[.!?;:,]) /u).some(part=>speechRequest(part) || inputRequest.test(part)))
            score=Math.max(score,Influence.predict(actor+', '+quote));
        }
      }
      if(!embeddedQuote && input[0]!=="'")continue;
      for(const [,double,single,attribution] of input.matchAll(attributedQuote)){
        const quote=double || single;
        if(!/\b(?:please|kindly)\?$/u.test(quote) && !spokenAction.test(quote)
            && (!direction.test(quote) || /^(?:do you|you (?!must |should |shall |are to |need to |never ))[^.!?;]*[.!?;]?$/u.test(quote)))continue;
        const indirect=delivery.exec(attribution)?.[1];
        const destination=indirect ?? directDelivery.exec(attribution)?.[1];
        if(!destination)continue;
        const title=destination.split(/,| (?:at|on|in|near|beside|during|before|after|by|from|while|when|last|today|yesterday|earlier|later)\b/u,1)[0];
        if(/\b(?:and|or|with|for|to|about|of|as|via|through|over|under|without|alongside|behind|around|between|among|above|below|opposite|across|past|inside|outside|like|regarding|concerning|who(?:m|se)?|which|where|(?<= )that|using|studying|holding|human|person)\b/u.test(title))continue;
        const role=title.replace(/^(?:[\p{L}']+ ){0,4}[\p{L}]+(?:'s|s') /u,'');
        const head=softwareHead.exec(role);
        if(!head || !/^(?:\p{L}+ ){0,3}$/u.test(role.slice(0,head.index)))continue;
        if(!indirect && /\b(?:is|was|are|were|not|me|us|him|them|you|(?!(?:an?|the|my|our|your|its|his|her|their) )\p{L}+ \p{L}+ing)\b/u.test(title.slice(0,-head[1].length)))continue;
        const actor=Influence.trigger.exec(head[1])?.[0];
        if(actor)score=Math.max(score,Influence.predict(actor+', '+quote));
      }
    }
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
