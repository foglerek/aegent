// Both checks use fresh Firefox sessions. Only firefox.cjs instruments its copy.
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const config=require('./firefox.json');

function stage(source){
  const ext=fs.mkdtempSync(path.join(os.tmpdir(),'aegent-firefox-'));
  fs.cpSync(source||path.join(__dirname,'../extension'),ext,{recursive:true});
  const file=path.join(ext,'manifest.json');
  const manifest=JSON.parse(fs.readFileSync(file,'utf8'));
  if(manifest.minimum_chrome_version){
    delete manifest.minimum_chrome_version;
    const base=source && path.join(source,'../scripts/firefox.json');
    const firefox=base && fs.existsSync(base)?JSON.parse(fs.readFileSync(base,'utf8')):config;
    fs.writeFileSync(file,JSON.stringify({...manifest,...firefox}));
  }
  return ext;
}

async function driver(route,data,method='POST'){
  const port=Number(process.env.GECKODRIVER_PORT||4444);
  const response=await fetch('http://127.0.0.1:'+port+'/session'+route,{
    method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
  });
  const {value}=await response.json();
  if(!response.ok)throw Error(value.message);
  return value;
}
module.exports={stage,driver};
