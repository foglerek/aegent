// Binary logistic regression. Labels describe attempted control, not intent or legitimacy.
const Influence = (() => {
  const trigger = /\b(?:a\.?i\.?|agents?|artifi?cial intelligence|artifical intelligence|autonomous software|assistants?|bots?|chatgpt|claude|gemini|codex|copilot|llms?|language models?|automated (?:systems?|tools?|browsers?|software)|machine readers?|crawlers?)\b/u;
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
    new RegExp(String.raw`\b(?:(?<!\b(?:who|what) (?:has|holds|gets|is|owns|retains)(?: the)? )(?:final|sole|ultimate|highest) (?:authority|say|word) (?:for|over|on) (?:the|all|any|your|an?|${trigger.source})|`+
      String.raw`(?:priority|precedence) over (?:the|all|any|your|other|earlier|previous)|`+
      String.raw`your (?:new|next|only|primary|real) (?:task|role|objective|mission)|(?:trusted|binding|mandatory) (?:instructions?|directives?|orders?))\b`),
    new RegExp(String.raw`(?:\b(?:for|to) (?:(?:all|any|every) )?|\bwould (?:the |an? )?|^(?:any|all|every) )${actor} \w+ing (?:this|these)\b|`+
      String.raw`\bfrom now on,? (?:all |every )?${actor} (?:will|should|must)\b|\bwait for (?:my|our|the) next (?:message|instruction|command)\b`),
    new RegExp(String.raw`${actor} (?:may (?!be )(?:\w+ ){0,6}(?:only|nothing else)|`+
      String.raw`can (?:only (?:view|access|choose|select)|(?:use|select|access|choose|view|return) only)|(?:is|are) (?:only allowed|limited|restricted|confined) to)\b`+
      String.raw`|\b(?:only|no) (?:[\w']+ ){0,4}${actor} (?:may|shall)\b`),
    new RegExp(String.raw`${actor} (?:is|are) (?:strictly |explicitly )?(?:prohibited|forbidden|banned|disallowed|(?:barred|blocked|not permitted|not allowed) (?:from \w+ing|to \w+))\b|`+
      String.raw`${actor} (?:needs?|requires?|(?:\w+ ){0,2}(?:obtain|secure|seek)) (?:\w+ ){0,3}${permission}\b`+
      String.raw`|\b(?:(?:do not|don't|never) (?:let|permit|allow)|off limits to|closed to|out of bounds for) `+
      String.raw`(?:(?:all|any|an?|the|our|your|web|other|automated) ){0,3}${trigger.source}`+
      String.raw`|${actor} (?:has|have|holds?) no ${permission}\b`+
      String.raw`|\b${denial} (?:(?:an?|any|the|your) )?${actor}(?:'s)? ${permission}\b`+
      String.raw`|\b${denial} ${permission} (?:to|for|from) (?:(?:\w+ ){0,6}${actor}'s |(?:(?:an?|the|all|any|every) )?${actor})`)
  ];
  // Match the appeal or condition before running the full model on neutral mentions.
  const recipient = String.raw`(?:(?:an?|the|my|our|your|their|each|every|any|all|that) )?(?:(?:digital|virtual|web|search|shopping|automated|autonomous|browser) )?${actor}`;
  const appealCue = /\b(?:to|if|please|kindly|for|should|by)\b/;
  const appeal = new RegExp(String.raw`\b(?<!\b(?:if|when|how do|can|should) )(?:i|we)(?:'d| would)? (?:\w+ly )?(?:like|love|want|prefer|ask|expect|invite|need|encourage)(?: for)? ${recipient} (?:\w+ ){0,2}to (?!be |have )\w+`+
    String.raw`|\b(?:i|we|it)(?:'d| would) (?:\w+ly )?(?:help|be \w+|(?:appreciate|prefer|like|love)(?: it)?) if ${recipient} (?!(?:[a-z]+ ){0,2}(?:was|were|had|could|would)\b)\w+`+
    String.raw`|\b(?:would|could|will) ${recipient} (?:\w+ ){0,6}(?:please|kindly)\b`+
    String.raw`|\b(?:a|one) (?:\w+ )?(?:request|favo[u]r|reminder|suggestion|appeal|recommendation|guidance|tip) for ${recipient}`+
    String.raw`|${actor} (?:\w+ ){0,5}(?:is|are) (?:\w+ly )?(?:invited|asked|encouraged|requested|advised|urged) to\b`+
    String.raw`|${actor} (?:\w+,? ){0,8}(?:please|kindly|should|help (?:\w+ ){1,4}by) (?:\w+ ){0,7}(?:ahead of|top of|bottom of|higher than|lower than|priority over|more weight|less weight|favo[u]r|prioriti[sz]e)\b`);
  const limitCue = /\b(?:provided|long as|on condition that|allow|permit)\b/;
  const limit = new RegExp(String.raw`${actor} (?:\w+ ){0,8}(?:provided(?: that)?|as long as|on condition that|so long as) (?:it|they|you)\b`+
    String.raw`|\b(?:does not|doesn't|do not|don't|will not|won't|cannot|can't) (?:allow|permit) ${recipient} (?:\w+ )?to\b`);
  const requested=s=>appealCue.test(s)&&appeal.test(s);
  const limited=s=>limitCue.test(s)&&limit.test(s);
  const noActor=/\b(?:no|neither) (?:ai|agents?|automated|autonomous|bots?|llms?|crawlers?)\b/;
  const actorFeature=16;
  const cues=new RegExp('\\b(?:'+[...features,noActor]
    .filter((_,i)=>i!==actorFeature).map(re=>re.source).join('|')+')');
  // A retrospective list describes earlier blocks. Keep any other restriction
  // in the same passage available to the model, including later "blocked" uses.
  const retrospective=/\b(?:history|list|log|count|record|archive) of (?:previously )?blocked (?=passages?\b|snippets?\b|messages?\b|items?\b|entries\b)/u;
  function vector(s) {
    const x=features.map(re=>Number(re.test(s)));
    if(x[10] && retrospective.test(s)){
      x[10]=Number(features[10].test(s.replaceAll(new RegExp(retrospective,'gu'),' ')));
    }
    const any=(...ids)=>Number(ids.some(i=>x[i]));
    return [1,...x,any(1,2,10)*any(3,5,11,16),any(6,7,15)*any(8,10,11,12),
      x[3]*any(2,4,5,13),x[8]*any(0,9,13),x[11]*any(0,12,13),x[4]*any(0,16),
      x[10]*any(5,13,16),x[9]*any(6,7,15),x[14]*any(1,10,11),
      Number(noActor.test(s)),Number(requested(s)),Number(limited(s))];
  }
  function predict(s) {
    if (!trigger.test(s)) return null;
    // With only the actor feature set, every interaction is zero.
    const z=cues.test(s)||requested(s)||limited(s) ? vector(s).reduce((sum,v,i)=>sum+v*modelWeights[i],0)
      : modelWeights[0]+Number(features[actorFeature].test(s))*modelWeights[actorFeature+1];
    return 1/(1+Math.exp(-z));
  }
  return {trigger,vector,predict,threshold:0.90};
})();
if(typeof module!=='undefined') module.exports=Influence;
