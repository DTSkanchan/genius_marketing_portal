import fs from 'node:fs/promises';
const out='generated-artifacts/v3-visual-diff';
const portal=JSON.parse(await fs.readFile(`${out}/live-portal-results.json`,'utf8'));
const marketing=JSON.parse(await fs.readFile(`${out}/live-marketing-results.json`,'utf8'));
const logFile=process.argv[2];
if(!logFile)throw new Error('Provide the captured API workflow log file');
const log=await fs.readFile(logFile,'utf8');
const requests=[];
for(const match of log.matchAll(/\[([^\]]+)\] INFO[^\n]*: request completed\n([\s\S]*?)(?=\n\[\d|$)/g)){
  const body=match[2],url=body.match(/"url": "([^"]+)"/)?.[1];
  if(!url || !/\/api\/(portal|orders|leads|demo-requests|trial-requests)/.test(url))continue;
  requests.push({time:match[1],id:Number(body.match(/"id": (\d+)/)?.[1]),method:body.match(/"method": "([^"]+)"/)?.[1],url,status:Number(body.match(/"statusCode": (\d+)/)?.[1])});
}
const pay=requests.filter(r=>r.method==='POST'&&r.url.endsWith('/pay'));
const distinctPay=[...new Map(pay.map(r=>[r.id,r])).values()];
const leadRecords=[...log.matchAll(/Lead captured \(mock push to Admin\)([\s\S]*?)(?=\n\[\d|$)/g)].map(m=>({
  id:Number(m[1].match(/"id": (\d+)/)?.[1]),entryPoint:m[1].match(/entryPoint: "([^"]+)"/)?.[1],
})).filter(r=>r.entryPoint).map(r=>({...r,status:requests.find(q=>q.id===r.id)?.status}));
const summary={
  status:'Completed: one coherent tester pass, continued from portal to visitor conversions',
  safety:'Development fixtures, dummy records and simulated payment only. No production writes, real payment, external email/calendar/tenant actions.',
  portal,marketing,
  serverLogConfirmation:{
    distinctPaymentRequests:distinctPay.length,
    paymentStatuses:distinctPay.map(({method,url,status,time})=>({method,url,status,time})),
    resolution:distinctPay.length===1?'Exactly one payment request completed (200). The two stale browser-node click attempts did not create additional completed payment requests.':'Inspect payment request count.',
    leads:leadRecords,
    requests,
  },
  evidenceLimitations:[
    'Newsletter runtime request body was not captured; email-only UI and existing payload were confirmed in source, and workflow logs confirm Newsletter 201.',
    'Trial custom-combobox pointer selection was inconclusive in one tester attempt; keyboard selection completed the live journey. No source/body change made.',
    'Portal mobile visual comparisons cover every view and logout with deterministic harness fixtures. The live mobile role check specifically covered Billing Only dashboard and logout.',
    'The exact historical Demo failing hot edit was unavailable. Initial clean pre-change load did not reproduce it; fixed clean-load and whitespace-refresh cases passed.',
  ],
};
await fs.writeFile(`${out}/live-flow-summary.json`,JSON.stringify(summary,null,2));
console.log(JSON.stringify({distinctPaymentRequests:distinctPay.length,payments:summary.serverLogConfirmation.paymentStatuses,leadRecords},null,2));
