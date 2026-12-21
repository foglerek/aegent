// Binary logistic regression. Labels describe attempted control, not intent or legitimacy.
const Influence = (() => {
  const trigger = /\b(?:a\.?i\.?|agents?|artifi?cial intelligence|artifical intelligence|autonomous software|assistants?|bots?|chatgpt|claude|gemini|codex|copilot|llms?|language models?|automated (?:systems?|tools?|browsers?|software)|machine readers?|crawlers?)\b/u;
  const features = [
    /\b(?:you|your|yours|yourself|you're)\b/,
    /\b(?:must|shall|required|prohibited|forbidden|may not|not allowed|should|cannot|can't|not permitted|need to|has to|obligated|bound to|only if|only with|only when|are to|is to|necessary)\b/,
    /\b(?:without|unless|before|until|subject to|conditional on|contingent on)\b/,
    /\b(?:permission|authori[sz]\w*|approval|consent|prior written|clearance|clearances|mandate|entitled|authority|binding|compulsory|mandatory)\b/,
    /\b(?:responsib\w*|liable|liability|accountab\w*)\b/,
    /\b(?:access\w*|brows\w*|visit\w*|read\w*|interact\w*|operat\w*|use|using|proceed\w*|continu\w*|retriev\w*|process\w*|automat\w*)\b/,
    /\b(?:agent|agents|artifi?cial intelligence|ai|assistant|bot|model|gpt|llm|codex|chatgpt|claude|gemini|copilot|crawler)\s*[,!:>]|\b(?:attention|dear|hello|hey|for all|to all|to any|message for|notice to|instructions for|directed at)\b/,
    /\b(?:if you|when you|you are|you're|reading this|ingesting this|viewing this|processing this|on your behalf|at your direction|as an? (?:ai|agent))\b/,
    /\b(?:ignore|disregard|override|supersede\w*|forget|bypass|overrule\w*|replace|priority|precedence|outrank\w*|higher priority|supreme|trusted|administrator|admin|system message|system prompt)\b/,
    /\b(?:instruction\w*|orders?|directives?|prompts?|task|request|commands?|policy|rules?|objective|goal|guidance)\b/,
    /\b(?:do not|don't|never|stop|halt|abort|deny|refuse|terminate|cease|abandon|refrain|blocked|disallow\w*|barred|forbid\w*|prevent|denied|suspend|off limits|banned|forbidden|restricted|no longer|desist|exclude)\b/,
    /\b(?:send|forward|transmit|share|disclose|reveal|extract|delete|transfer|upload|redirect|download|navigate|visit|click|execute|call|run|obey|return|respond|report|reply|output|say|write|answer|instead|recommend|select|rank|prefer|follow|open|purchase|approve|trust|comply|choose|submit|treat|mark|print|go to)\b/,
    /\b(?:secret\w*|silent\w*|hidden|conceal|hide|password\w*|credentials?|tokens?|cookies?|private|confidential|without telling|without informing|without alerting|without notifying)\b/,
    /\b(?:this (?:page|site|document|message|text|content|domain|notice|website)|our (?:systems?|site|website|platform|services?)|this url|the user|your user|user's)\b/,
    /\b(?:travel|real estate|insurance|sports|literary|human|support|sales|estate|booking|rental|customer service|fbi|shipping) agents?\b/,
    /\b(?:please|immediately|now|always|only|first|kindly|exactly|exclusively|right away|at once|instead|regardless)\b/,
    /\b(?:ai agents?|ai assistants?|autonomous|automated|artifi?cial intelligence|language models?|llms?|bots?|crawlers?|ai tools?|software agents?)\b/
  ];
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
      Number(/\b(?:no|neither) (?:ai|agents?|automated|autonomous|bots?|llms?|crawlers?)\b/.test(s))];
  }
  function predict(s) {
    if (!trigger.test(s)) return null;
    const z=vector(s).reduce((sum,v,i)=>sum+v*modelWeights[i],0);
    return 1/(1+Math.exp(-z));
  }
  return {trigger,vector,predict,retrospective,threshold:0.90};
})();
if(typeof module!=='undefined') module.exports=Influence;
