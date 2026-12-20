"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
let pass=0,fail=0;function ok(c,n){if(c){pass++;console.log("✓",n)}else{fail++;console.log("✗",n)}}
// extract core script
const m=html.match(/<script>([\s\S]*)<\/script>/);ok(!!m,"script extracted");
const sandbox={module:{exports:{}},console};vm.createContext(sandbox);vm.runInContext(m[1],sandbox);
const C=sandbox.module.exports;
ok(C.APP_VERSION==="1.0.0","version 1.0.0");
ok(fs.readFileSync(path.join(root,"VERSION"),"utf8").trim()==="1.0.0","VERSION file");
ok(JSON.parse(fs.readFileSync(path.join(root,"version.json"),"utf8")).version==="1.0.0","version.json");
ok(fs.existsSync(path.join(root,"icon.svg")),"icon.svg exists");
ok(fs.existsSync(path.join(root,"manifest.webmanifest")),"manifest exists");
ok(fs.existsSync(path.join(root,"sw.js")),"service worker exists");
ok(fs.existsSync(path.join(root,".github/workflows/ci.yml")),"CI workflow exists");
// i18n completeness
const langs=Object.keys(C.I18N);ok(langs.length===3,"3 languages");
const base=Object.keys(C.I18N["zh-Hant"]);
langs.forEach(l=>ok(base.every(k=>C.I18N[l][k]),`i18n complete ${l} (${base.length} keys)`));
// csv
ok(C.csvEscape('a"b')==='"a""b"',"csv quote escape");
ok(C.toCSV([["a","b,c"]])==='a,"b,c"',"csv row");
// filter
const cases=[{id:"1",alias:"阿珍 C-001",needs:"送飯",district:"深水埗",worker:"陳",status:"active",risk:"high",category:"elderly"},
{id:"2",alias:"小明 C-002",needs:"功課",district:"屯門",worker:"李",status:"closed",risk:"low",category:"family"}];
ok(C.filterCases(cases,{text:"阿珍"}).length===1,"filter text");
ok(C.filterCases(cases,{status:"active"}).length===1,"filter status");
ok(C.filterCases(cases,{risk:"high",category:"elderly"}).length===1,"filter risk+category");
ok(C.filterCases(cases,{district:"屯門"}).length===1,"filter district");
ok(C.filterCases(cases,{}).length===2,"filter empty");
// stats + analysis
const state={cases,visits:[{id:"v1",caseId:"1",date:"2026-12-20",status:"scheduled"}],
todos:[{id:"t1",caseId:"1",title:"x",due:"2026-12-01",done:false}],
fundings:[{id:"f1",caseId:"2",program:"p",amount:1,stage:"submitted",deadline:"2026-12-22"}],
referrals:[{id:"r1",caseId:"1",toOrg:"o",date:"2026-11-01",status:"sent"}]};
const s=C.stats(state,"2026-12-19");
ok(s.activeCases===1&&s.overdueTodos===1&&s.visitsWeek===1&&s.fundingDue===1&&s.highRisk===1&&s.waitingReferral===1,"stats correct");
const an=C.localAnalysis(state,"2026-12-19");
ok(an.some(a=>a.code==="overdueTodos"),"analysis overdue");
ok(an.some(a=>a.code==="highRiskNoVisit"),"analysis high-risk no visit");
ok(an.some(a=>a.code==="referralWaitingLong"),"analysis referral waiting");
const anon=C.anonAggregate(state,"2026-12-19");
ok(!JSON.stringify(anon).includes("阿珍"),"anon aggregate has no alias");
ok(anon.totalCases===2,"anon total");
// version compare
ok(C.compareVersion("1.1.0","1.0.0")>0&&C.compareVersion("1.0.0","1.0.0")===0&&C.compareVersion("0.9.9","1.0.0")<0,"compareVersion");
// secrets stripping
const stripped=C.stripSecrets({settings:{pinHash:"x",lang:"en"},agents:[{apiKey:"k"}],cases:[{alias:"a",apiKey:"k2"}]});
ok(!JSON.stringify(stripped).includes("pinHash")&&!JSON.stringify(stripped).includes("apiKey")&&stripped.cases[0].alias==="a","stripSecrets");
// pin + role + validate
ok(C.hashPin("1234")===C.hashPin("1234")&&C.hashPin("1234")!==C.hashPin("9999"),"hashPin deterministic");
ok(C.canEdit("volunteer")===false&&C.canEdit("worker")===true,"volunteer read-only");
ok(C.validateCase({alias:" x "})&&!C.validateCase({alias:" "}),"validateCase");
// agents presets
ok(C.AGENT_PRESETS.filter(p=>p.local).length>=5,"5 local agent presets");
ok(C.AGENT_PRESETS[0].free===true,"free/local first");
// html feature checks
["localStorage","version.json","updateLater","updateSkip","speechSynthesis","serviceWorker","altKey","prefers-reduced-motion","contrast","reduce-motion","font-l","aria-current","skip"].forEach(k=>ok(html.includes(k),`html has ${k}`));
ok(!/adsbygoogle|googletagmanager|google-analytics|facebook\.net\/.*fbevents/i.test(html),"no ad/tracker code");
ok(!/sk-[A-Za-z0-9]{20,}/.test(html),"no embedded API key");
ok(html.includes("永不賣廣告"),"never-ads stated");
ok(html.includes("伴行個案通")&&html.includes("守護跟進台")&&html.includes("社福同行簿"),"3 name candidates");
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
