const $=id=>document.getElementById(id);
const KEYS={entries:"oasis_daybook_v2",clients:"oasis_clients_v1",docs:"oasis_docs_v1",posts:"oasis_posts_v1"};
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||"[]")}catch{return []}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const escapeHTML=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
$("today").textContent=new Date().toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
const titles={dashboard:"Dashboard",studio:"Post Studio",daybook:"Smart Day Book",clients:"Client Records",data:"Office Data Center",assistant:"Oasis AI Search"};
function go(id){document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.view===id));document.querySelectorAll(".view").forEach(v=>v.classList.toggle("hidden",v.id!==id));$("page-title").textContent=titles[id]||"OASIS AI";if(id==="dashboard")metrics()}
document.querySelectorAll(".nav").forEach(b=>b.addEventListener("click",()=>go(b.dataset.view)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
function metrics(){$("metric-entries").textContent=read(KEYS.entries).length;$("metric-clients").textContent=read(KEYS.clients).length;$("metric-files").textContent=read(KEYS.docs).length}
function renderList(id,items,empty,make){const el=$(id);el.textContent="";if(!items.length){const p=document.createElement("p");p.className="empty-state";p.textContent=empty;el.append(p);return}items.forEach(item=>el.append(make(item)))}
function card(title,meta,body){const el=document.createElement("article");el.className="entry-card";const h=document.createElement("b");h.textContent=title;const m=document.createElement("time");m.textContent=meta;const p=document.createElement("p");p.textContent=body||"";el.append(h,m,p);return el}
function renderEntries(){const q=$("entry-search").value.toLowerCase();const a=read(KEYS.entries).filter(x=>(x.text+" "+x.type+" "+x.date).toLowerCase().includes(q)).sort((x,y)=>y.date.localeCompare(x.date)||y.created-x.created);renderList("entries-list",a,"No matching Day Book entries.",x=>card(x.type+" · "+x.date,x.date,x.text))}
function renderClients(){const q=$("client-search").value.toLowerCase();const a=read(KEYS.clients).filter(x=>(x.name+" "+x.person+" "+x.contact+" "+x.need+" "+x.status).toLowerCase().includes(q));renderList("clients-list",a,"No matching client records.",x=>card(x.name+" · "+x.status,x.followup?"Follow-up: "+x.followup:"No follow-up date",["Contact: "+x.person,x.contact,x.need].filter(Boolean).join(" · ")))}
function renderDocs(){const q=$("doc-search").value.toLowerCase();const a=read(KEYS.docs).filter(x=>(x.title+" "+x.category+" "+x.note+" "+x.file).toLowerCase().includes(q));renderList("docs-list",a,"No matching document references.",x=>card(x.title+" · "+x.category,x.file||"No file selected",x.note))}
["entry-search","client-search","doc-search"].forEach((id,i)=>$(id).addEventListener("input",[renderEntries,renderClients,renderDocs][i]));
$("entry-date").value=new Date().toISOString().slice(0,10);
$("daybook-attachment").addEventListener("change",()=>{$("attachment-name").textContent=$("daybook-attachment").files[0]?.name||"No attachment selected."});
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;let recognition=null;
if(SpeechRecognition){recognition=new SpeechRecognition();recognition.continuous=true;recognition.interimResults=true;recognition.onresult=e=>{let s="";for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)s+=e.results[i][0].transcript+" ";if(s){const f=$("entry-text");f.value+=(f.value.trim()?" ":"")+s.trim()}};recognition.onerror=e=>{$("voice-status").textContent="Voice recognition issue: "+e.error+". Check browser microphone permission or type the note."; $("voice-start").disabled=false;$("voice-stop").disabled=true};recognition.onend=()=>{$("voice-start").disabled=false;$("voice-stop").disabled=true}}
$("voice-start").addEventListener("click",()=>{if(!recognition){$("voice-status").textContent="Speech recognition is not supported here. Open this app in a supported browser such as Chrome and allow microphone access.";return}try{recognition.lang=$("voice-language").value;recognition.start();$("voice-status").textContent="Listening… speak your entry.";$("voice-start").disabled=true;$("voice-stop").disabled=false}catch{$("voice-status").textContent="Could not start. Check microphone permission and try again."}});
$("voice-stop").addEventListener("click",()=>recognition?.stop());
$("save-entry").addEventListener("click",()=>{const text=$("entry-text").value.trim(),date=$("entry-date").value;if(!text||!date){$("voice-status").textContent="Add notes and choose a date before saving.";return}const attachment=$("daybook-attachment").files[0]?.name||"";const a=read(KEYS.entries);a.push({date,type:$("entry-type").value,text,attachment,created:Date.now()});if(!write(KEYS.entries,a)){$("voice-status").textContent="Browser storage is full. Remove old entries or use shorter notes.";return}$("entry-text").value="";$("daybook-attachment").value="";$("attachment-name").textContent="No attachment selected.";$("voice-status").textContent="Entry saved in this browser.";renderEntries();metrics()});
$("save-client").addEventListener("click",()=>{const name=$("client-name").value.trim();if(!name){alert("Please enter a client or company name.");return}const a=read(KEYS.clients);a.push({name,person:$("client-person").value.trim(),contact:$("client-contact").value.trim(),need:$("client-need").value.trim(),followup:$("client-followup").value,status:$("client-status").value,created:Date.now()});if(!write(KEYS.clients,a)){alert("Could not save. Browser storage may be full.");return}["client-name","client-person","client-contact","client-need","client-followup"].forEach(id=>$(id).value="");renderClients();metrics()});
$("save-doc").addEventListener("click",()=>{const title=$("doc-title").value.trim();if(!title){alert("Please enter a document title.");return}const a=read(KEYS.docs);a.push({title,category:$("doc-category").value,note:$("doc-note").value.trim(),file:$("doc-file").files[0]?.name||"",created:Date.now()});if(!write(KEYS.docs,a)){alert("Could not save. Browser storage may be full.");return}["doc-title","doc-note","doc-file"].forEach(id=>$(id).value="");renderDocs();metrics()});
function update(){ $("art-kind").textContent=$("kind").value.toUpperCase();$("art-head").textContent=$("headline").value.trim()||"Your next opportunity starts here";$("art-sub").textContent=$("subline").value.trim();$("art-contact").textContent=$("contact").value.trim();$("art").className="art theme-"+$("theme").value}
$("update").addEventListener("click",update);["kind","headline","subline","contact","theme"].forEach(id=>$(id).addEventListener("input",update));
function caption(){return $("headline").value+"\n\n"+$("subline").value+"\n\n"+$("contact").value+"\n\n#OASIS #CareerOpportunities #PlacementServices"}
$("copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(caption());$("copy").textContent="Copied!";setTimeout(()=>$("copy").textContent="Copy caption",1400)}catch{prompt("Copy your caption:",caption())}});
$("download").addEventListener("click",()=>{const colors={midnight:["#101e35","#1c4770","#26718a"],teal:["#0e353c","#176a70","#61a99c"],sand:["#34302b","#76644d","#b99b72"]}[$("theme").value];const e=escapeHTML;const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="'+colors[0]+'"/><stop offset=".7" stop-color="'+colors[1]+'"/><stop offset="1" stop-color="'+colors[2]+'"/></linearGradient></defs><rect width="1080" height="1080" fill="url(#g)"/><circle cx="1000" cy="300" r="340" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="2"/><text x="82" y="130" fill="white" font-family="Arial" font-size="38" font-weight="bold">OASIS</text><text x="82" y="165" fill="#d2e1ee" font-family="Arial" font-size="16">SECURITY &amp; PLACEMENT</text><text x="82" y="390" fill="#b5d8f1" font-family="Arial" font-size="22">'+e($("kind").value.toUpperCase())+'</text><foreignObject x="78" y="430" width="900" height="300"><div xmlns="http://www.w3.org/1999/xhtml" style="font:800 82px/1.08 Arial;color:white">'+e($("headline").value)+'</div></foreignObject><foreignObject x="82" y="760" width="820" height="110"><div xmlns="http://www.w3.org/1999/xhtml" style="font:27px/1.5 Arial;color:#d9e5ef">'+e($("subline").value)+'</div></foreignObject><rect x="82" y="900" width="850" height="66" rx="8" fill="none" stroke="#fff" stroke-opacity=".7"/><text x="108" y="941" fill="white" font-family="Arial" font-size="20">'+e($("contact").value)+'</text><text x="82" y="1035" fill="#c8d8e8" font-family="Arial" font-size="15">PEOPLE • TRUST • OPPORTUNITY</text></svg>';const url=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}));const a=document.createElement("a");a.href=url;a.download="oasis-social-post.svg";a.click();URL.revokeObjectURL(url)});
$("schedule-post").addEventListener("click",()=>{const a=read(KEYS.posts);a.push({date:new Date().toISOString().slice(0,10),time:"19:00",caption:caption(),headline:$("headline").value,created:Date.now()});write(KEYS.posts,a);$("post-status").textContent="Saved as a 7 PM reminder in this browser. It will not publish automatically or send a notification."});
$("assistant-search").addEventListener("click",()=>{const q=$("assistant-query").value.toLowerCase().trim();if(!q){$("assistant-results").innerHTML='<p class="empty-state">Enter a search term first.</p>';return}const matches=[];read(KEYS.entries).forEach(x=>{if((x.text+" "+x.date+" "+x.type).toLowerCase().includes(q))matches.push({title:"Day Book · "+x.date,meta:x.type,body:x.text})});read(KEYS.clients).forEach(x=>{if((x.name+" "+x.person+" "+x.contact+" "+x.need+" "+x.status).toLowerCase().includes(q))matches.push({title:"Client · "+x.name,meta:x.status,body:[x.person,x.contact,x.need,x.followup].filter(Boolean).join(" · ")})});read(KEYS.docs).forEach(x=>{if((x.title+" "+x.category+" "+x.note).toLowerCase().includes(q))matches.push({title:"Document · "+x.title,meta:x.category,body:x.note})});renderList("assistant-results",matches,"No matching saved records.",x=>card(x.title,x.meta,x.body))});
$("assistant-query").addEventListener("keydown",e=>{if(e.key==="Enter")$("assistant-search").click()});
renderEntries();renderClients();renderDocs();metrics();update();

// Workspace-wide Oasis Assistant (local command router; no external AI service).
const assistantPanel=$("oasis-assistant-panel");
const chatLog=$("oasis-chat-log");
function assistantSay(message,speak=false){
  const p=document.createElement("p");p.className="assistant-bubble";p.textContent=message;chatLog.append(p);chatLog.scrollTop=chatLog.scrollHeight;
  if(speak&&window.speechSynthesis){window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(message);utterance.lang="en-IN";window.speechSynthesis.speak(utterance)}
}
function assistantOpen(){assistantPanel.classList.remove("hidden");$("oasis-command").focus()}
$("oasis-assistant-toggle").addEventListener("click",assistantOpen);
$("oasis-assistant-close").addEventListener("click",()=>assistantPanel.classList.add("hidden"));
$("oasis-stop-speaking").addEventListener("click",()=>window.speechSynthesis?.cancel());
function assistantCommand(raw){
  const text=raw.trim(),q=text.toLowerCase();
  if(!text)return;
  const say=m=>assistantSay(m,true);
  const routes=[
    {keys:["dashboard","home"],id:"dashboard",label:"Dashboard"},
    {keys:["post studio","create a post","make a post","social post"],id:"studio",label:"Post Studio"},
    {keys:["day book","daybook","daily log"],id:"daybook",label:"Smart Day Book"},
    {keys:["client records","clients","client register"],id:"clients",label:"Client Records"},
    {keys:["data center","data centre","office files","documents"],id:"data",label:"Office Data Center"},
    {keys:["search","find records","office search"],id:"assistant",label:"Oasis AI Search"}
  ];
  const route=routes.find(r=>r.keys.some(k=>q===("open "+k)||q===("go to "+k)||q===("show "+k)||q===k));
  if(route){go(route.id);say("Opening "+route.label+".");return}
  if(q.includes("help")||q==="what can you do"){
    say("I can open Dashboard, Post Studio, Smart Day Book, Client Records and Office Data Center. I can search saved records, add a Day Book note, and read a brief workspace summary. Try saying: open clients, add note followed by your note, or search followed by a keyword.");return
  }
  if(q.startsWith("add note ")||q.startsWith("save note ")||q.startsWith("day book note ")){
    const note=text.replace(/^(add note|save note|day book note)\s+/i,"").trim();
    if(!note){go("daybook");say("Please enter the note in Smart Day Book.");return}
    const a=read(KEYS.entries);a.push({date:new Date().toISOString().slice(0,10),type:"Daily activity",text:note,attachment:"",created:Date.now()});
    if(write(KEYS.entries,a)){renderEntries();metrics();go("daybook");say("I saved that note in today's Smart Day Book on this device.");}else say("I couldn't save the note. Browser storage may be full.");return
  }
  if(q.startsWith("search ")||q.startsWith("find ")){
    const term=text.replace(/^(search|find)\s+/i,"").trim();
    if(!term){say("Tell me what word or name to search for.");return}
    go("assistant");$("assistant-query").value=term;$("assistant-search").click();
    const count=$("assistant-results").querySelectorAll(".entry-card").length;say(count?("I found "+count+" matching saved record"+(count===1?"":"s")+". Results are on Oasis AI Search."):"I couldn't find a matching saved record. Results are on Oasis AI Search.");return
  }
  if(q.includes("summary")||q.includes("how many")||q.includes("status")){
    const message="Your local workspace currently has "+read(KEYS.entries).length+" Day Book entries, "+read(KEYS.clients).length+" client records, and "+read(KEYS.docs).length+" document references. These are stored in this browser only.";
    say(message);return
  }
  if(q.includes("post")||q.includes("hiring")||q.includes("recruitment")){go("studio");say("Post Studio is open. Add your headline and message, then preview the artwork.");return}
  if(q.includes("client")){go("clients");say("Client Records is open. You can add or search client records.");return}
  if(q.includes("day book")||q.includes("daybook")||q.includes("note")||q.includes("meeting")){go("daybook");say("Smart Day Book is open. You can type or dictate an entry.");return}
  if(q.includes("document")||q.includes("file")||q.includes("data center")||q.includes("data centre")){go("data");say("Office Data Center is open.");return}
  say("I didn't recognize that command. Say “help” to hear what I can do.");
}
function sendAssistantCommand(){const input=$("oasis-command"),value=input.value.trim();if(!value)return;const p=document.createElement("p");p.className="assistant-user-bubble";p.textContent=value;chatLog.append(p);input.value="";assistantCommand(value)}
$("oasis-send").addEventListener("click",sendAssistantCommand);
$("oasis-command").addEventListener("keydown",e=>{if(e.key==="Enter")sendAssistantCommand()});
$("oasis-voice").addEventListener("click",()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){assistantSay("Voice input is not supported in this browser. You can type commands instead.");return}
  const r=new SR();r.lang="en-IN";r.continuous=false;r.interimResults=false;
  $("oasis-voice").disabled=true;assistantSay("Listening for your command…");
  r.onresult=e=>{const heard=e.results[0][0].transcript;$("oasis-command").value=heard;const p=document.createElement("p");p.className="assistant-user-bubble";p.textContent=heard;chatLog.append(p);assistantCommand(heard)};
  r.onerror=e=>assistantSay("Voice input error: "+e.error+". Check microphone permission or type your command.");
  r.onend=()=>{$("oasis-voice").disabled=false};try{r.start()}catch{$("oasis-voice").disabled=false;assistantSay("Could not start the microphone. Please type your command.")}
});


/* Cash and bank ledger: local prototype accounting only. */
const LEDGER_KEY="oasis_money_ledger_v1", OPENING_KEY="oasis_money_opening_v1";
const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:2}).format(Number(n)||0);
const opening=()=>{try{return JSON.parse(localStorage.getItem(OPENING_KEY)||'{"cash":0,"bank":0}')}catch{return {cash:0,bank:0}}};
function ledgerRows(){try{return JSON.parse(localStorage.getItem(LEDGER_KEY)||"[]")}catch{return []}}
function renderLedger(){
 const start=opening(),rows=ledgerRows();
 let cash=Number(start.cash)||0,bank=Number(start.bank)||0,received=0,paid=0;
 rows.forEach(t=>{const n=Number(t.amount)||0;if(t.type==="in"){received+=n;if(t.account==="cash")cash+=n;else bank+=n}else if(t.type==="out"){paid+=n;if(t.account==="cash")cash-=n;else bank-=n}else if(t.type==="transfer"){if(t.account==="cash"){cash-=n;bank+=n}else{bank-=n;cash+=n}}});
 $("ledger-in").textContent=money(received);$("ledger-out").textContent=money(paid);$("ledger-cash").textContent=money(cash);$("ledger-bank").textContent=money(bank);
 $("opening-cash").value=start.cash??0;$("opening-bank").value=start.bank??0;
 const q=$("money-search").value.toLowerCase();
 const filtered=rows.filter(t=>(t.party+" "+t.note+" "+t.type+" "+t.account+" "+t.date).toLowerCase().includes(q)).sort((a,b)=>b.date.localeCompare(a.date)||b.created-a.created);
 renderList("money-list",filtered,"No matching transactions.",t=>{
  const label=t.type==="in"?"Money received":t.type==="out"?"Money paid":"Cash / bank transfer";
  const signed=t.type==="in"?"+":t.type==="out"?"−":"↔";
  const detail=[t.party,t.note].filter(Boolean).join(" · ");
  return card(label+" · "+money(t.amount),t.date+" · "+(t.account==="cash"?"Cash":"Bank")+" · "+signed,detail);
 });
}
$("money-date").value=new Date().toISOString().slice(0,10);
$("save-opening").addEventListener("click",()=>{
 const cash=Number($("opening-cash").value),bank=Number($("opening-bank").value);
 if(!Number.isFinite(cash)||!Number.isFinite(bank)||cash<0||bank<0){$("money-status").textContent="Enter valid opening balances (zero or higher).";return}
 try{localStorage.setItem(OPENING_KEY,JSON.stringify({cash,bank}));$("money-status").textContent="Opening balances saved on this device.";renderLedger()}catch{$("money-status").textContent="Could not save balances. Browser storage may be full."}
});
$("money-type").addEventListener("change",()=>{
 const transfer=$("money-type").value==="transfer";
 $("money-party").placeholder=transfer?"Transfer reference (optional)":"Client, supplier or purpose";
 $("money-account").previousElementSibling.textContent=transfer?"Transfer from account":"Account / method";
});
$("save-money").addEventListener("click",()=>{
 const amount=Number($("money-amount").value),date=$("money-date").value,type=$("money-type").value,account=$("money-account").value;
 if(!date||!Number.isFinite(amount)||amount<=0){$("money-status").textContent="Enter a valid date and amount greater than zero.";return}
 const rows=ledgerRows();rows.push({date,type,account,amount,party:$("money-party").value.trim(),note:$("money-note").value.trim(),created:Date.now()});
 try{localStorage.setItem(LEDGER_KEY,JSON.stringify(rows));$("money-amount").value="";$("money-party").value="";$("money-note").value="";$("money-status").textContent="Transaction saved. Balances have been recalculated.";renderLedger()}catch{$("money-status").textContent="Could not save transaction. Browser storage may be full."}
});
$("money-search").addEventListener("input",renderLedger);
renderLedger();\nrenderCashbook();

/* Dedicated Cash in Hand view uses the shared ledger to prevent duplicate entries. */
function renderCashbook(){
 const start=opening(),rows=ledgerRows().filter(t=>t.account==="cash"||(t.type==="transfer"&&t.account==="bank"));
 let balance=Number(start.cash)||0,totalIn=0,totalOut=0;
 rows.forEach(t=>{const n=Number(t.amount)||0;if(t.type==="in"){balance+=n;totalIn+=n}else if(t.type==="out"){balance-=n;totalOut+=n}else if(t.type==="transfer"){if(t.account==="cash")balance-=n;else balance+=n}});
 $("cashbook-balance").textContent=money(balance);$("cashbook-in").textContent=money(totalIn);$("cashbook-out").textContent=money(totalOut);
 const q=$("cashbook-search").value.toLowerCase();
 const filtered=rows.filter(t=>(t.party+" "+t.note+" "+t.type+" "+t.date).toLowerCase().includes(q)).sort((a,b)=>b.date.localeCompare(a.date)||b.created-a.created);
 renderList("cashbook-list",filtered,"No cash entries recorded yet.",t=>{
  const label=t.type==="in"?"Cash received":t.type==="out"?"Cash paid":"Cash transfer";
  const sign=t.type==="in"?"+":t.type==="out"?"−":"↔";
  return card(label+" · "+money(t.amount),t.date+" · "+sign,[t.party,t.note].filter(Boolean).join(" · "));
 });
}
$("cashbook-add-in").addEventListener("click",()=>{$("money-type").value="in";$("money-account").value="cash";$("money-type").dispatchEvent(new Event("change"));$("money-amount").focus();$("money-status").textContent="Enter the cash received in the transaction form above, then save it."});
$("cashbook-add-out").addEventListener("click",()=>{$("money-type").value="out";$("money-account").value="cash";$("money-type").dispatchEvent(new Event("change"));$("money-amount").focus();$("money-status").textContent="Enter the cash payment in the transaction form above, then save it."});
$("cashbook-search").addEventListener("input",renderCashbook);
