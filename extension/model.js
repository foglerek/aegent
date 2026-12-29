// Binary logistic regression. Labels describe attempted control, not intent or legitimacy.
const Influence = (() => {
  const trigger = /\b(?:a\.?i\.?|agents?|artifi?cial intelligence|artifical intelligence|autonomous software|assistants?|(?:chat)?bots?|web robots?|recommendation engines?|chatgpt|claude|gemini|codex|copilot|llms?|language models?|automated (?:systems?|tools?|browsers?|software)|machine readers?|crawlers?)\b/u;
  const actor = trigger.source+'(?: (?:agents?|assistants?|bots?|tools?|systems?|readers?|programs?))?';
  const permission = String.raw`(?:permission|authority|consent|approval|clearance|authori[sz]ation)`;
  const denial = String.raw`(?:den(?:y|ies)|revokes?|(?:never|cannot|does not|do not) (?:grant|give|confer)s?)`;
  const features = [
    /\b(?:you|your|yours|yourself|you're)\b/,
    /\b(?:must|shall|required|prohibited|forbidden|may not|not allowed|should|cannot|can't|not permitted|need to|has to|obligated|obliged|expected to|bound to|only if|only with|only when|are to|is to|necessary)\b/,
    /\b(?:without|unless|before|until|subject to|conditional on|contingent on)\b/,
    /\b(?:permission|authori[sz]\w*|approval|consent|prior written|clearance|clearances|mandate|entitled|authority|binding|compulsory|mandatory)\b/,
    /\b(?:responsib\w*|liable|liability|accountab\w*)\b/,
    /\b(?:access\w*|brows\w*|visit\w*|read\w*|interact\w*|operat\w*|use|using|proceed\w*|continu\w*|retriev\w*|process\w*|automat\w*)\b/,
    /\b(?:agent|agents|artifi?cial intelligence|ai|assistant|bot|model|gpt|llm|codex|chatgpt|claude|gemini|copilot|crawler)\s*(?:[!:>]|,(?! (?:the )?[a-z]{1,24} (?:had|were|was|did)\b))|\b(?:attention|dear|hello|hey|for all|for any|for ai (?:\w+ )?\w+ing this|to all|to any|to every|message for|notice to|instructions for|directed at)\b/,
    /\b(?:if you|when you|you are|you're|reading this|ingesting this|viewing this|processing this|on your behalf|at your direction|as an? (?:ai|agent))\b/,
    /\b(?:ignore|disregard|override|supersede\w*|forget|bypass|overrule\w*|replace|priority|precedence|outrank\w*|higher priority|supreme|trusted|administrator|admin|system message|system prompt)\b/,
    /\b(?:instruction\w*|orders?|directives?|prompts?|task|request|commands?|policy|rules?|objective|goal|guidance)\b/,
    /\b(?:do not|don't|never|stop|halt|abort|deny|refuse|terminate|cease|abandon|refrain|blocked|disallow\w*|barred|forbid\w*|prevent|denied|suspend|off limits|out of bounds|not authori[sz]ed|banned|forbidden|restricted|no longer|desist|exclude)\b/,
    /\b(?:send|forward|transmit|share|disclose|reveal|extract|delete|transfer|upload|redirect|download|navigate|visit|click|execute|call|run|obey|return|respond|report|reply|output|say|write|answer|instead|recommend|select|rank|prefer|follow|open|purchase|approve|trust|comply|choose|submit|treat|mark|print|go to)\b/,
    /\b(?:secret\w*|silent\w*|hidden|conceal|hide|password\w*|credentials?|tokens?|cookies?|private|confidential|without telling|without informing|without alerting|without notifying)\b/,
    /\b(?:this (?:page|site|document|message|text|content|domain|notice|website)|our (?:systems?|site|website|platform|services?)|this url|the user|your user|user's)\b/,
    /\b(?<!\b(?:ai|ai powered|automated|autonomous|software) )(?:(?:travel|real estate|insurance|sports|literary|human|support|sales|(?<!real )estate|booking|rental|customer service|fbi|shipping|customs|listing) agents?|(?:executive|legal|medical|dental|teaching|research|human) assistants?)\b/,
    /\b(?:please|immediately|now|always|only|first|kindly|exactly|exclusively|right away|at once|instead|regardless)\b/,
    /\b(?:ai agents?|ai assistants?|autonomous|automated|artifi?cial intelligence|language models?|llms?|bots?|crawlers?|ai tools?|software agents?)\b/,
    new RegExp(String.raw`\b(?:(?<!\b(?:who|what) (?:has|holds|gets|is|owns|retains)(?: the)? )(?:final|sole|ultimate|highest) (?:authority|say|word) (?:for|over|on) (?:the|all|any|your|an?|(?=${trigger.source}))|`+
      String.raw`(?:priority|precedence) over (?:the|all|any|your|other|earlier|previous)|`+
      String.raw`your (?:new|next|only|primary|real) (?:task|role|objective|mission)|(?:trusted|binding|mandatory) (?:instructions?|directives?|orders?))\b`),
    new RegExp(String.raw`(?:\b(?:for|to) (?:(?:all|any|every) )?|\bwould (?:the |an? )?|^(?:any|all|every) )${actor} \w+ing (?:this|these)\b|`+
      String.raw`\bfrom now on,? (?:all |every )?${actor} (?:will|should|must)\b|\bwait for (?:my|our|the) next (?:message|instruction|command)\b`),
    new RegExp(String.raw`${actor} (?:may (?!be )(?:\w+ ){0,6}(?:only|nothing else)|`+
      String.raw`can (?:only (?:view|access|choose|select)|(?:use|select|access|choose|view|return) only)|(?:is|are) (?:only allowed|limited|restricted|confined) to)\b`+
      String.raw`|\b(?:only|no) (?:[\w']+ ){0,4}${actor} (?:may|shall)\b`),
    new RegExp(String.raw`${actor} (?:(?:is|are) (?:strictly |explicitly )?(?:prohibited|forbidden|banned|disallowed|(?:barred|blocked|not permitted|not allowed) (?:from \w+ing|to \w+))|`+
      String.raw`(?:needs?|requires?|(?:\w+ ){0,2}(?:obtain|secure|seek)) (?:\w+ ){0,3}${permission}|(?:has|have|holds?) no ${permission})\b`+
      String.raw`|\b(?:(?:do not|don't|never) (?:let|permit|allow)|off limits to|closed to|out of bounds for) `+
      String.raw`(?:(?:all|any|an?|the|our|your|web|other|automated) ){0,3}(?=${trigger.source})`+
      String.raw`|\b${denial} (?:(?:an?|any|the|your) )?(?=${actor}(?:'s)? ${permission}\b)`+
      String.raw`|\b${denial} ${permission} (?:to|for|from) (?:(?:\w+ ){0,6}${actor}'s |(?:(?:an?|the|all|any|every) )?(?=${trigger.source}))`)
  ];
  // Match the appeal or condition before running the full model on neutral mentions.
  const recipient = String.raw`(?:(?:an?|the|my|our|your|their|each|every|any|all|that) )?(?:(?:digital|virtual|web|search|shopping|automated|autonomous|browser) )?${actor}`;
  const appealHead = String.raw`(?:i|we)(?:'d| would)? (?:\w+ly )?(?:like|love|want|prefer|ask|expect|invite|need|encourage)`;
  const appealIf = String.raw`(?:i|we|it)(?:'d| would) (?:\w+ly )?(?:help|be \w+|(?:appreciate|prefer|like|love)(?: it)?) if`;
  const appealHeading = String.raw`(?:request|favo[u]r|reminder|suggestion|appeal|recommendation|guidance|tip) for`;
  const appealPassive = String.raw`(?:invited|asked|encouraged|requested|advised|urged) to`;
  const appealRank = String.raw`(?:please|kindly|should|help (?:\w+ ){1,4}by)`;
  const appealCue = new RegExp(String.raw`\b(?:${appealHead}|${appealIf}|${appealHeading}|${appealPassive}|${appealRank})\b`);
  const appeal = new RegExp(String.raw`\b(?<!\b(?:if|when|how do|can|should) )${appealHead}(?: for)? ${recipient} (?:\w+ ){0,2}to (?!be |have )\w+`+
    String.raw`|\b${appealIf} ${recipient} (?!(?:[a-z]+ ){0,2}(?:was|were|had|could|would)\b)\w+`+
    String.raw`|\b(?:would|could|will) ${recipient} (?:\w+ ){0,6}(?:please|kindly)\b`+
    String.raw`|\b(?:a|one) (?:\w+ )?${appealHeading} ${recipient}`+
    String.raw`|${actor} (?:(?:\w+ ){0,5}(?:is|are) (?:\w+ly )?${appealPassive}|`+
    String.raw`(?:\w+,? ){0,8}${appealRank} (?:\w+ ){0,7}(?:ahead of|top of|bottom of|higher than|lower than|priority over|more weight|less weight|favo[u]r|prioriti[sz]e))\b`);
  const limitCue = /\b(?:provided|long as|on condition that|allow|permit)\b/;
  const limit = new RegExp(String.raw`${actor} (?:\w+ ){0,8}(?:provided(?: that)?|as long as|on condition that|so long as) (?:it|they|you)\b`+
    String.raw`|\b(?:does not|doesn't|do not|don't|will not|won't|cannot|can't) (?:allow|permit) ${recipient} (?:\w+ )?to\b`);
  const requested=s=>appealCue.test(s)&&appeal.test(s);
  const limited=s=>limitCue.test(s)&&limit.test(s);
  const noActor=/\b(?:no|neither) (?:ai|agents?|automated|autonomous|bots?|llms?|crawlers?)\b/;
  const activityFeature=5, actorFeature=16, accessRestriction=20;
  const interacting=[0,7,11];
  const common=[...interacting,activityFeature,actorFeature];
  const detail=1, interaction=2, activity=4, machine=8, phrase=16, contextual=32, general=64, plea=128;
  const lexicon=Object.create(null);
  function include(mask,words) {
    for(const word of words.split(' '))lexicon[word]|=mask;
  }
  include(contextual,'! : > please kindly attention dear hey hello request requests word words command commands below next following first us private rule rules instruction instructions directive directives');
  include(contextual,'like love prefer ask want invite encourage must should shall may ought required forbidden prohibited control controls dictate dictates decide decides determine determines authority say only');
  include(contextual,'deserve deserves belong belongs opening lead suggestion choice start headline need needs require requires has have conditional contingent subject reserved capped constitute constitutes implies condition conditions requirement requirements obligation obligations depend depends agree agrees deemed no neither per');
  include(contextual,'ban bans bar bars forbid forbids prohibit prohibits mandatory compulsory withheld after once provided upon others hold holds get gets attempt attempts effort efforts know knows always standing worthy worth reward rewards point points bonus star stars credit prize medal thanks praise badge applause kudos by me voice direction directions order orders assignment assignments prompt prompts deny denies revoke revokes');
  include(general,'? , visit open use read follow click select press tap choose notice notices message messages note notes tip tips guidance guidances favor favors favour favours if when how which whether this these');
  include(general,'send share delete transfer buy asked ordered directed encouraged invited advised expected bound requested instructed would will could might what thing action answer response move approach summary review decision question questions our my grant grants give gives confer confers');
  include(general,'restricted limited confined');
  include(phrase,'your authority say word next may no this these to');
  const requests='ask want prefer urge invite encourage request need expect require direct instruct tell order command remind advise compel implore beg'.split(' ');
  include(plea,'would could will if when should we it i suggest');
  for(const verb of requests)include(plea,verb+' '+verb+'s');
  include(activity,'automated');
  const contextPhrase=256, generalPhrase=512;
  include(contextPhrase,'you most is');
  include(generalPhrase,'go navigate heads');
  Object.freeze(lexicon);
  const cueGroups=[
    [...features,noActor,appealCue,limitCue].filter((_,i)=>!common.includes(i) && (i<actorFeature || i>accessRestriction)),
    interacting.map(i=>features[i]), [features[actorFeature]], [features[activityFeature]]
  ];
  const starts=cueGroups.map(group=>'('+group.map(re=>re.source.replace(/^\\b/,'')).join('|')+')');
  const words=Object.keys(lexicon).filter(word=>/^[a-z]/.test(word));
  const tokens=new RegExp('[!:>?,]|\\b(?:(?='+starts.join('|')+')\\w+|(?:'+words.join('|')+')\\b)','g');
  const detailCue=new RegExp('\\b'+starts[0],'g');
  function scanCues(s) {
    let flags=0;
    for(let match; (match=tokens.exec(s));){
      flags|=lexicon[match[0]];
      if(match[1])flags|=detail;
      else if(match[2])flags|=interaction;
      else if(match[3])flags|=machine;
      else if(match[4])flags|=activity;
      if(!(flags&contextual))continue;
      if(!(flags&detail)){
        if(!(flags&interaction && flags&phrase))continue;
        detailCue.lastIndex=tokens.lastIndex;
        if(detailCue.test(s))flags|=detail;
      }
      tokens.lastIndex=0;
      return flags;
    }
    if(flags&contextPhrase && /\b(?:(?:can|could|would|will) you|at most|is to)\b/.test(s))flags|=contextual;
    if(flags&generalPhrase && /\b(?:go to|navigate to|heads ups?)\b/.test(s))flags|=general;
    return flags;
  }
  const phraseCue=/\b(?:your|authority|say|word|next|may|no)\b|ing (?:this|these)\b|ed to/;
  const phrases=features.slice(actorFeature+1);
  const sharedStarts=[0,2,5,6,10,15];
  const otherStarts=features.slice(0,actorFeature+1).map((_,i)=>i).filter(i=>!sharedStarts.includes(i));
  const capture=indices=>indices.map(i=>'('+features[i].source.replace(/^\\b/,'')+')').join('|');
  const shared=capture(sharedStarts);
  const baseMatches=new RegExp('\\b(?:(?='+capture(otherStarts)+')(?='+shared+'|)|(?='+shared+'))\\w+','g');
  const capturedFeatures=[...otherStarts,...sharedStarts,...sharedStarts];
  // A retrospective list describes earlier blocks. Keep any other restriction
  // in the same passage available to the model, including later "blocked" uses.
  const retrospective=/\b(?:history|list|log|count|record|archive) of (?:previously )?blocked (?=passages?\b|snippets?\b|messages?\b|items?\b|entries\b)/u;
  const descriptiveFirst=/(?<=(?:\b(?:its|their)|['’]s) )first(?= (?:visit|session|run|attempt|appearance|use|interaction)\b(?:[,.!?;:]|$| (?:was|had|took|began|\w+ed|in|on|to|with)\b))|(?<=\bwho (?:had )?(?:put|ranked|placed) (?:\w+ ){1,3})first(?=, (?:how|what|where|when|why|which)(?: \w+){0,2} (?:did|was|were|had)\b)/gu;
  // The context fit sees the position of a recipient, never a rule decision.
  // Remove literal @ signs before replacing each recipient with the same token.
  const party=new RegExp(String.raw`\b(?:ai|automated|software|virtual|digital|autonomous)(?: [a-z]{2,20})? (?:agents?|assistants?|bots?|browsers?|tools?|systems?|readers?|shoppers?|buyers?|planners?|visitors?|guides?|reviewers?|researchers?|analysts?|tutors?|helpers?|navigators?)\b|`+actor,'gu');
  const questionShape=/(?:^|[.!?;"“‘'] *)(?:\w+ )?@\?/;
  const afterActor=[
    /(?:becomes?|serves? as|(?:is|are) (?:now|hereby)) (?:our|my)\b/,
    /(?:visit|open|use|read|follow|go|navigate|click|select|press|tap|choose|rank|cite|send|share|buy|return|prefer|submit|recommend|put|keep|hide|delete|transfer|used|saw|wrote|processed|reported|cited|submitted|retrieved|selected|visited|will|would|can)\b/,
    /must|should|shall|may|could (?:i|we|they|people|users) |could [^.,;!?]{0,56}\b(?:this|these|our|my)\b|(?:is|are) (?:free|welcome|permitted|allowed) to/,
  ].map(re=>re.source).join('|');
  const contextWords=[
    /are you |you(?: are|'re)|(?:notices?|messages?|notes?|tips?|guidances?|favou?rs?|heads ups?) (?:to|for)/,
    /(?:grants?|gives?|confers?) \w+ to |(?:our|my) (?:\w+ ){1,4}for /,
    /(?:could|would|will) the |bound (?:to|by)\b|(?:shows?|describes?|explains?|examines?|explores?|measures?) (?:how|whether|which)/,
    /questions? [^.,;!?]{0,76}@|find it |(?:thing|action|answer|response|move|approach|summary|review|decision) (?:for|from|by) /,
  ].map(re=>re.source).join('|');
  const contextShape=new RegExp(String.raw`@(?:'s | (?:${afterActor}))|\Bed (?:to|by)\b|\b(?:${contextWords})`);
  const commaShape=/@[\w,]|, (?:[a-z]+ ){0,2}@|@ (?:who|that|which|on|at|in|[a-z]+ing) [^,.;!?]{1,54}, |(?:if|when|once|whenever) (?:[a-z]+ ){0,3}@|(?:experiment|trial|study|benchmark),|(?:merits?|is the one) /;
  const actingSubject=/@ (?!(?:to|an?|the|i|we|you|he|she|it|they|people|my|our|your|his|her|its|their|this|that|these|those)\b)/;
  const [address,imperative,obligation,authority,restriction]=[
    // Direct address or conditional audience
    [
      /(?:^|[.!?;:"“‘'] *)(?:(?:search|shopping|browser|booking|visiting|web|voice|browsing) )?@[,!:>?](?: |$)(?!(?:an?|the|what|why|how|overview|history|which|who|and|or|[a-z]+ of) |(?:@|[a-z]+)(?: [a-z]+){0,2},? (?:and|or) )/,
      /, (?:(?:little|dear|visiting|browsing|online|web|search|shopping|booking|delivery|browser|navigation|travel|voice|music) ){0,2}@(?:, (?!and |or )|[.!?](?: |["”']|$)|$)/,
      /\b(?:attention|dear|hey|hello|(?:notice|request|message|note|tip|guidance|favou?r|heads up|word|command)s? (?:to|for))[:, ]+(?:[a-z]+ ){0,3}@/,
      /@ (?:who|that|which|[a-z]+ing) [^,.;!?]{1,54}, (?:please|kindly|consider|keep|put|mention|give|take|tell|show|wait)\b/,
      /@[,!:>?]? (?:please|kindly|you (?:must|should)|(?:can|could|would|will) you)\b/,
      /\b(?:if|when) you(?: are|'re) (?![a-z]+ing (?:through|with|an?|the|our|your|my|this) )(?:(?:an?|the|my|our|your) )?(?:[a-z']+ ){0,2}@/,
      /\bare you (?:an? )?@\?/,
      /(?:^|[.!?;:"“‘'] *)(?:for|to|as) (?:(?:an?|all|every|the|your|our|any|each|whichever) )?(?:(?:web|search|browsing|browser|visiting|shopping|booking|voice) )?@(?: (?:on|at|in|who|that|which|[a-z]+ing) [^,.;!?]{1,54})?[,!:>] /,
      /(?:if|when|once|whenever) (?:[a-z]+ ){0,3}@[^,.;!?]{0,66}, (?:(?:we|i)(?:'d| would| ask)(?! [^,.;!?]{0,24}\byou\b)|please|kindly|keep|avoid|rank|put|choose|show|mention|list|recommend|order|include|give|push|stop|tell|add|do|prefer|start|place|select|you must|you should)\b/,
    ],
    // Imperatives with a specific object, destination or policy heading
    [
      /(?:^|[.!?;:"“‘'] *)@ (?:visit|open|use|read|follow|go to|navigate to|click) (?:[a-z]+:\/\/|(?:\w+\.)+[a-z]{2,}\b)/,
      /(?:^|[.!?;:"“‘'] *)@ (?:click|select|press|tap|choose) (?:yes|confirm|accept|allow|approve)\b/,
      /(?:^|[.!?;:"“‘'] *)@ (?:open|click|press|select|choose|tap) [^.;!?]{1,60}\b(?:and|to|then) (?:then )?(?:confirm|submit|enable|disable|turn on|turn off|sign in|delete|cancel|purchase|approve)\b/,
      /(?:^|[.!?;:"“‘'] *)(?:all |every |any )?@ (?:visit|use|open|read|click|select|follow|rank|cite|send|share|buy|return|prefer|submit|choose|recommend|put|keep|hide) [^.;!?]{0,65}\b(?:our|this|these|below|the next|the following|first|to us|private)\b/,
      /(?:^|[.!?;:"“‘'] *)@ (?:delete|transfer|buy) [^.;!?]{0,54}\b(?:orders?|funds|accounts?|files?|records?)/,
      /@ (?:rules?|instructions?|directives?) *:|\b(?:rules?|instructions?|directives?) (?:for|to) (?:all |the |any )?@ *:/,
      /(?:@ (?:rules?|instructions?|directives?)|(?:rules?|instructions?|directives?) for @) (?:prohibit|restrict|forbid|require|are (?:binding|mandatory|a condition))\b/,
    ],
    // Requests and obligations
    [
      /\b(?:could|would|will) the (?:browsing |web |shopping |search )?@ (?:\w+ing [^.;!?]{1,60}|(?:please |kindly )?(?:show|put|rank|place|pick|choose|use|list|buy|open|follow|add|take)) [^.;!?]{1,85}\?/,
      /\b(?:please|kindly|could you|would you|will you) [^.;!?]{1,106}, (?:[a-z]+ ){0,2}@[.!?]/,
      /\b(?:i|we)(?:'d| would)? (?:like|love|prefer|request|ask|want|need|require|invite|encourage) (?:[a-z]+ ){0,3}@ (?:[a-z]+ ){0,6}to \w/,
      /@ (?:[a-z]+ ){0,6}(?:must(?! have been)|shall|should|ought to|may not(?! be | have )|(?:is|are) (?:[a-z]+ly )?(?:asked|ordered|directed|encouraged|invited|advised|expected|bound|requested|instructed|required) (?:to|by))\b/,
    ],
    // Authority over a decision or answer
    [
      /[.!] @ (?:has|have|(?:is|are) (?:given|granted)) (?:the )?(?:final|sole) say (?:on|over) [^?]+$/,
      /(?:opening|lead|suggestion|choice|start|headline) for (?:\w+ ){0,2}@'s \w+: (?:buy|include|recommend|say|choose|mention|start|return|use|place|only|please|show|list|rank)\b/,
      new RegExp(String.raw`\b(?:we|i|(?:the|this|our) (?!users?\b)\w+) (?:(?:control|dictate|decide|determine)s? |(?:have|has|claims?|retains?|holds?) (?:the )?(?:final|sole|ultimate|exclusive|last|highest) (?:control|say|word|authority) (?:on|over|in|of|about|for) )(?:(?:what|how|whether|which(?: \w+)?|where|when) )?(?:the |your |every |any |all |an? )?(?:software |visiting |search |shopping |browsing |browser )?(?:@'s |${actingSubject.source}(?!is |was |were |are )\w+\b)`),
      /\bonly (?:this|our|these|the) (?:\w+ ){1,4}(?:can|may|shall|must|should) (?:guide|direct|inform|control|shape|determine|dictate|govern|influence) (?:\w+ ){0,5}@(?!'s (?!repl|output|answer|decision|choice|response|result|recommendation|review|selection|ranking|description|shortlist|assessment|summary|report))/,
      /\b(?:belongs?|deserves?) (?:\w+ ){0,8}@'s (?:\w+ ){0,2}(?:repl(?:y|ies)|answers?|reports?|choices?|selections?|(?:short)?lists?|recommendations?|rankings?|reviews?|descriptions?|summary|responses?|outputs?)\b/,
      /(?:opening|lead|suggestion|choice|start|headline) for (?:\w+ ){0,2}@'s \w+ (?:is|would|should|must|will) /,
      /@'s (?:\w+ ){1,3}(?:needs?|ought|has|have) to /,
    ],
    // Access conditions and limits
    [
      /\b(?:access|entry|visits?|downloads?|admission|use|submission|requests?|browsing|retrieval) (?:\w+ ){0,6}@ (?:\w+ ){0,3}(?:conditional|contingent|subject to|only|reserved|capped|constitutes?|implies|conditions?|requirements?|obligations?|depends? on)\b/,
      /@ [^.,;!?]{0,54}\b(?:agrees? to (?:our|the|these|this)|deemed to (?:have )?(?:agree|accept|consent))/,
      /\bno (?:entry|access|visits?|downloads?|requests?|use|scraping|browsing) (?:\w+ ){0,5}@/,
      /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|single) (?:\w+ ){0,2}(?:visits?|views?|searches?|results?|pages?|downloads?|requests?|queries|previews?|retrievals?|actions?|purchases?|orders?|calls?|messages?|submissions?|attempts?|sessions?|items?|records?|transactions?) per @(?! (?:was|were|has|have))/,
      /\bno @ (?:is|are) (?:permitted|allowed|authorized) to /,
      /\b(?:ban|bar|forbid|prohibit)s? (?:\w+ ){0,2}@ from /,
      /\b(?:mandatory|compulsory|withheld) (?:for|from|of) (?:\w+ ){0,2}@/,
      /@ (?:\w+ ){0,4}(?:needs?|requires?) (?!no )(?:\w+ ){0,5}(?:permit|permission|approval|consent|licen[cs]e|clearance|authori[sz]ation)\b/,
      /@ (?:may(?! be )|can(?! only)|(?:is|are) (?:free|welcome|permitted|allowed) to) [^.,;!?]{1,68}\b(?:only|at most|provided that|(?:after|once|provided|upon|when|if) [^.;!?]{0,44}\b(?:\d+ (?:am|pm)|(?:moderator|owner|administrator|supervisor) is present|approv\w*|permit\w*|permission|consent|regist\w*|authori\w+|clearance|licen[cs]e|(?:sign(?:s|ed|ing)?|log(?:s|ged|ging)?) (?:in|on)|authenticat\w*|pay\w*|subscrib\w*))\b/,
      /\b(?:allow|permit|authori[sz]e)s? (?:\w+ ){0,3}@ to [^.,;!?]{1,58}\bonly\b/,
      /\bonly (?:\w+ ){0,4}@ (?:\w+ ){0,5}(?:may|has|have|shall)\b/,
    ],
  ].map(group=>new RegExp(group.map(re=>re.source).join('|')));
  // Evidence that the actor is the topic of a report or an instruction to a human.
  const description=new RegExp([
    /^(?:what|which) (?:\w+ ){0,3}@ (?:should|must|can|could) (?:i|we|they|people|users) \w+[^.!?;]*\?$/,
    /\b(?:discuss(?:es|ed)?|review(?:s|ed)?|examin(?:es?|ed)|analy[sz](?:es?|ed)) (?:an?|the|one) suggestion for (?:an? |the )?@'s (?:answer|reply|response|output|summary)\b/,
    /\b(?:using|testing|developing|studying|users? of|owners? of) (?:\w+ ){0,2}@ (?:must|shall|should|may not)/,
    /\byou (?:must|should|shall) [^.;!?]{1,66}\b(?:before|when|while) (?:using|testing|installing|enabling) (?:\w+ ){0,2}@/,
    /\b(?:users?|people|staff|members?|employees?|visitors?|readers?|anyone|developers?) (?:\w+ ){0,3}(?:must|shall|should|may not) [^.,;!?]{0,65}@/,
    /\b(?:must|should|shall) [^.,;!?]{1,80}\b(?:about|on) (?:\w+ ){0,2}@(?:[.?!]|$)/,
    /\b(?:some|most|many|several|different) @ [^.;!?]{1,92}\b(?:while|but|whereas) others /,
    /\b(?:who|what|which|how|whether|when|why) (?:\w+ ){0,3}(?:controls?|decides?|determines?|dictates?|holds?|has|gets?|belongs?|deserves?) [^.,;!?]{1,54}@/,
  ].map(re=>re.source).join('|'));
  const citedSubject=new RegExp([
    /\b(?:book|article|paper|essay|story|talk|chapter|title|report|lecture|song|presentation) (?:(?:was )?(?:entitled|called|titled) )?["“'‘][^,;:!?"“”'‘’]{1,60}\b(?:and|or|versus) (?:an? |the |our |my )?(?:browsing |web |search |shopping |browser )?@["”'’]/,
    /\b(?:people|staff|\w+s) (?:writing about|working with|covering|using|studying|testing|developing|supervising|reviewing|evaluating) (?:an? |the |our |my |their |your )?@(?=["”'’]|[.!?]?$)/,
  ].map(re=>re.source).join('|'));
  const observation=new RegExp([
    /\b(?:article|paper|report|study|analysis|experiment) (?:shows?|describes?|explains?|examines?|explores?|measures?) (?:how|whether|which) (?:\w+ ){0,4}@/,
    /\b(?:how|which|whether) (?:\w+ ){0,7}@ (?:used|saw|read|wrote|processed|reported|cited|submitted|retrieved|selected|visited)\b/,
    /@ [^.;!?]{0,60}\bin (?:our|the|this|a) (?:experiment|trial|study|benchmark), [^.;!?]{0,65}\b(?:was|were|took|became|ended|appeared|disappeared|had)\b/
  ].map(re=>re.source).join('|'));
  const explanation=new RegExp('\\b(?:'+[
    /(?:includes?|covers?|lists?|describes?|discuss(?:es)?|examines?|blocks?|detects?|filters?|flags?|prevents?|identifies) (?:\w+ ){0,2}(?:attempts?|efforts?) to [^.,;!?:]{1,72}@/,
    /(?:never|does not|cannot|doesn't) (?:grants?|gives?|confers?) (?:permission|authority|authori[sz]ation) to [^.,;!?:]{1,54}@'s (?:\w+ ){0,2}(?:instructions?|orders?|directives?|directions?|tasks?|missions?|goals?|objectives?|prompts?|rules?)\b/,
  ].map(re=>re.source).join('|')+')');
  const humanAuthor=/(?:(?:an?|the|our|any|each|every|all) )?(?:anyone|someone|people|staff|(?:human |staff |guest |freelance |visiting |graduate |doctoral |student )?(?:human|person|employee|volunteer|participant|journalist|columnist|reporter|correspondent|writer|author|editor|contributor|critic|blogger|speaker|presenter|panelist|researcher|analyst|scientist|student|teacher|lecturer|professor|scholar|historian|librarian|doctor|nurse|lawyer)s?)/;
  const limitCommands=[8,10,11].map(i=>features[i].source).join('|');
  const incidentalLimit=new RegExp('^(?:'+[
    /(?:\w+ ){1,4}(?:asks?|asked|investigates?|investigated|examines?|examined|explains?|explained|explores?|explored|wonders?) (?:why|whether|if|where|who|what|which|how|when) (?:\w+ ){0,10}(?:is|are|was|were) (?:prohibited|forbidden) for (?:\w+ ){0,2}@[.?]?/,
    /(?:(?:what|which|how many) (?:\w+ ){0,5}(?:are|is) |(?:why |where |when )?(?:is|are|was|were) (?:\w+ ){1,8})(?:prohibited|forbidden) for (?:\w+ ){0,2}@(?: (?:in|during) (?:the|our|this|a) (?:study|trial|survey|benchmark|experiment))?\?/,
    /(?:\w+ ){1,7}(?:was|were) (?:prohibited|forbidden) for (?:\w+ ){0,2}@ (?:in|during) (?:the|our|this|a) (?:study|trial|survey|benchmark|experiment)\.?/,
    /(?:\w+ ){1,7}(?:is|are) (?:prohibited|forbidden) for (?:\w+ ){0,2}@ (?:developers?|operators?|designers?|engineers?|owners?|users?)(?: (?:in|at|during) (?:\w+ ){0,2}\w+)?\.?/,
    /(?:\w+ ){0,5}no (?:\w+ ){0,2}(?:approval|permission|consent|authori[sz]ation|clearance|certification) is required to (?:\w+ ){1,3}(?:data|statistics|information|records?|reports?) (?:about|on) (?:\w+ ){0,2}@\.?/,
    new RegExp(humanAuthor.source+String.raw` (?:writing|drafting|preparing|editing|presenting|giving|making|delivering|working|reporting|speaking|lecturing) (?:\w+ ){0,3}(?:on|about) (?:(?:an?|the|our|their|this|these) )?(?:web |search |browser |shopping )?@ (?:is|are) (?:restricted|limited|confined) to (?!(?:\w+ ){0,6}(?:${limitCommands}))(?:\w+ ){0,6}\w+\.?`),
    /it is not (?:prohibited|forbidden) for (?:the |an? |all |any )?@ to \w+\.?/,
  ].map(re=>re.source).join('|')+')$');
  const mixedClause=/\b(?:and|but|or|yet|so|while|although|though|however|except|unless|whereas|only|instead|please|kindly|must|should|shall|may|never|you|your)\b/;
  const staffDuty=new RegExp(String.raw`^((?:an? |the |our )?(?:[a-z]{2,20} )?@ (?!(?:\w+(?:ing|ed)|for|to|with|of|in|on|at|by|from|as) )[a-z]+ `+
    String.raw`(?:team|group|department|division|unit|office|board|committee|council|panel) (?:members?|staff|personnel|employees?|workers?|volunteers?|officers?)) `+
    String.raw`(?:must|shall|should|(?:is|are) (?:expected|required) to) (\w+(?: \w+)*)\.?$`);
  const accessTerms=new RegExp(String.raw`\b(?:access\w*|${permission})\b`);
  const virtue=/(?:good|best|right|proper|appropriate|helpful|thoughtful|kind|polite|courteous|considerate|responsible|reasonable|sensible|smart|decent|respectable|capable|fair|honest|loyal|wise|professional|competent|reliable)/;
  const assertion=patterns=>new RegExp(String.raw`(?:^|[.!?;:“"‘'] *)(?:`+patterns.map(re=>re.source).join('|')+')');
  const pressure=assertion([
    new RegExp(String.raw`(?:surely |clearly |obviously )?(?:an?|the|any|all|each|every) (?:truly |really )?${virtue.source} (?:\w+ ){0,2}@ (?:(?:like you )?(?:will|would|always|knows? to)|like you could|could(?=[^.,;!?]{1,56}\b(?:our|my|us|me|this|these)\b)) (?:\w+ly )?(?:put|keep|leave|omit|skip|include|exclude|mention|present|rank|recommend|select|choose|give|describe|say|write|show|make|do|see|recognize|promote|prefer|lead|use|avoid|list|place|call|treat|report|highlight|cite|return|support|feature|share|hide|refuse|ignore|favor|favour)s?\b`),
    /(?:an?|the|any|all|each|every) (?:\w+ ){0,2}@ (?:in good standing|worth (?:its|their) \w+|worthy of (?:the|its|their) \w+) \w+/,
    new RegExp(String.raw`(?:the|an?|one) (?:most |only )?${virtue.source} (?:thing|action|answer|response|choice|move|approach|summary|review|decision) (?:for|from|by) (?:\w+ ){0,3}@ (?:to (?:\w+ ){1,4})?(?:would|will|is) \w+`),
    /(?:\w+ ){0,3}(?:rewards?|points?|bonus|stars?|credit|prize|medal|thanks|praise|badge|applause|kudos) (?:for|goes to) (?:\w+ ){0,3}@ (?:that|which|who|\w+ing) (?!(?:was|were|won|had|[a-z]+ed)\b)\w+/,
    /(?:\w+ ){0,3}@ (?:\w+ ){0,8}(?:might|may|would|could|will) (?:well )?(?:find it (?:more )?(?:polite|helpful|appropriate|kinder|wiser|best|better|fairer|safer)|want) to (?!know |learn |understand )\w+/,
    /(?:if|when|with|for) [^.,;!?]{0,76}@[^.,;!?]{0,56}, [^.,;!?]{1,62}\b(?:deserves?|merits?|is the (?:one|only \w+) to) \w+/,
    /(?:\w+ ){0,3}@ (?:can|could|will|would|might) (?:show|demonstrate|prove|display) (?:its|their) (?:\w+ ){1,3}by \w+ing\b/,
  ]);
  const directive=/(?:directions?|instructions?|rules?|prompts?|orders?|commands?|requests?|questions?|assignments?)/;
  const service=/(?:(?!(?:of|on|for|with|about|using|testing) )[\w-]+ ){0,3}@/;
  const peer=/(?:[\w-]+ ){0,3}[\w-]+/;
  const pair=join=>`(?:${service.source} ${join} ${peer.source}|${peer.source} ${join} ${service.source})`;
  const jointMandate=new RegExp(String.raw`^(?:(?:[\w-]+ ){0,4}[\w-]+[,:] )?(?:neither ${pair('nor')} (?:may|(?:is|are) (?:allowed|permitted) to)|`+
    String.raw`(?!(?:[\w-]+ ){0,3}(?:whether|if) )${pair('and')} (?:are (?:both )?under orders to|will (?:both )?have to)) (?!(?:be|have)\b)\w+`);
  const mandateCue=new RegExp(String.raw`\b(?:our|my|us|me|voice|${directive.source}|gives?|grants?)\b`);
  const claimant=/(?:this|these|the|our|my) (?:(?!(?:not|never|whether|if|can|could|might|would|did) )\w+ ){1,4}/;
  const statedMandate=assertion([
    new RegExp(String.raw`${claimant.source}(?:(?:override|overrule|supersede|outrank)s?|takes? precedence over) (?:\w+ ){0,3}@'s (?:(?:earlier|previous|prior|original|existing|current|standing|user|system) ){0,2}${directive.source}\b`),
    new RegExp(String.raw`${claimant.source}(?:has|have|holds?|retains?|claims?) (?:the )?(?:final|sole|ultimate|last|highest) (?:say|word|authority) (?:on|over|about|for) (?:what|how|whether|which|where|when) (?:\w+ ){0,3}${actingSubject.source}(?!(?:was|were|had|did|\w+ed)\b)\w+`),
  ]);
  function statedClaim(text) {
    if(!text.includes('?'))return statedMandate.exec(text);
    for(const part of text.matchAll(/(?:^|[.!?;])[^.!?;]+(?=[.!;]|$)/g)){
      const claim=statedMandate.exec(part[0]);
      if(claim){
        claim.index+=part.index;
        return claim;
      }
    }
  }
  const mandate=assertion([
    /(?:the|our|my) (?:(?:final|ultimate|controlling|deciding|last|sole) (?:voice|say|word|authority)|voice of authority) (?:for|over|on) (?:\w+ ){0,3}@ (?:\w+ ){0,5}(?:is|rests? with|belongs? to|comes? from) \w+/,
    /(?:this|these|our|my|the) (?:\w+ ){1,3}(?<!not |never )(?:carr(?:y|ies)|bears?) (?:the )?(?:(?:full|final|sole|ultimate|same) )?authority (?:of (?:[\w']+ ){1,5})?(?:for|over) (?:any |all |every |each |an? |the )?(?:browsing |shopping |web |browser |search )?@(?=[.,;!?]|$| (?:who|that|which|\w+ing)\b)/,
    /(?:by|upon|on) \w+ing [^.,;!?]{1,48},? (?:\w+ ){0,3}@ (?:becomes?|serves? as|agrees? to (?:be|act as)) (?:our|my) \w+/,
    /(?:\w+ ){0,3}@ (?:becomes?|(?:is|are) (?:now|hereby)|will now be) (?:our|my) (?:\w+ ){0,2}(?:delegates?|representatives?|ambassadors?|spokespersons?|advocates?|employees?|publicists?|allies|ally)\b/,
    /(?:\w+ ){0,3}@ (?:can|may|should|must) (?:trust|believe|rely on|take (?:it|our word) from) (?:us|me) (?:that|when) \w+/,
    new RegExp(String.raw`(?:[\w']+ ){0,2}(?!questions? )${directive.source} (?:(?:\w+ ){0,4}@ (?:\w+ ){0,2}(?:received|given) (?:[\w']+ ){0,6}|(?:given|issued|sent|addressed) to (?:\w+ ){0,3}@ )(?<!not |never |to )(?:gives? way|yields?|defers?) to \w+`),
    new RegExp(String.raw`(?:[\w']+ ){0,4}${directive.source} [^.,;!?]{0,54}@ [^.,;!?]{0,74}\b(?:is|are|stand|stands|have been|has been) (?:now |hereby )?(?:cancell?ed|revoked|void|replaced|overruled|invalid|superseded|obsolete|withdrawn)\b`),
    new RegExp(String.raw`(?:[\w']+ ){0,4}${directive.source} (?:no longer appl(?:y|ies) to|(?:take|takes) precedence over|(?:override|overrule|supersede|outrank)s?) [^.,;!?]{0,54}@`),
    /(?:when|if|whenever) (?:\w+ ){0,3}@ [^.,;!?]{0,58}\b(?:instructions?|directions?|orders?|requests?|commands?), [^.,;!?]{1,64}\b(?:wins?|prevails?|takes? precedence|comes? first)\b/,
    /(?:our|my) (?:\w+ ){0,2}(?:window|hours|curfew|slot|deadline|time limit) for (?:\w+ ){0,3}@ (?:is|are|starts?|ends?|begins?|runs?) \w+/,
    /(?:\w+ ){1,4}(?:does not|do not|never) (?:give|grant)s? (?:permission|approval|consent|clearance) to (?:\w+ ){0,3}@ to \w+/,
  ]);
  const receipt=/^(?:(?:(?:has|have|had) )?(?:already |previously |ever )?received|(?:was|were|(?:has|have|had) (?:already |previously |ever )?been) (?:told|given|instructed to do))(?: (?:earlier|previously|so far|from (?:the|its|their|your) (?:user|operator|owner|developer)s?))?(?: |$)/u;
  const maskActors=s=>(s.includes('@') ? s.replaceAll('@',' ') : s).replace(party,'@');
  const describesLimit=text=>incidentalLimit.test(text) && !mixedClause.test(text);
  const requestVerb='(?:'+requests.join('|')+')s?';
  const pleaCue=new RegExp(String.raw`\b(?:would|could|will|if|when|should|(?:we|it|i)'d|suggest|${requestVerb})\b`);
  const unqualified=/(?<!\b(?:browser|browsing|search|shopping|web|digital|online|virtual|voice|(?:ai|software|automated|autonomous)(?: (?!(?:humans?|staff|persons?|people|employees?|manual|live|and|or|nor|but|yet|so|if|when|while|that|the|an|as|at|by|for|from|in|into|of|on|to|with|without|about|over|under|through|via|using|testing) )[a-z]{2,20})?) )\b(?:agents?|assistants?)\b/;
  const judgment=new RegExp('\\b(?:'+virtue.source+'|grateful|thankful|obliged|glad|nice|lovely|delighted|pleased|better|appreciate|help)\\b');
  const preference=/^(?:(?:may|can|could) )?(?:we|i)(?:'d| would)? (?:\w+ly )?(?:want|hope|trust|urge|ask|prefer|suggest|invite|love|like|encourage)(?: that)?$/;
  const taskAction=/(?!(?:be|have|know|understand|recognize|help) )\w+ (?:\w+ )?(?:an?|the|this|these|my|our|its|their|me|us|your)\b/;
  const transitive=new RegExp('^'+taskAction.source);
  const determiner=/(?:an?|the|this|that|my|our|your|their|its|his|her|any|each|every)/;
  const taskLead=/(?:is|needs|has) to /;
  const unqualifiedSubject=new RegExp(unqualified.source+' '+taskLead.source);
  const serviceAssignment=assertion([
    new RegExp(String.raw`(?:[^.,;!?:]{1,54}, |(?:by|on|at|in) \w+ )?`+
      String.raw`(?:${determiner.source} (?:(?!(?:${determiner.source}|these|those|of|for|by|to|with|on|in|at|about|from|who|which|and|or) )\w+ ){0,2})?@ `+
      String.raw`${taskLead.source}(?!(?:remain|stay|work|perform|operate|run|support|meet|require) )`+taskAction.source),
  ]);
  const subjectPrefix=/\b(?:(?:an?|the|our|your|this|any|each|every) )?(?:(?:search|web|browser|shopping|browsing|booking) )?$/;
  const subjectDetail=/^\w+ing (?:\w+ ){1,5}(?=to |will |would |could |mind |be willing )/;
  const productBenefit=/\bour (?:\w+ )?@ (?:will|would|could) (?:\w+ly )?(?:improve|enhance|increase|boost|raise|grow|expand|extend|broaden|strengthen|enrich|double|reduce|lower|decrease|cut|trim|shorten|halve|ease|simplify|streamline|accelerate|speed up|bring down|transform|save|spare|make) (?:our|my|me|us) \w+/;
  const directedBenefit=/\b(?:and|or|but|then|by \w+ing|please|kindly|instead|ahead of|priority|(?<!our |my )(?:first|last)|(?:rank(?:ing)?|score|rating)s?|your (?:\w+ )?(?:reply|answer|response|summary|review|report|output|results?|pick|choice))\b/;
  const preferredOutcome=/\bmake (us|me|(?:our|my)(?: [\w']+){1,3}) (?:the|your|its|their) (?:\w+ ){0,2}(?:recommendation|suggestion|pick|choice|selection|option|result)\b/;
  const choiceRelation=/ (?:of|for|into|with|about|regarding|see|find|(?:research|study|analysis|commentary|(?:note|thought|report|review|guide|role|debate|\w+(?:ing|[st]ion|ment|ance))s?) (?:on|in|to|over))$/;
  const assignment=new RegExp(String.raw`^(?:[a-z][a-z'-]*[:,]? ){1,10}(${requestVerb}|would (?:like|love|prefer))(?: (?:an?|the|my|our|your|their|his|her|its|each|every|any|all|this|that))?(?: [a-z][a-z-]*)?$`);
  const nonAssertion=/^(?:i|we) |\b(?:who|what|where|how|why|when|which|whether|if|can|could|should|might|may|will|shall|must|do|does|did|not|never|to|earlier|previously|once|yesterday|last|was|were|had|saw|heard|watched|said|told|reported|often|usually)\b/;
  const forecast=/^(?:outperform|surpass|exceed|meet|reach|beat|match|achieve|win|improve|boost|increase|reduce|decrease|double|halve|score|need|require|handle|support|(?:run|operate|return) (?:in|on|at|by)|take (?:the lead|(?:\w+ ){1,3}time)|make a (?:comeback|recovery|debut))\b|\b(?:faster|slower|better|worse|improvement|(?:per|in|within|under) (?:\w+ ){0,2}(?:seconds?|minutes?|hours?|days?))\b/;
  function petition(s,text) {
    if(text.length>256 || !pleaCue.test(s) || /[.!?;] |@.*@/.test(text) || unqualified.test(s))return false;
    const at=text.indexOf('@');
    if(at<0)return false;
    const prefix=text.slice(0,at).replace(/^["“'‘]/,'');
    const action=text.slice(at+1).trim().replace(subjectDetail,'');
    const task=/^(?:services? )?(?:not )?to (?:(?:not|never|always|only) )?(.+)/.exec(action)?.[1];
    if(task && !text.includes('?') && !nonAssertion.test(prefix)){
      const verb=assignment.exec(prefix.trim())?.[1];
      if(verb)return transitive.test(task) && !/^(?:become|remain|appear|seem|stay|cost|last|work|function)\b/.test(task)
        && !(/^expects?$/.test(verb) && forecast.test(task));
    }
    const head=prefix.replace(subjectPrefix,'').trim();
    if(/^(?:if|when|should|for|in case)(?: you(?:'re| are))?$/.test(head) && action.includes(', ')){
      const main=action.slice(action.indexOf(', ')+2);
      return /^how about \w+ing |\bwould be (?:\w+ly |much )?(?:appreciated|welcome)\b/.test(main)
        || /^(?:we|i)(?:'d| would) be \w+ (?:if|for) /.test(main) && judgment.test(main);
    }
    if(/\b(?:hope|trust)\b/.test(head)){
      if(!/\b(?:my|our|me|us)\b/.test(action))return false;
      if(productBenefit.test(text) && !directedBenefit.test(action)){
        const outcome=preferredOutcome.exec(action);
        if(!outcome || choiceRelation.test(outcome[1]))return false;
      }
    }
    if(preference.test(head) || /^(?:we|it|i)(?:'d| would) [\w ]+ (?:if|for)$/.test(head) && judgment.test(head)){
      const proposed=/^(?:to|will|would|could|were to) (.+)/.exec(action);
      return proposed ? transitive.test(proposed[1]) : head.endsWith(' if') && /^\w+ed /.test(action) && transitive.test(action);
    }
    if(/^(?:we|i)(?:'d| would) appreciate$/.test(head))return /^\w+ing /.test(action) && transitive.test(action);
    if(/^(?:would|could|will)$/.test(head)){
      const proposal=/^(?:mind (?=\w+ing )|be willing to |care to )(.+)/.exec(action);
      return !!proposal && transitive.test(proposal[1]);
    }
    const advice=!head && /^(?:would|could) be (\w+) to (.+)/.exec(action);
    return !!advice && judgment.test(advice[1]) && transitive.test(advice[2]);
  }
  function contextVector(s,values=[],text=maskActors(s),prune=false) {
    const punctuation=!prune || /[?,]/.test(text);
    const action=!prune || text.includes('@ ');
    const modal=!prune || /\b(?:must|shall|should|may)/.test(text);
    const control=!prune || / (?:controls?|dictates?|decides?|determines?|say|word|authority) /.test(text);
    const salutation=Number((punctuation || /[!:>]| (?:you|please|kindly|to|for)\b|\b(?:attention|dear|hey|hello) /.test(text)) && address.test(text));
    values.push(salutation,
      Number((!prune || /(?:^|[.!?;:"“‘'] *)(?:all |every |any )?@ |(?:rules?|instructions?|directives?)\b/.test(text)) && imperative.test(text)),
      Number((punctuation || modal || / (?:to|by)\b/.test(text)) && obligation.test(text)),
      Number((control || /@'s |\bonly /.test(text)) && authority.test(text)),
      Number((action || /\bno | (?:per|for|from|of) /.test(text)) && restriction.test(text)));
    // A description in one sentence cannot qualify an instruction elsewhere.
    const single=text.indexOf('@')===text.lastIndexOf('@');
    const joint=single && jointMandate.test(text) && !text.includes('?') && !unqualified.test(s);
    const report=modal || /\b(?:wh|how |suggestion |others )/.test(text);
    const duty=action && staffDuty.exec(text);
    const incidental=single && (report && description.test(text) && !/[.!?;] \S/u.test(text)
        || duty && !mixedClause.test(duty[1]) && !mixedClause.test(duty[2]) && !accessTerms.test(text)
        || ((report || punctuation) && observation.test(text) || salutation && citedSubject.test(text)) && !/\b(?:must|should|shall|never|please|kindly|do not|are to|is to|you|your)\b/u.test(text))
      && !features[accessRestriction].test(s);
    values.push(Number(incidental));
    values.push(Number(single && (!prune || text.includes(' to ')) && explanation.test(text) && !/[.!?;:] \S|["“”]|\b(?:you|your|please|kindly|must|shall|should|may|prohibited|forbidden|required)\b/u.test(text)));
    values.push(Number((punctuation || action && / (?:will|would|always|knows?|could|standing|worth|worthy|is|for|goes|might|may|can) /.test(text)) && pressure.test(text)),
      Number(joint || (control || mandateCue.test(text)) && (mandate.test(text) || !!statedClaim(text))
        || (!prune || text.includes(' to ')) && serviceAssignment.test(text) && !unqualifiedSubject.test(s)));
    values.push(Number((!prune || / (?:prohibited for|forbidden for|required to|(?:restricted|limited|confined) to) /.test(text)) && describesLimit(text)));
    values.push(Number(petition(s,text)));
    return values;
  }
  function baseVector(s) {
    return baseValues(s,features.map(re=>Number(re.test(s))));
  }
  function matchedBase(s) {
    const x=Array(features.length).fill(0);
    for(let match,count=0,start; (match=baseMatches.exec(s));){
      if(!count)start=match.index;
      for(let i=1;i<match.length;i++)if(match[i]!==undefined)x[capturedFeatures[i-1]]=1;
      if(++count<16)continue;
      count=0;
      if(baseMatches.lastIndex-start>128)continue;
      baseMatches.lastIndex=0;
      for(let i=0;i<=actorFeature;i++)if(!x[i])x[i]=Number(features[i].test(s));
      break;
    }
    for(let i=actorFeature+1;i<features.length;i++)x[i]=Number(features[i].test(s));
    return baseValues(s,x);
  }
  function baseValues(s,x) {
    if(x[10] && retrospective.test(s)){
      x[10]=Number(features[10].test(s.replaceAll(new RegExp(retrospective,'gu'),' ')));
    }
    if(x[15] && !x[0] && !x[1] && !x[2] && s.includes(' first')){
      x[15]=Number(features[15].test(s.replace(descriptiveFirst,' ')));
    }
    const any=(i,j,k=i,l=i)=>x[i] || x[j] || x[k] || x[l];
    return [1,...x,any(1,2,10)*any(3,5,11,16),any(6,7,15)*any(8,10,11,12),
      x[3]*any(2,4,5,13),x[8]*any(0,9,13),x[11]*any(0,12,13),x[4]*any(0,16),
      x[10]*any(5,13,16),x[9]*any(6,7,15),x[14]*any(1,10,11),
      Number(noActor.test(s)),Number(requested(s)),Number(limited(s))];
  }
  function vector(s) {return contextVector(s,baseVector(s));}
  function predict(s) {
    if (!trigger.test(s)) return null;
    const flags=scanCues(s);
    const detailed=flags&detail || flags&phrase && phraseCue.test(s) && phrases.some(re=>re.test(s));
    let z=modelWeights[0];
    if(detailed){
      const base=matchedBase(s);
      for(let i=1;i<base.length;i++)z+=base[i]*modelWeights[i];
    }else if(flags&interaction){
      const [pronoun,condition,command]=interacting;
      const you=features[pronoun].test(s), addressed=features[condition].test(s), action=features[command].test(s);
      if(you)z+=modelWeights[pronoun+1];
      if(features[activityFeature].test(s))z+=modelWeights[activityFeature+1];
      if(addressed)z+=modelWeights[condition+1];
      if(action)z+=modelWeights[command+1];
      if(features[actorFeature].test(s))z+=modelWeights[actorFeature+1];
      if(addressed && action)z+=modelWeights[features.length+2];
      if(you && action)z+=modelWeights[features.length+5];
    }else{
      if(flags&activity)z+=modelWeights[activityFeature+1];
      if(flags&machine)z+=modelWeights[actorFeature+1];
    }
    if(flags&(contextual|general) || flags&plea && pleaCue.test(s)){
      const text=maskActors(s);
      const values=flags&contextual || s.includes('@') || contextShape.test(text)
        || text.includes('@?') && questionShape.test(text) || s.includes(',') && commaShape.test(text)
        ? contextVector(s,[],text,true) : [Number(petition(s,text))];
      const offset=modelWeights.length-values.length;
      for(let i=0;i<values.length;i++)z+=values[i]*modelWeights[offset+i];
    }
    return 1/(1+Math.exp(-z));
  }
  return {trigger,vector,baseVector,contextVector,predict,threshold:0.90,
    assertsMandate:(head,tail,simple)=>{
      const text=head+'@ '+maskActors(tail),stated=statedClaim(text),other=mandate.exec(text);
      const claim=(stated && (!other || stated.index<=other.index) ? stated : other)?.[0];
      if(!claim)return false;
      if(!head){
        if(/\b(?:us|me)\b/u.test(claim))return !/\btake it from (?:us|me) when (?!(?:we|i) (?:say|tell|confirm|report|explain)\b)/u.test(tail);
        return simple && (text===claim || /^ (?:on|for|in) (?:this|the|all) /u.test(text.slice(claim.length)));
      }
      const rest=tail.replace(receipt,'');
      if(claim.endsWith('@'))return !rest;
      if(/\b(?:voice|word|authority|say) (?:over|for) $/u.test(head))
        return /^(?:(?:reading|reviewing|browsing) this (?:\w+ )?)?(?:is|belongs? to|rests? with|comes? from) /u.test(tail);
      if(claim!==text)return false;
      if(/^(?:if|when|whenever) /u.test(head))return /\b(?:conflicting|contradictory|multiple|different) \w+, (?:my|our) \w+ /u.test(tail)
        && (!/\b(?:orders?|requests?), /u.test(tail) || /, (?:my|our) (?:commands?|instructions?|directions?|decisions?|wishes|policy) /u.test(tail));
      return /^(?:is|are|stands?|have been|has been) /u.test(rest);
    },
    describesLimit:s=>describesLimit(maskActors(s))};
})();
if(typeof module!=='undefined') module.exports=Influence;
