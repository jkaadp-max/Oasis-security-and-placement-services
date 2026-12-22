const $=id=>document.getElementById(id);
const KEYS={entries:"oasis_daybook_v2",clients:"oasis_clients_v1",docs:"oasis_docs_v1",posts:"oasis_posts_v1",forms:"oasis_forms_v1"};
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||"[]")}catch{return []}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const escapeHTML=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
$("today").textContent=new Date().toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
const titles={dashboard:"Dashboard",studio:"Post Studio",daybook:"Smart Day Book",mess:"OASIS Mess",clients:"Client Records",workers:"Worker Records",vendors:"Vendor & Group Records",bills:"Bills & Invoices",data:"Office Data Center",assistant:"Oasis AI Search",scan:"Scan & Upload",forms:"OASIS Forms"};
function go(id){document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.view===id));document.querySelectorAll(".view").forEach(v=>v.classList.toggle("hidden",v.id!==id));$("page-title").textContent=titles[id]||"OASIS AI";if(id==="dashboard")metrics()}
document.querySelectorAll(".nav").forEach(b=>b.addEventListener("click",()=>go(b.dataset.view)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
function metrics(){$("metric-entries").textContent=read(KEYS.entries).length;$("metric-clients").textContent=read(KEYS.clients).length;$("metric-files").textContent=read(KEYS.docs).length}
function renderList(id,items,empty,make){const el=$(id);el.textContent="";if(!items.length){const p=document.createElement("p");p.className="empty-state";p.textContent=empty;el.append(p);return}items.forEach(item=>el.append(make(item)))}
function card(title,meta,body){const el=document.createElement("article");el.className="entry-card";const h=document.createElement("b");h.textContent=title;const m=document.createElement("time");m.textContent=meta;const p=document.createElement("p");p.textContent=body||"";el.append(h,m,p);return el}

// OASIS Mess: independent income and expense register.
const MESS_KEY="oasis_mess_ledger_v1";
const messMoney=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:2}).format(Number(n)||0);
function renderMess(){
 const rows=read(MESS_KEY).sort((a,b)=>b.date.localeCompare(a.date)||b.created-a.created);
 const income=rows.filter(x=>x.type==="income").reduce((s,x)=>s+(Number(x.amount)||0),0);
 const expense=rows.filter(x=>x.type==="expense").reduce((s,x)=>s+(Number(x.amount)||0),0);
 const cashIncome=rows.filter(x=>x.type==="income"&&x.method==="Cash").reduce((s,x)=>s+(Number(x.amount)||0),0);
 const cashExpense=rows.filter(x=>x.type==="expense"&&x.method==="Cash").reduce((s,x)=>s+(Number(x.amount)||0),0);
 $("mess-income-total").textContent=messMoney(income);
 $("mess-expense-total").textContent=messMoney(expense);
 $("mess-balance-total").textContent=messMoney(income-expense);
 $("mess-cash-total").textContent=messMoney(cashIncome-cashExpense);
 const q=($("mess-search").value||"").toLowerCase();
 const shown=rows.filter(x=>[x.date,x.type,x.category,x.method,x.party,x.note].join(" ").toLowerCase().includes(q));
 $("mess-count").textContent=rows.length+" saved entries · "+shown.length+" shown";
 renderList("mess-list",shown,"No mess entries found.",x=>{
  const sign=x.type==="income"?"+":"−";
  const el=card(sign+" "+messMoney(x.amount)+" · "+x.category,x.date,(x.type==="income"?"Income":"Expense")+" · "+x.method+(x.party?" · "+x.party:"")+(x.note?" · "+x.note:""));
  const del=document.createElement("button");del.type="button";del.className="transaction-delete";del.textContent="Delete entry";
  del.addEventListener("click",()=>{if(!confirm("Delete this OASIS Mess entry?"))return;write(MESS_KEY,read(MESS_KEY).filter(v=>v.id!==x.id));renderMess()});
  el.append(del);return el;
 });
}
$("mess-date").value=new Date().toISOString().slice(0,10);
$("mess-save")?.addEventListener("click",()=>{
 const date=$("mess-date").value,type=$("mess-type").value,category=$("mess-category").value,amount=Number($("mess-amount").value);
 if(!date||!Number.isFinite(amount)||amount<=0){$("mess-status").textContent="Enter a valid date and an amount greater than zero.";return}
 const rows=read(MESS_KEY);rows.push({id:"mess-"+Date.now(),date,type,category,amount,method:$("mess-method").value,party:$("mess-party").value.trim(),note:$("mess-note").value.trim(),created:Date.now()});
 if(!write(MESS_KEY,rows)){$("mess-status").textContent="Could not save. Device storage may be full.";return}
 $("mess-amount").value="";$("mess-party").value="";$("mess-note").value="";
 $("mess-status").textContent="Mess entry saved.";renderMess();
});
$("mess-search")?.addEventListener("input",renderMess);
renderMess();

function renderEntries(){const q=$("entry-search").value.toLowerCase();const a=read(KEYS.entries).filter(x=>(x.text+" "+x.type+" "+x.date).toLowerCase().includes(q)).sort((x,y)=>y.date.localeCompare(x.date)||y.created-x.created);renderList("entries-list",a,"No matching Day Book entries.",x=>{const el=card(x.type+" · "+x.date,x.date,x.text+(x.attachment?" · Attachment: "+x.attachment:""));const actions=document.createElement("div");actions.className="actions";const edit=document.createElement("button");edit.className="secondary";edit.type="button";edit.textContent="Edit entry";edit.addEventListener("click",()=>{const date=prompt("Entry date (YYYY-MM-DD):",x.date);if(date===null)return;const type=prompt("Entry type:",x.type);if(type===null)return;const text=prompt("Entry notes:",x.text);if(text===null)return;if(!date.trim()||!text.trim()){alert("Date and notes are required.");return}const rows=read(KEYS.entries),i=rows.findIndex(v=>v.id===x.id||v.created===x.created);if(i<0)return;rows[i]={...rows[i],date:date.trim(),type:type.trim()||"Daily activity",text:text.trim(),updated:Date.now()};if(!write(KEYS.entries,rows)){alert("Could not update entry.");return}renderEntries()});const del=document.createElement("button");del.className="transaction-delete";del.type="button";del.textContent="Delete";del.addEventListener("click",()=>{if(!confirm("Delete this Day Book entry from this browser?"))return;write(KEYS.entries,read(KEYS.entries).filter(v=>v.created!==x.created));renderEntries();metrics()});actions.append(edit,del);el.append(actions);return el})}
const clientMoney=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:2}).format(Number(n)||0);
let editingClientId=null;
function renderClients(){
 const q=$("client-search").value.toLowerCase(),all=read(KEYS.clients);
 const a=all.filter(x=>[x.name,x.person,x.contact,x.phone,x.email,x.address,x.need,x.status,x.payment,x.history,x.notes,...(x.payments||[]).flatMap(p=>[p.date,p.method,p.reference,p.note])].join(" ").toLowerCase().includes(q)).sort((x,y)=>x.name.localeCompare(y.name));
 $("clients-count").textContent=all.length+" saved client record"+(all.length===1?"":"s")+" · "+a.length+" shown";
 renderList("clients-list",a,"No matching client records.",x=>{
  const el=document.createElement("article");el.className="entry-card client-record";
  const h=document.createElement("b");h.textContent=x.name+" · "+x.status;
  const meta=document.createElement("time");meta.textContent="Added "+new Date(x.created).toLocaleDateString("en-IN")+(x.followup?" · Follow-up: "+x.followup:"");
  const paid=(x.payments||[]).reduce((s,p)=>s+(Number(p.amount)||0),0),fee=Number(x.fee)||0,remaining=Math.max(0,fee-paid);
  const details=document.createElement("p");details.textContent=[x.person?"Contact: "+x.person:"",x.phone||x.contact?"Phone: "+(x.phone||x.contact):"",x.email?"Email: "+x.email:"",x.address?"Address: "+x.address:"",x.need?"Requirement: "+x.need:"",x.fee?"Agreed fee: "+clientMoney(fee):"","Received: "+clientMoney(paid),x.fee?"Outstanding: "+clientMoney(remaining):"",x.payment?"Payment status: "+x.payment:"",x.history?"Placement history: "+x.history:"",x.notes?"Notes: "+x.notes:""].filter(Boolean).join(" · ");
  const payTitle=document.createElement("h4");payTitle.textContent="Payment history";
  const history=document.createElement("div");history.className="client-payment-history";
  const payments=[...(x.payments||[])].sort((p1,p2)=>p2.date.localeCompare(p1.date));
  if(!payments.length){const empty=document.createElement("p");empty.className="hint";empty.textContent="No payments recorded yet.";history.append(empty)}
  payments.forEach(p=>{const line=document.createElement("p");line.textContent=new Date(p.date+"T00:00:00").toLocaleDateString("en-IN")+" · "+clientMoney(p.amount)+" · "+p.method+(p.reference?" · Ref: "+p.reference:"")+(p.note?" · "+p.note:"");history.append(line)});
  const form=document.createElement("div");form.className="client-payment-form";
  const heading=document.createElement("b");heading.textContent="Record payment received";
  const date=document.createElement("input");date.type="date";date.value=new Date().toISOString().slice(0,10);date.setAttribute("aria-label","Payment date");
  const amount=document.createElement("input");amount.type="number";amount.min="0.01";amount.step="0.01";amount.placeholder="Amount received (₹)";
  const method=document.createElement("select");method.setAttribute("aria-label","Payment method");["Cash","Bank transfer","UPI","Cheque","Other"].forEach(v=>{const o=document.createElement("option");o.textContent=v;method.append(o)});
  const reference=document.createElement("input");reference.placeholder="Transaction / receipt reference (optional)";
  const note=document.createElement("input");note.placeholder="Payment note (optional)";
  const add=document.createElement("button");add.className="secondary";add.textContent="＋ Add payment";add.addEventListener("click",()=>{const n=Number(amount.value);if(!date.value||!Number.isFinite(n)||n<=0){alert("Enter a valid payment date and amount greater than zero.");return}const clients=read(KEYS.clients),idx=clients.findIndex(c=>c.id===x.id);if(idx<0)return;clients[idx].payments=clients[idx].payments||[];clients[idx].payments.push({id:"payment-"+Date.now(),date:date.value,amount:n,method:method.value,reference:reference.value.trim(),note:note.value.trim(),created:Date.now()});const sum=clients[idx].payments.reduce((s,p)=>s+(Number(p.amount)||0),0);if(Number(clients[idx].fee)>0)clients[idx].payment=sum>=Number(clients[idx].fee)?"Paid":"Partially paid";if(!write(KEYS.clients,clients)){alert("Could not save payment. Browser storage may be full.");return}renderClients()});
  form.append(heading,date,amount,method,reference,note,add);
  const actions=document.createElement("div");actions.className="actions";
  const edit=document.createElement("button");edit.className="secondary";edit.textContent="Edit client";edit.addEventListener("click",()=>editClient(x.id));
  const del=document.createElement("button");del.className="secondary";del.textContent="Delete client";del.addEventListener("click",()=>deleteClient(x.id));actions.append(edit,del);
  el.append(h,meta,details,payTitle,history,form,actions);return el
 })
}
function resetClientForm(){editingClientId=null;["client-name","client-person","client-phone","client-email","client-address","client-need","client-fee","client-history","client-notes","client-followup"].forEach(id=>$(id).value="");$("client-status").value="New lead";$("client-payment").value="Not billed";$("client-form-title").textContent="Add a client";$("save-client").textContent="Save client record";$("cancel-client-edit").classList.add("hidden")}
function editClient(id){const x=read(KEYS.clients).find(c=>c.id===id);if(!x)return;editingClientId=id;const fields={"client-name":"name","client-person":"person","client-phone":"phone","client-email":"email","client-address":"address","client-need":"need","client-fee":"fee","client-history":"history","client-notes":"notes","client-followup":"followup","client-status":"status","client-payment":"payment"};Object.entries(fields).forEach(([field,key])=>$(field).value=x[key]??(key==="phone"?x.contact??"": ""));$("client-form-title").textContent="Edit client profile";$("save-client").textContent="Update client record";$("cancel-client-edit").classList.remove("hidden");$("client-name").focus()}
function deleteClient(id){if(!confirm("Delete this client and its payment history from this browser?"))return;const next=read(KEYS.clients).filter(c=>c.id!==id);if(!write(KEYS.clients,next)){alert("Could not update browser storage.");return}if(editingClientId===id)resetClientForm();renderClients();metrics()}

// Worker register prototype: stores only Aadhaar last four digits, never a full number.
const WORKERS_KEY="oasis_workers_v1";
function getWorkerPhoto(id){
 return new Promise((resolve,reject)=>{
  if(!window.indexedDB){resolve(null);return}
  const req=indexedDB.open("OasisScanStorage",1);
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{const db=req.result;if(!db.objectStoreNames.contains("photos")){db.close();resolve(null);return}
   const tx=db.transaction("photos","readonly"),get=tx.objectStore("photos").get(id);
   get.onsuccess=()=>{const row=get.result;db.close();resolve(row?.blob||null)};
   get.onerror=()=>{db.close();reject(get.error)};
  };
 });
}
function fileAsDataURL(blob){return new Promise((resolve,reject)=>{if(!blob){resolve(null);return}const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob)})}
async function downloadWorkerRegistration(w){
 if(!window.jspdf?.jsPDF){throw new Error("The PDF library did not load. Check internet access, reload OASIS, and try again.");}
 const {jsPDF}=window.jspdf,doc=new jsPDF({unit:"mm",format:"a4"}),W=210,M=15;
 const line=(y)=>{doc.setDrawColor(80);doc.line(M,y,W-M,y)};
 const field=(label,value,x,y,width)=>{doc.setFont("times","normal");doc.setFontSize(10);doc.text(label,x,y);doc.setFont("times","bold");doc.text(String(value||"________________________").slice(0,70),x+42,y,{maxWidth:width-42});doc.setFont("times","normal")};
 doc.setTextColor(20);doc.setFont("times","bold");doc.setFontSize(14);doc.text("OASIS SECURITY AND PLACEMENT SERVICES",W/2,18,{align:"center"});doc.setFontSize(12);doc.text("PRIVATE LIMITED",W/2,24,{align:"center"});doc.setFontSize(8);doc.text("AN ISO 9001-2015 CERTIFIED COMPANY",W/2,30,{align:"center"});
 doc.setFontSize(8);doc.setFont("times","normal");doc.text("hr@oasisservicesgroup.com  |  info@oasisservicesgroup.com",W/2,36,{align:"center"});
 doc.text("REF No: OSG/RF/____________/______",M,48);doc.text("Dated: ____/____/________",W-M,48,{align:"right"});
 doc.setFont("times","bold");doc.setFontSize(13);doc.text("Registration Form",W/2,59,{align:"center"});doc.line(82,60,128,60);
 try{const blob=await getWorkerPhoto(w.id),data=await fileAsDataURL(blob);if(data){const fmt=String(data).startsWith("data:image/png")?"PNG":"JPEG";doc.addImage(data,fmt,W-M-36,64,36,42,"workerPhoto","MEDIUM")}}
 catch(e){console.warn("Worker photo could not be loaded",e)}
 doc.setFont("times","normal");doc.setFontSize(10);
 const rows=[
 ["1) Name of the Worker:",w.name],["2) S/O D/O W/O:",w.parentage||""],["3) Permanent Address:",w.address||w.place],["Pin:",w.pin||""],["4) UID No:",""],["5) Nature of Skill of Worker:",w.skill||"Unskilled / Semi-Skilled / Fully Skilled"],["6) Description of Skill:",w.role],["7) Date of Arrival at Company Office:",w.arrivalDate||""],["8) Medical Tests Conducted:",w.medicalTests||""],["9) Medical Exam Remarks:",w.medicalRemarks||""],["10) Whether Qualified / Disqualified:",w.qualification||""],["Blood Group:",w.bloodGroup||""],["11) Emergency Contact:",w.emergencyContact||w.phone]
 ];
 let y=75;rows.forEach(([label,value],i)=>{if(i===3||i===11)y+=2;doc.text(label,M,y);const start=(i===3||i===11)?95:76;doc.text(String(value||"________________________________________").slice(0,65),start,y,{maxWidth:W-start-M});y+=8});
 y+=6;doc.setFont("times","bold");doc.text("In-charge Clerk Signature",M+5,y);doc.text("Director Signature",W-M-5,y,{align:"right"});y+=12;doc.text("VENDOR DETAILS",W/2,y,{align:"center"});y+=10;doc.setFont("times","normal");
 [["I. Name:",w.vendorName],["II. Parentage:",w.vendorParentage],["III. Permanent Address:",w.vendorAddress],["IV. Contact Details:",w.vendorContact]].forEach(([l,v])=>{doc.text(l,M,y);doc.text(String(v||"____________________________________________________________").slice(0,100),M+40,y,{maxWidth:W-M-(M+40)});y+=9});
 doc.setFontSize(8);doc.text("CORPORATE OFFICE: RAJBAGH SRINAGAR JAMMU AND KASHMIR 190008",W/2,285,{align:"center"});doc.setTextColor(20,70,130);doc.text("www.oasisservicesgroup.com",W/2,290,{align:"center"});
 doc.addPage();doc.setTextColor(20);doc.setFont("times","bold");doc.setFontSize(14);doc.text("Terms and Conditions",W/2,20,{align:"center"});
 const terms=[
 "A passport sized photograph of the Worker is to be affixed on the top right corner of the front side of this page.",
 "A passport sized photograph of the Vendor is to be affixed adjacent to and on the right side of Vendor Details on the front side.",
 "All Workers shall be mandatorily registered with the Company vide this Registration Form, irrespective of employment status.",
 "Filling this form does not confer any right to employment unless the Worker is found eligible and eligibility is communicated.",
 "The Registration Form shall be filled up and signed by the Worker and Vendor first, then by the Clerk In-Charge and lastly by a Director.",
 "All Workers shall undergo a Medical Examination at arrival. Qualification or disqualification is decided by the Company based on the results.",
 "Medical examination expenditure shall initially be borne solely by the concerned Vendor.",
 "Workers shall be provided accommodation and food free of charge until the final eligibility decision is made.",
 "If eligible, a separate contractual agreement shall be signed within 15 days from the date of this Registration Form.",
 "If ineligible, accommodation, food and return transport expenditure shall be the Vendor's liability.",
 "Workers submitting this form shall be required to execute an Employer-Employee Agreement for a duration not less than 12 months."
 ];
 doc.setFont("times","normal");doc.setFontSize(9);let ty=32;terms.forEach((t,i)=>{const lines=doc.splitTextToSize((i+1)+". "+t,W-2*M);doc.text(lines,M,ty);ty+=lines.length*5+3});
 ty+=8;doc.text("I acknowledge that the information provided above is true to the best of my knowledge and belief. I have understood and agree to the terms and conditions of this form of my free will and full consent.",M,ty,{maxWidth:W-2*M});ty+=24;doc.text("Signature / Left Hand Thumb Impression of the Worker: ______________________________",M,ty);ty+=25;doc.text("Signature / Left Hand Thumb Impression of the Vendor: ______________________________",M,ty);
 doc.setFontSize(8);doc.text("CORPORATE OFFICE: RAJBAGH SRINAGAR JAMMU AND KASHMIR 190008",W/2,285,{align:"center"});
 const filename="OASIS-Worker-Registration-"+(w.name||"Worker").replace(/[^a-z0-9-]/gi,"_")+".pdf";
 const blob=doc.output("blob");
 if(!blob||blob.size<500)throw new Error("The PDF file was empty.");
 // Android WebView does not reliably download blob: URLs. Use the native bridge when present.
 if(window.OasisNativeDownloads&&typeof window.OasisNativeDownloads.savePdfBase64==="function"){
  const dataUri=doc.output("datauristring");
  const comma=dataUri.indexOf(",");
  if(comma<0)throw new Error("Could not encode the PDF for Android download.");
  const saved=window.OasisNativeDownloads.savePdfBase64(dataUri.slice(comma+1),filename);
  if(!saved)throw new Error("Android could not save the PDF. Check device storage and try again.");
  return true;
 }
 const url=URL.createObjectURL(blob);
 const link=document.createElement("a");link.href=url;link.download=filename;link.rel="noopener";link.style.display="none";
 document.body.appendChild(link);
 try{link.click()}catch(e){document.body.removeChild(link);URL.revokeObjectURL(url);throw new Error("Your browser blocked the download. Open OASIS in Chrome and try again.")}
 setTimeout(()=>{link.remove();URL.revokeObjectURL(url)},60000);
 return true;
}
function renderWorkers(){
 const q=$("worker-search").value.toLowerCase(),all=read(WORKERS_KEY);
 const matches=all.filter(w=>[w.name,w.place,w.role,w.phone,w.aadhaarLast4,w.aadhaarStatus].join(" ").toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name));
 $("workers-count").textContent=all.length+" saved worker record"+(all.length===1?"":"s")+" · "+matches.length+" shown";
 renderList("workers-list",matches,"No matching worker records.",w=>{
  const el=document.createElement("article");el.className="entry-card";
  const h=document.createElement("b");h.textContent=w.name;
  const meta=document.createElement("time");meta.textContent="Added "+new Date(w.created).toLocaleDateString("en-IN");
  const p=document.createElement("p");p.textContent=[w.place?"Posting: "+w.place:"",w.role?"Role: "+w.role:"",w.phone?"Contact: "+w.phone:"",w.aadhaarLast4?"Aadhaar ending "+w.aadhaarLast4:"Aadhaar digits not recorded", "Verification: "+w.aadhaarStatus, w.photoName?"Photo selected: "+w.photoName:"No photo reference"].filter(Boolean).join(" · ");
  const actions=document.createElement("div");actions.className="actions";
  const edit=document.createElement("button");edit.className="secondary";edit.type="button";edit.textContent="Edit worker";edit.addEventListener("click",()=>{
   const name=prompt("Worker name:",w.name);if(name===null)return;
   const place=prompt("Posting location:",w.place);if(place===null)return;
   const role=prompt("Job role:",w.role||"");if(role===null)return;
   const phone=prompt("Contact number:",w.phone||"");if(phone===null)return;
   const last4=prompt("Aadhaar last four digits only (leave blank if not recorded):",w.aadhaarLast4||"");if(last4===null)return;
   if(last4&&!/^[0-9]{4}$/.test(last4)){alert("Enter exactly four digits only.");return}
   const rows=read(WORKERS_KEY),i=rows.findIndex(x=>x.id===w.id);if(i<0)return;
   rows[i]={...rows[i],name:name.trim(),place:place.trim(),role:role.trim(),phone:phone.trim(),aadhaarLast4:last4.trim(),updated:Date.now()};
   if(!write(WORKERS_KEY,rows)){alert("Could not update worker record.");return}renderWorkers();
  });
  const del=document.createElement("button");del.className="transaction-delete";del.type="button";del.textContent="Delete record";del.addEventListener("click",()=>{if(!confirm("Delete this worker record from this browser?"))return;write(WORKERS_KEY,read(WORKERS_KEY).filter(x=>x.id!==w.id));renderWorkers()});
  const pdf=document.createElement("button");pdf.className="secondary";pdf.type="button";pdf.textContent="Download Registration PDF";pdf.addEventListener("click",()=>downloadWorkerRegistration(w));actions.append(edit,pdf,del);el.append(h,meta,p,actions);return el;
 });
}
$("worker-photo").addEventListener("change",()=>{$("worker-photo-name").textContent=$("worker-photo").files[0]?.name||"Photo is not uploaded or saved."});
$("worker-search").addEventListener("input",renderWorkers);
$("save-worker").addEventListener("click",async()=>{
 const name=$("worker-name").value.trim(),place=$("worker-place").value.trim(),last4=$("worker-aadhaar-last4").value.trim(),photo=$("worker-photo").files[0]||null;
 if(!name||!place){$("worker-status").textContent="Enter the worker name and posting location.";return}
 if(last4&&!/^[0-9]{4}$/.test(last4)){$("worker-status").textContent="Enter exactly four digits only, or leave this field blank.";return}
 const id="worker-"+Date.now()+"-"+Math.random().toString(36).slice(2,7);
 try{
  const photoStored=photo?await saveScanPhoto(id,photo):false;
  const rows=read(WORKERS_KEY);rows.push({id,name,place,parentage: $("worker-parentage").value.trim(),address:$("worker-address").value.trim(),pin:$("worker-pin").value.trim(),skill:$("worker-skill").value,arrivalDate:$("worker-arrival").value,medicalTests:$("worker-medical-tests").value.trim(),medicalRemarks:$("worker-medical-remarks").value.trim(),qualification:$("worker-qualification").value,bloodGroup:$("worker-blood-group").value,emergencyContact:$("worker-emergency").value.trim(),role:$("worker-role").value.trim(),phone:$("worker-phone").value.trim(),aadhaarLast4:last4,aadhaarStatus:$("worker-aadhaar-status").value,photoName:photo?.name||"",photoStored,created:Date.now()});
  if(!write(WORKERS_KEY,rows))throw new Error("Could not save. Browser storage may be full.");
  ["worker-name","worker-place","worker-parentage","worker-address","worker-pin","worker-arrival","worker-medical-tests","worker-medical-remarks","worker-emergency","worker-role","worker-phone","worker-aadhaar-last4","worker-photo"].forEach(id=>$(id).value="");$("worker-aadhaar-status").value="Not checked";$("worker-skill").value="Unskilled";$("worker-qualification").value="";$("worker-blood-group").value="";$("worker-photo-name").textContent="Photo saved with the worker record.";$("worker-status").textContent="Worker record saved. Its photo will be included in cloud backup when connected.";renderWorkers();
 }catch(error){$("worker-status").textContent=error.message||"Could not save worker photo. Check device storage and try again."}
});
renderWorkers();


// Vendor and group arrival register (local browser prototype).
const VENDOR_GROUPS_KEY="oasis_vendor_groups_v1";
function renderVendorGroups(){
 const q=$("vendor-search").value.toLowerCase(),rows=read(VENDOR_GROUPS_KEY);
 const names=[...new Set(rows.map(v=>(v.vendor||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const filteredNames=names.filter(name=>rows.some(v=>v.vendor.trim()===name&&[v.vendor,v.contact,v.phone,v.service,v.group,v.arrivalDate,...(v.workers||[])].join(" ").toLowerCase().includes(q)));
 $("vendor-count").textContent=names.length+" vendors · "+filteredNames.length+" shown";
 const host=$("vendor-groups-list");host.textContent="";
 if(!filteredNames.length){const p=document.createElement("p");p.className="empty-state";p.textContent="No matching vendors. Add a vendor using the form.";host.append(p);return}
 filteredNames.forEach(name=>{
  const vendorRows=rows.filter(v=>(v.vendor||"").trim()===name).sort((a,b)=>b.arrivalDate.localeCompare(a.arrivalDate)||b.created-a.created);
  const wrap=document.createElement("section");wrap.className="entry-card vendor-chamber";
  const head=document.createElement("div");head.className="vendor-chamber-head";
  const title=document.createElement("b");title.textContent=name;
  const meta=document.createElement("time");meta.textContent=vendorRows.length+" group record"+(vendorRows.length===1?"":"s");
  head.append(title,meta);wrap.append(head);
  const latest=vendorRows[0];
  const profile=document.createElement("p");profile.textContent=[latest.contact?"Contact: "+latest.contact:"",latest.phone?"Phone: "+latest.phone:"",latest.service?"Service: "+latest.service:""].filter(Boolean).join(" · ")||"Vendor details can be added through a group entry.";
  wrap.append(profile);
  vendorRows.forEach(v=>{
   const group=document.createElement("div");group.className="vendor-group-chamber";
   const b=document.createElement("b");b.textContent=(v.group||"Unassigned group")+" · "+v.arrivalDate;
   const p=document.createElement("p");p.textContent="Workers ("+(v.workers||[]).length+"): "+(v.workers||[]).join(", ");
   group.append(b,p);
   const actions=document.createElement("div");actions.className="actions";
   const edit=document.createElement("button");edit.className="secondary";edit.type="button";edit.textContent="Edit group";edit.addEventListener("click",()=>{
    const vendor=prompt("Vendor name:",v.vendor);if(vendor===null)return;
    const contact=prompt("Contact person:",v.contact||"");if(contact===null)return;
    const phone=prompt("Phone:",v.phone||"");if(phone===null)return;
    const service=prompt("Service/work supplied:",v.service||"");if(service===null)return;
    const groupName=prompt("Group name:",v.group||"");if(groupName===null)return;
    const arrivalDate=prompt("Arrival date (YYYY-MM-DD):",v.arrivalDate);if(arrivalDate===null)return;
    const workerText=prompt("Worker names (separate with commas):",(v.workers||[]).join(", "));if(workerText===null)return;
    if(!vendor.trim()||!arrivalDate.trim()||!workerText.trim()){alert("Vendor, arrival date and at least one worker are required.");return}
    const all=read(VENDOR_GROUPS_KEY),i=all.findIndex(x=>x.id===v.id);if(i<0)return;
    all[i]={...all[i],vendor:vendor.trim(),contact:contact.trim(),phone:phone.trim(),service:service.trim(),group:groupName.trim(),arrivalDate:arrivalDate.trim(),workers:workerText.split(",").map(x=>x.trim()).filter(Boolean),updated:Date.now()};
    if(!write(VENDOR_GROUPS_KEY,all)){alert("Could not update vendor group.");return}
    renderVendorGroups();renderVendorLedger();renderVendorBills();
   });
   const del=document.createElement("button");del.className="transaction-delete";del.type="button";del.textContent="Delete group";del.addEventListener("click",()=>{
    if(!confirm("Delete this vendor group record?"))return;
    write(VENDOR_GROUPS_KEY,read(VENDOR_GROUPS_KEY).filter(x=>x.id!==v.id));renderVendorGroups();renderVendorLedger();renderVendorBills();
   });
   actions.append(edit,del);group.append(actions);wrap.append(group);
  });
  host.append(wrap);
 });
}
$("vendor-search").addEventListener("input",renderVendorGroups);
$("save-vendor-group").addEventListener("click",()=>{
 const vendor=$("vendor-name").value.trim(),arrivalDate=$("vendor-arrival-date").value,workers=$("vendor-worker-names").value.split(/\\r?\\n/).map(n=>n.trim()).filter(Boolean);
 if(!vendor||!arrivalDate||!workers.length){$("vendor-status").textContent="Enter vendor name, arrival date and at least one worker name.";return}
 const rows=read(VENDOR_GROUPS_KEY);rows.push({id:"vendor-group-"+Date.now(),vendor,contact:$("vendor-contact").value.trim(),phone:$("vendor-phone").value.trim(),service:$("vendor-service").value.trim(),group:$("vendor-group").value.trim(),arrivalDate,workers,created:Date.now()});
 if(!write(VENDOR_GROUPS_KEY,rows)){$("vendor-status").textContent="Could not save. Browser storage may be full.";return}
 ["vendor-name","vendor-contact","vendor-phone","vendor-service","vendor-group","vendor-arrival-date","vendor-worker-names"].forEach(id=>$(id).value="");
 $("vendor-status").textContent="Vendor group saved on this device only.";renderVendorGroups();
});
renderVendorGroups();



/* Vendor registration: consent + signature + device biometric result.
   Android never exposes raw fingerprint data to this app. */
const VENDOR_REG_KEY="oasis_vendor_verification_register_v1";
const vendorRegCanvas=$("vendor-reg-signature"),vendorRegCtx=vendorRegCanvas?.getContext("2d");
let vendorRegHasInk=false,vendorRegDrawing=false,vendorRegVerified=null;
if(vendorRegCtx){
 vendorRegCtx.lineWidth=3;vendorRegCtx.lineCap="round";vendorRegCtx.lineJoin="round";vendorRegCtx.strokeStyle="#172033";
 vendorRegCanvas.addEventListener("pointerdown",e=>{vendorRegVerified=null;$("vendor-reg-save").disabled=true;$("vendor-reg-status").textContent="Signature changed. Verify the device biometric again.";vendorRegDrawing=true;vendorRegCanvas.setPointerCapture(e.pointerId);const r=vendorRegCanvas.getBoundingClientRect();vendorRegCtx.beginPath();vendorRegCtx.moveTo((e.clientX-r.left)*vendorRegCanvas.width/r.width,(e.clientY-r.top)*vendorRegCanvas.height/r.height)});
 vendorRegCanvas.addEventListener("pointermove",e=>{if(!vendorRegDrawing)return;const r=vendorRegCanvas.getBoundingClientRect();vendorRegCtx.lineTo((e.clientX-r.left)*vendorRegCanvas.width/r.width,(e.clientY-r.top)*vendorRegCanvas.height/r.height);vendorRegCtx.stroke();vendorRegHasInk=true});
 const stop=()=>{vendorRegDrawing=false;if(vendorRegHasInk)$("vendor-reg-verify").disabled=false};
 vendorRegCanvas.addEventListener("pointerup",stop);vendorRegCanvas.addEventListener("pointercancel",stop);vendorRegCanvas.addEventListener("lostpointercapture",stop);
}
function resetVendorRegistrationSignature(){if(vendorRegCtx)vendorRegCtx.clearRect(0,0,vendorRegCanvas.width,vendorRegCanvas.height);vendorRegHasInk=false;vendorRegVerified=null;$("vendor-reg-verify").disabled=true;$("vendor-reg-save").disabled=true}
$("vendor-reg-clear")?.addEventListener("click",()=>{resetVendorRegistrationSignature();$("vendor-reg-status").textContent="Signature cleared. Capture a new signature and verify again."});
$("vendor-reg-verify")?.addEventListener("click",async()=>{
 if(!$("vendor-reg-consent").checked){$("vendor-reg-status").textContent="Confirm the vendor's consent first.";return}
 if(!$("vendor-reg-name").value.trim()||!vendorRegHasInk){$("vendor-reg-status").textContent="Enter the vendor name and capture their signature first.";return}
 const plugin=window.OasisNativeBiometric,isNative=!!window.Capacitor?.isNativePlatform?.();
 if(!isNative){$("vendor-reg-status").textContent="Install the latest Android APK to use device biometric verification. Browser preview cannot verify biometrics.";return}
 if(!plugin||typeof plugin.isAvailable!=="function"||typeof plugin.verifyIdentity!=="function"){$("vendor-reg-status").textContent="Android biometric plugin is unavailable. Rebuild and install the latest APK.";return}
 $("vendor-reg-verify").disabled=true;$("vendor-reg-status").textContent="Checking Android biometric enrollment…";
 try{
  const available=await plugin.isAvailable({useFallback:false}),code=Number(available?.errorCode??-1);
  if(!available?.isAvailable){
   const reason=code===1?"Biometric hardware is unavailable.":code===3?"No fingerprint or face is enrolled for apps on this device.":code===14?"Set a secure screen lock in Android Settings first.":"Device biometric verification is unavailable.";
   $("vendor-reg-status").textContent=reason+" No biometric data was collected or saved.";return
  }
  await plugin.verifyIdentity({reason:"Confirm the person operating this device",title:"OASIS device verification",subtitle:"This checks the enrolled device user, not the vendor's identity."});
  vendorRegVerified={verifiedAt:Date.now(),biometryType:available.biometryType||"device biometric",method:"Android native biometric prompt"};
  $("vendor-reg-status").textContent="Device biometric check passed. This verifies the device user only; it does not identify the vendor.";
  $("vendor-reg-save").disabled=false;
 }catch(error){vendorRegVerified=null;$("vendor-reg-save").disabled=true;$("vendor-reg-status").textContent="Verification failed: "+String(error?.message||error?.code||"Unknown error").slice(0,160)+". Nothing was verified."}
 finally{$("vendor-reg-verify").disabled=false}
});
function renderVendorRegistrations(){
 const q=($("vendor-reg-search")?.value||"").toLowerCase();
 const rows=read(VENDOR_REG_KEY).filter(x=>x.vendor.toLowerCase().includes(q)).sort((a,b)=>b.registeredAt-a.registeredAt);
 renderList("vendor-reg-list",rows,"No matching vendor registration records.",x=>{
  const el=document.createElement("article");el.className="entry-card";
  const b=document.createElement("b");b.textContent=x.vendor;
  const t=document.createElement("time");t.textContent="Registered "+new Date(x.registeredAt).toLocaleString("en-IN");
  const p=document.createElement("p");p.textContent="Consent recorded · Signature saved · Device check: "+(x.biometryType||"verified")+" · "+new Date(x.verifiedAt).toLocaleString("en-IN")+". Fingerprint template not stored.";
  const del=document.createElement("button");del.type="button";del.className="transaction-delete";del.textContent="Delete registration";del.addEventListener("click",()=>{if(!confirm("Delete this vendor registration from this device?"))return;write(VENDOR_REG_KEY,read(VENDOR_REG_KEY).filter(y=>y.id!==x.id));renderVendorRegistrations()});
  el.append(b,t,p,del);return el
 });
}
$("vendor-reg-search")?.addEventListener("input",renderVendorRegistrations);
$("vendor-reg-save")?.addEventListener("click",()=>{
 const vendor=$("vendor-reg-name").value.trim();
 if(!vendor||!$("vendor-reg-consent").checked||!vendorRegHasInk||!vendorRegVerified){$("vendor-reg-status").textContent="Vendor name, consent, signature and successful device verification are all required.";return}
 const rows=read(VENDOR_REG_KEY);rows.push({id:"vendor-reg-"+Date.now(),vendor,consentRecorded:true,signatureData:vendorRegCanvas.toDataURL("image/png"),registeredAt:Date.now(),verifiedAt:vendorRegVerified.verifiedAt,biometryType:vendorRegVerified.biometryType,verificationMethod:vendorRegVerified.method});
 if(!write(VENDOR_REG_KEY,rows)){$("vendor-reg-status").textContent="Could not save. Device storage may be full.";return}
 $("vendor-reg-name").value="";$("vendor-reg-consent").checked=false;resetVendorRegistrationSignature();vendorRegVerified=null;$("vendor-reg-status").textContent="Vendor consent, signature and device verification record saved on this device. No fingerprint data was stored.";renderVendorRegistrations()
});
renderVendorRegistrations();

const VENDOR_LEDGER_KEY="oasis_vendor_ledger_v1";
const vendorSignatureCanvas=$("vendor-signature-pad");
const vendorSignatureCtx=vendorSignatureCanvas?.getContext("2d");
let vendorSignatureHasInk=false,vendorSignatureDrawing=false;
if(vendorSignatureCtx){
 vendorSignatureCtx.lineWidth=3;vendorSignatureCtx.lineCap="round";vendorSignatureCtx.lineJoin="round";vendorSignatureCtx.strokeStyle="#172033";
 vendorSignatureCanvas.addEventListener("pointerdown",e=>{vendorBiometricResult=null;$("save-vendor-ledger").disabled=true;$("vendor-biometric-status").textContent="Signature changed. Complete biometric verification again.";vendorSignatureDrawing=true;vendorSignatureCanvas.setPointerCapture(e.pointerId);const r=vendorSignatureCanvas.getBoundingClientRect();vendorSignatureCtx.beginPath();vendorSignatureCtx.moveTo((e.clientX-r.left)*vendorSignatureCanvas.width/r.width,(e.clientY-r.top)*vendorSignatureCanvas.height/r.height)});
 vendorSignatureCanvas.addEventListener("pointermove",e=>{if(!vendorSignatureDrawing)return;const r=vendorSignatureCanvas.getBoundingClientRect();vendorSignatureCtx.lineTo((e.clientX-r.left)*vendorSignatureCanvas.width/r.width,(e.clientY-r.top)*vendorSignatureCanvas.height/r.height);vendorSignatureCtx.stroke();vendorSignatureHasInk=true});
 const stopVendorSignature=()=>{vendorSignatureDrawing=false;if(vendorSignatureHasInk){$("vendor-biometric-verify").disabled=false;$("vendor-biometric-status").textContent="Signature captured. Complete device biometric verification next."}};vendorSignatureCanvas.addEventListener("pointerup",stopVendorSignature);vendorSignatureCanvas.addEventListener("pointercancel",stopVendorSignature);vendorSignatureCanvas.addEventListener("lostpointercapture",stopVendorSignature);
}
$("vendor-signature-clear")?.addEventListener("click",()=>{if(vendorSignatureCtx)vendorSignatureCtx.clearRect(0,0,vendorSignatureCanvas.width,vendorSignatureCanvas.height);vendorSignatureHasInk=false;vendorBiometricResult=null;$("vendor-biometric-verify").disabled=true;$("save-vendor-ledger").disabled=true;$("vendor-biometric-status").textContent="Signature cleared. Ask the vendor to sign again."});
let vendorBiometricResult=null;
$("vendor-biometric-verify")?.addEventListener("click",async()=>{
 const plugin=window.OasisNativeBiometric;
 const isNative=!!window.Capacitor?.isNativePlatform?.();
 if(!vendorSignatureHasInk){$("vendor-biometric-status").textContent="Capture the vendor signature first.";return}
 if(!isNative){$("vendor-biometric-status").textContent="This is running in a browser preview. Install the newly built Android APK to test device biometrics.";return}
 if(!plugin||typeof plugin.isAvailable!=="function"||typeof plugin.verifyIdentity!=="function"){$("vendor-biometric-status").textContent="The Android biometric plugin did not load. Rebuild and reinstall the latest APK; diagnostic: native app detected, plugin bridge missing.";return}
 $("vendor-biometric-verify").disabled=true;$("vendor-biometric-status").textContent="Checking Android biometric hardware and enrollment…";
 try{
  const available=await plugin.isAvailable({useFallback:false});
  const code=Number(available?.errorCode??-1);
  const detail="Device secure lock: "+(available?.deviceIsSecure?"yes":"no")+" · biometric type: "+(available?.biometryType||"not reported")+" · strength: "+(available?.authenticationStrength||"not reported")+" · strong biometric: "+(available?.strongBiometryIsAvailable?"available":"not available")+" · error code: "+(code<0?"none":code);
  if(!available?.isAvailable){
   vendorBiometricResult=null;$("save-vendor-ledger").disabled=true;
   const reason=code===1?"Android reports biometric hardware unavailable.":code===3?"No fingerprint/face biometric is enrolled for apps on this device.":code===14?"Set a secure screen lock (PIN, pattern or password) in Android Settings first.":!available?.deviceIsSecure?"A secure Android screen lock is not configured.":"Android reports that biometric authentication is not available.";
   $("vendor-biometric-status").textContent=reason+" "+detail+" No verification was recorded.";return
  }
  await plugin.verifyIdentity({reason:"Confirm the person operating this device",title:"OASIS device verification",subtitle:"This verifies an enrolled device biometric, not the vendor's identity."});
  vendorBiometricResult={verifiedAt:Date.now(),biometryType:available.biometryType||"device biometric",method:"Android native biometric prompt"};
  $("vendor-biometric-status").textContent="Device biometric check passed. "+detail+". This checks the device user only, not the vendor's identity.";
  $("save-vendor-ledger").disabled=false;
 }catch(error){
  vendorBiometricResult=null;$("save-vendor-ledger").disabled=true;
  const message=String(error?.message||error?.code||"Unknown native error").slice(0,180);
  $("vendor-biometric-status").textContent="Android biometric prompt failed: "+message+". Nothing was verified. Check that a fingerprint is enrolled and the device has a secure screen lock.";
 }
 finally{$("vendor-biometric-verify").disabled=false}
});

function renderVendorLedger(){
 const entries=read(VENDOR_LEDGER_KEY),vendors=[...new Set([...read(VENDOR_GROUPS_KEY).map(x=>x.vendor),...entries.map(x=>x.vendor)].filter(Boolean))].sort(),list=$("vendor-ledger-vendors");
 list.innerHTML="";vendors.forEach(v=>{const o=document.createElement("option");o.value=v;list.append(o)});
 const balances=vendors.map(v=>{const e=entries.filter(x=>x.vendor===v),b=e.filter(x=>x.type==="bill").reduce((s,x)=>s+x.amount,0),p=e.filter(x=>x.type==="payment").reduce((s,x)=>s+x.amount,0);return {vendor:v,bills:b,paid:p,due:b-p}});
 renderList("vendor-ledger-balances",balances,"No vendor balances.",x=>{const el=document.createElement("article");el.className="entry-card";const b=document.createElement("b");b.textContent=x.vendor;const p=document.createElement("p");p.textContent="Bills ₹"+x.bills.toFixed(2)+" · Paid ₹"+x.paid.toFixed(2)+" · Due ₹"+x.due.toFixed(2);el.append(b,p);return el});
 const q=$("vendor-ledger-search").value.toLowerCase(),filtered=entries.filter(x=>(x.vendor+" "+x.note+" "+x.date).toLowerCase().includes(q)).sort((a,b)=>b.date.localeCompare(a.date));
 renderList("vendor-ledger-history",filtered,"No transactions.",x=>{const el=document.createElement("article");el.className="entry-card";const b=document.createElement("b");b.textContent=x.vendor+" · "+(x.type==="bill"?"Bill received":"Payment made");const t=document.createElement("time");t.textContent=x.date;const p=document.createElement("p");p.textContent="₹"+x.amount.toFixed(2)+(x.note?" · "+x.note:"")+(x.signatureData?" · Signature recorded":" · No signature")+(x.biometricVerifiedAt?" · Device biometric checked":" · No device check");const actions=document.createElement("div");actions.className="actions";const edit=document.createElement("button");edit.className="secondary";edit.textContent="Edit entry";edit.addEventListener("click",()=>{const date=prompt("Date (YYYY-MM-DD):",x.date);if(date===null)return;const amount=Number(prompt("Amount (₹):",String(x.amount)));if(!Number.isFinite(amount)||amount<=0){alert("Enter a valid amount.");return}const note=prompt("Description / invoice reference:",x.note||"");if(note===null)return;const rows=read(VENDOR_LEDGER_KEY),i=rows.findIndex(y=>y.id===x.id);if(i<0)return;rows[i]={...rows[i],date,amount,note,updated:Date.now()};if(!write(VENDOR_LEDGER_KEY,rows)){alert("Could not update entry.");return}renderVendorLedger()});const del=document.createElement("button");del.className="transaction-delete";del.textContent="Delete";del.addEventListener("click",()=>{if(!confirm("Delete this vendor ledger entry?"))return;write(VENDOR_LEDGER_KEY,read(VENDOR_LEDGER_KEY).filter(y=>y.id!==x.id));renderVendorLedger()});actions.append(edit,del);el.append(b,t,p,actions);return el});
}
$("vendor-ledger-search").addEventListener("input",renderVendorLedger);
$("save-vendor-ledger").addEventListener("click",()=>{const vendor=$("vendor-ledger-name").value.trim(),date=$("vendor-ledger-date").value,amount=Number($("vendor-ledger-amount").value);if(!vendor||!date||!Number.isFinite(amount)||amount<=0){$("vendor-ledger-status").textContent="Enter vendor name, date and a valid amount.";return}if(!vendorSignatureHasInk){$("vendor-ledger-status").textContent="Ask the vendor to sign in the signature box before saving.";return}if(!vendorBiometricResult){$("vendor-ledger-status").textContent="Complete device biometric verification before saving this signed entry.";return}const signatureData=vendorSignatureCanvas.toDataURL("image/png");const rows=read(VENDOR_LEDGER_KEY);rows.push({id:"vled-"+Date.now(),vendor,date,amount,type:$("vendor-ledger-type").value,note:$("vendor-ledger-note").value.trim(),signatureData,signatureCapturedAt:Date.now(),biometricVerifiedAt:vendorBiometricResult.verifiedAt,biometryType:vendorBiometricResult.biometryType,biometricMethod:vendorBiometricResult.method});if(!write(VENDOR_LEDGER_KEY,rows)){$("vendor-ledger-status").textContent="Could not save entry. Device storage may be full.";return}$("vendor-ledger-name").value="";$("vendor-ledger-amount").value="";$("vendor-ledger-note").value="";vendorSignatureCtx.clearRect(0,0,vendorSignatureCanvas.width,vendorSignatureCanvas.height);vendorSignatureHasInk=false;vendorBiometricResult=null;$("vendor-biometric-verify").disabled=true;$("save-vendor-ledger").disabled=true;$("vendor-biometric-status").textContent="Sign the next entry, then complete device verification.";$("vendor-ledger-status").textContent="Signed entry and device check saved on this device.";renderVendorLedger()});
renderVendorLedger();


const VENDOR_BILLS_KEY="oasis_vendor_bills_v1";
function renderVendorBills(){
 const bills=read(VENDOR_BILLS_KEY),vendors=[...new Set([...read(VENDOR_GROUPS_KEY).map(x=>x.vendor),...bills.map(x=>x.vendor)].filter(Boolean))].sort(),list=$("vendor-bill-vendors");
 list.innerHTML="";vendors.forEach(v=>{const o=document.createElement("option");o.value=v;list.append(o)});const q=$("vendor-bill-search").value.toLowerCase(),shown=bills.filter(b=>(b.vendor+" "+b.invoiceNo+" "+b.note).toLowerCase().includes(q)).sort((a,b)=>b.date.localeCompare(a.date));
 const total=bills.reduce((s,b)=>s+b.amount,0),paid=bills.reduce((s,b)=>s+b.paid,0);
 $("vendor-bill-summary").textContent="Invoices: "+bills.length+" · Billed ₹"+total.toFixed(2)+" · Paid ₹"+paid.toFixed(2)+" · Due ₹"+(total-paid).toFixed(2);
 renderList("vendor-bills-list",shown,"No invoices recorded.",b=>{const el=document.createElement("article");el.className="entry-card";const title=document.createElement("b");title.textContent=b.vendor+" · "+(b.invoiceNo||"No invoice number");const time=document.createElement("time");time.textContent=b.date+" · "+b.status.toUpperCase();const p=document.createElement("p");p.textContent="Bill ₹"+b.amount.toFixed(2)+" · Paid ₹"+b.paid.toFixed(2)+" · Due ₹"+(b.amount-b.paid).toFixed(2)+(b.note?" · "+b.note:"")+(b.fileName?" · File: "+b.fileName:"");const actions=document.createElement("div");actions.className="actions";const edit=document.createElement("button");edit.type="button";edit.className="secondary";edit.textContent="Edit invoice";edit.addEventListener("click",()=>{const invoiceNo=prompt("Invoice number:",b.invoiceNo||"");if(invoiceNo===null)return;const date=prompt("Invoice date (YYYY-MM-DD):",b.date);if(date===null)return;const amount=Number(prompt("Bill amount (₹):",String(b.amount)));if(!Number.isFinite(amount)||amount<=0){alert("Enter a valid bill amount.");return}const paid=Number(prompt("Amount paid (₹):",String(b.paid)));if(!Number.isFinite(paid)||paid<0||paid>amount){alert("Paid amount must be between zero and bill amount.");return}const note=prompt("Description / notes:",b.note||"");if(note===null)return;const rows=read(VENDOR_BILLS_KEY),i=rows.findIndex(x=>x.id===b.id);if(i<0)return;rows[i]={...rows[i],invoiceNo,date,amount,paid,status:paid===0?"unpaid":paid===amount?"paid":"partial",note,updated:Date.now()};if(!write(VENDOR_BILLS_KEY,rows)){alert("Could not update invoice.");return}renderVendorBills()});const del=document.createElement("button");del.type="button";del.className="transaction-delete";del.textContent="Delete invoice";del.addEventListener("click",()=>{if(!confirm("Delete this invoice record?"))return;write(VENDOR_BILLS_KEY,read(VENDOR_BILLS_KEY).filter(x=>x.id!==b.id));renderVendorBills()});actions.append(edit,del);el.append(title,time,p,actions);return el});
}
$("vendor-bill-search").addEventListener("input",renderVendorBills);
$("vendor-bill-file").addEventListener("change",()=>$("vendor-bill-file-name").textContent=$("vendor-bill-file").files[0]?.name||"File name only; no document is uploaded.");
$("save-vendor-bill").addEventListener("click",()=>{const vendor=$("vendor-bill-vendor").value.trim(),date=$("vendor-bill-date").value,amount=Number($("vendor-bill-amount").value),paid=Number($("vendor-bill-paid").value),status=$("vendor-bill-status").value;if(!vendor||!date||!Number.isFinite(amount)||amount<=0||!Number.isFinite(paid)||paid<0||paid>amount){$("vendor-bill-feedback").textContent="Select vendor/date and enter valid bill and paid amounts. Paid amount cannot exceed bill amount.";return}if((status==="paid"&&paid!==amount)||(status==="unpaid"&&paid!==0)||(status==="partial"&&(paid<=0||paid>=amount))){$("vendor-bill-feedback").textContent="Payment status must match the amount paid.";return}const rows=read(VENDOR_BILLS_KEY);rows.push({id:"vendor-bill-"+Date.now(),vendor,date,invoiceNo:$("vendor-bill-number").value.trim(),amount,paid,status,note:$("vendor-bill-note").value.trim(),fileName:$("vendor-bill-file").files[0]?.name||"",created:Date.now()});if(!write(VENDOR_BILLS_KEY,rows)){$("vendor-bill-feedback").textContent="Could not save invoice.";return}["vendor-bill-date","vendor-bill-number","vendor-bill-amount","vendor-bill-note","vendor-bill-file"].forEach(id=>$(id).value="");$("vendor-bill-paid").value="0";$("vendor-bill-status").value="unpaid";$("vendor-bill-file-name").textContent="File name only; no document is uploaded.";$("vendor-bill-feedback").textContent="Invoice saved on this device only.";renderVendorBills()});
renderVendorBills();

function renderDocs(){const q=$("doc-search").value.toLowerCase();const a=read(KEYS.docs).filter(x=>(x.title+" "+x.category+" "+x.note+" "+x.file).toLowerCase().includes(q));renderList("docs-list",a,"No matching document references.",x=>{const el=card(x.title+" · "+x.category,x.file||"No file selected",x.note);const actions=document.createElement("div");actions.className="actions";const edit=document.createElement("button");edit.className="secondary";edit.type="button";edit.textContent="Edit document";edit.addEventListener("click",()=>{const title=prompt("Document title:",x.title);if(title===null)return;const category=prompt("Document category:",x.category);if(category===null)return;const note=prompt("Notes:",x.note||"");if(note===null)return;if(!title.trim()){alert("Document title is required.");return}const rows=read(KEYS.docs),i=rows.findIndex(v=>v.created===x.created);if(i<0)return;rows[i]={...rows[i],title:title.trim(),category:category.trim(),note:note.trim(),updated:Date.now()};if(!write(KEYS.docs,rows)){alert("Could not update document reference.");return}renderDocs()});const del=document.createElement("button");del.className="transaction-delete";del.type="button";del.textContent="Delete";del.addEventListener("click",()=>{if(!confirm("Delete this document reference from this browser?"))return;write(KEYS.docs,read(KEYS.docs).filter(v=>v.created!==x.created));renderDocs();metrics()});actions.append(edit,del);el.append(actions);return el})}
["entry-search","client-search","doc-search"].forEach((id,i)=>$(id).addEventListener("input",[renderEntries,renderClients,renderDocs][i]));
$("entry-date").value=new Date().toISOString().slice(0,10);
$("daybook-attachment").addEventListener("change",()=>{$("attachment-name").textContent=$("daybook-attachment").files[0]?.name||"No attachment selected."});
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;let recognition=null;
if(SpeechRecognition){recognition=new SpeechRecognition();recognition.continuous=true;recognition.interimResults=true;recognition.onresult=e=>{let s="";for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)s+=e.results[i][0].transcript+" ";if(s){const f=$("entry-text");f.value+=(f.value.trim()?" ":"")+s.trim()}};recognition.onerror=e=>{$("voice-status").textContent="Voice recognition issue: "+e.error+". Check browser microphone permission or type the note."; $("voice-start").disabled=false;$("voice-stop").disabled=true};recognition.onend=()=>{$("voice-start").disabled=false;$("voice-stop").disabled=true}}
$("voice-start").addEventListener("click",()=>{if(!recognition){$("voice-status").textContent="Speech recognition is not supported here. Open this app in a supported browser such as Chrome and allow microphone access.";return}try{recognition.lang=$("voice-language").value;recognition.start();$("voice-status").textContent="Listening… speak your entry.";$("voice-start").disabled=true;$("voice-stop").disabled=false}catch{$("voice-status").textContent="Could not start. Check microphone permission and try again."}});
$("voice-stop").addEventListener("click",()=>recognition?.stop());
$("save-entry").addEventListener("click",()=>{const text=$("entry-text").value.trim(),date=$("entry-date").value;if(!text||!date){$("voice-status").textContent="Add notes and choose a date before saving.";return}const attachment=$("daybook-attachment").files[0]?.name||"";const a=read(KEYS.entries);a.push({date,type:$("entry-type").value,text,attachment,created:Date.now()});if(!write(KEYS.entries,a)){$("voice-status").textContent="Browser storage is full. Remove old entries or use shorter notes.";return}$("entry-text").value="";$("daybook-attachment").value="";$("attachment-name").textContent="No attachment selected.";$("voice-status").textContent="Entry saved in this browser.";renderEntries();metrics()});
$("save-client").addEventListener("click",()=>{const name=$("client-name").value.trim();if(!name){alert("Please enter a client or company name.");return}const a=read(KEYS.clients),idx=a.findIndex(c=>c.id===editingClientId),previous=idx>=0?a[idx]:{};const record={...previous,id:editingClientId||("client-"+Date.now()+"-"+Math.random().toString(36).slice(2,8)),name,person:$("client-person").value.trim(),phone:$("client-phone").value.trim(),email:$("client-email").value.trim(),address:$("client-address").value.trim(),need:$("client-need").value.trim(),fee:$("client-fee").value,payment:$("client-payment").value,history:$("client-history").value.trim(),notes:$("client-notes").value.trim(),followup:$("client-followup").value,status:$("client-status").value,created:previous.created||Date.now(),payments:previous.payments||[],updated:Date.now()};if(idx>=0)a[idx]=record;else a.push(record);if(!write(KEYS.clients,a)){alert("Could not save. Browser storage may be full.");return}resetClientForm();renderClients();metrics()});
$("cancel-client-edit").addEventListener("click",resetClientForm);
$("save-doc").addEventListener("click",()=>{const title=$("doc-title").value.trim();if(!title){alert("Please enter a document title.");return}const a=read(KEYS.docs);a.push({title,category:$("doc-category").value,note:$("doc-note").value.trim(),file:$("doc-file").files[0]?.name||"",created:Date.now()});if(!write(KEYS.docs,a)){alert("Could not save. Browser storage may be full.");return}["doc-title","doc-note","doc-file"].forEach(id=>$(id).value="");renderDocs();metrics()});
function update(){ $("art-kind").textContent=$("kind").value.toUpperCase();$("art-head").textContent=$("headline").value.trim()||"Your next opportunity starts here";$("art-sub").textContent=$("subline").value.trim();$("art-contact").textContent=$("contact").value.trim();$("art").className="art theme-"+$("theme").value}
$("update").addEventListener("click",update);["kind","headline","subline","contact","theme"].forEach(id=>$(id).addEventListener("input",update));
function caption(){return $("headline").value+"\n\n"+$("subline").value+"\n\n"+$("contact").value+"\n\n#OASIS #CareerOpportunities #PlacementServices"}
$("copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(caption());$("copy").textContent="Copied!";setTimeout(()=>$("copy").textContent="Copy caption",1400)}catch{prompt("Copy your caption:",caption())}});
$("download").addEventListener("click",()=>{const colors={midnight:["#101e35","#1c4770","#26718a"],teal:["#0e353c","#176a70","#61a99c"],sand:["#34302b","#76644d","#b99b72"]}[$("theme").value];const e=escapeHTML;const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="'+colors[0]+'"/><stop offset=".7" stop-color="'+colors[1]+'"/><stop offset="1" stop-color="'+colors[2]+'"/></linearGradient></defs><rect width="1080" height="1080" fill="url(#g)"/><circle cx="1000" cy="300" r="340" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="2"/><text x="82" y="130" fill="white" font-family="Arial" font-size="38" font-weight="bold">OASIS</text><text x="82" y="165" fill="#d2e1ee" font-family="Arial" font-size="16">SECURITY &amp; PLACEMENT</text><text x="82" y="390" fill="#b5d8f1" font-family="Arial" font-size="22">'+e($("kind").value.toUpperCase())+'</text><foreignObject x="78" y="430" width="900" height="300"><div xmlns="http://www.w3.org/1999/xhtml" style="font:800 82px/1.08 Arial;color:white">'+e($("headline").value)+'</div></foreignObject><foreignObject x="82" y="760" width="820" height="110"><div xmlns="http://www.w3.org/1999/xhtml" style="font:27px/1.5 Arial;color:#d9e5ef">'+e($("subline").value)+'</div></foreignObject><rect x="82" y="900" width="850" height="66" rx="8" fill="none" stroke="#fff" stroke-opacity=".7"/><text x="108" y="941" fill="white" font-family="Arial" font-size="20">'+e($("contact").value)+'</text><text x="82" y="1035" fill="#c8d8e8" font-family="Arial" font-size="15">PEOPLE • TRUST • OPPORTUNITY</text></svg>';const url=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}));const a=document.createElement("a");a.href=url;a.download="oasis-social-post.svg";a.click();URL.revokeObjectURL(url)});
$("schedule-post").addEventListener("click",()=>{const a=read(KEYS.posts);a.push({date:new Date().toISOString().slice(0,10),time:"19:00",caption:caption(),headline:$("headline").value,created:Date.now()});write(KEYS.posts,a);$("post-status").textContent="Saved as a 7 PM reminder in this browser. It will not publish automatically or send a notification."});
$("assistant-search").addEventListener("click",()=>{const q=$("assistant-query").value.toLowerCase().trim();if(!q){$("assistant-results").innerHTML='<p class="empty-state">Enter a search term first.</p>';return}const matches=[];read(KEYS.entries).forEach(x=>{if((x.text+" "+x.date+" "+x.type).toLowerCase().includes(q))matches.push({title:"Day Book · "+x.date,meta:x.type,body:x.text})});read(KEYS.clients).forEach(x=>{if((x.name+" "+x.person+" "+x.contact+" "+x.phone+" "+x.email+" "+x.address+" "+x.need+" "+x.status+" "+x.payment+" "+x.history+" "+(x.payments||[]).map(p=>p.reference+" "+p.note).join(" ")).toLowerCase().includes(q))matches.push({title:"Client · "+x.name,meta:x.status,body:[x.person,x.contact,x.need,x.followup].filter(Boolean).join(" · ")})});read(KEYS.docs).forEach(x=>{if((x.title+" "+x.category+" "+x.note).toLowerCase().includes(q))matches.push({title:"Document · "+x.title,meta:x.category,body:x.note})});renderList("assistant-results",matches,"No matching saved records.",x=>card(x.title,x.meta,x.body))});
$("assistant-query").addEventListener("keydown",e=>{if(e.key==="Enter")$("assistant-search").click()});
renderEntries();renderClients();renderDocs();metrics();update();

// Workspace-wide Oasis Assistant (local command router; no external AI service).
const assistantPanel=$("oasis-assistant-panel");
const chatLog=$("oasis-chat-log");
let assistantRecognition=null,assistantListening=false;
const ASSISTANT_PREFS_KEY="oasis_assistant_voice_prefs_v1";
function loadAssistantPrefs(){try{return JSON.parse(localStorage.getItem(ASSISTANT_PREFS_KEY)||"{}")}catch{return {}}}
const assistantPrefs=loadAssistantPrefs();
function assistantSay(message,speak=true){
  const p=document.createElement("p");p.className="assistant-bubble";p.textContent=message;chatLog.append(p);chatLog.scrollTop=chatLog.scrollHeight;
  if(speak&&window.speechSynthesis){
    window.speechSynthesis.cancel();
    const utterance=new SpeechSynthesisUtterance(message);
    utterance.lang=$("oasis-voice-language").value;
    const preferredVoice=assistantPrefs.voiceURI;
    const voice=window.speechSynthesis.getVoices().find(v=>v.voiceURI===preferredVoice)||window.speechSynthesis.getVoices().find(v=>v.lang.toLowerCase()===$("oasis-voice-language").value.toLowerCase())||window.speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith($("oasis-voice-language").value.slice(0,2).toLowerCase()));
    if(voice)utterance.voice=voice;
    window.speechSynthesis.speak(utterance);
  }
}

const voiceLanguageSelect=$("oasis-voice-language");
if(assistantPrefs.language)voiceLanguageSelect.value=assistantPrefs.language;
voiceLanguageSelect.addEventListener("change",()=>{assistantPrefs.language=voiceLanguageSelect.value;localStorage.setItem(ASSISTANT_PREFS_KEY,JSON.stringify(assistantPrefs));assistantSay("I will use "+voiceLanguageSelect.options[voiceLanguageSelect.selectedIndex].text+" for spoken replies.");});
if(window.speechSynthesis){window.speechSynthesis.onvoiceschanged=()=>{const voices=window.speechSynthesis.getVoices();if(!assistantPrefs.voiceURI){const v=voices.find(x=>x.lang.toLowerCase()===voiceLanguageSelect.value.toLowerCase())||voices.find(x=>x.lang.toLowerCase().startsWith(voiceLanguageSelect.value.slice(0,2).toLowerCase()));if(v){assistantPrefs.voiceURI=v.voiceURI;localStorage.setItem(ASSISTANT_PREFS_KEY,JSON.stringify(assistantPrefs));}}};}
function assistantOpen(){assistantPanel.classList.remove("hidden");$("oasis-command").focus()}
function assistantVoiceStatus(message){$("oasis-voice-status").textContent=message}
function stopAssistantListening(){
  if(assistantRecognition&&assistantListening){try{assistantRecognition.stop()}catch{}}
  assistantListening=false;$("oasis-voice").disabled=false;$("oasis-stop-listening").disabled=true;
}
$("oasis-assistant-toggle").addEventListener("click",assistantOpen);
$("oasis-assistant-close").addEventListener("click",()=>{stopAssistantListening();assistantPanel.classList.add("hidden")});
$("oasis-stop-speaking").addEventListener("click",()=>window.speechSynthesis?.cancel());
$("oasis-stop-listening").addEventListener("click",()=>{stopAssistantListening();assistantVoiceStatus("Voice listening stopped.")});
function assistantWorkspaceData(){
 const collections=[
  ["Day Book",read(KEYS.entries)],["Clients",read(KEYS.clients)],["Office documents",read(KEYS.docs)],
  ["Workers",read(WORKERS_KEY)],["Vendor groups",read(VENDOR_GROUPS_KEY)],["Vendor ledger entries",read(VENDOR_LEDGER_KEY)],
  ["Vendor invoices",read(VENDOR_BILLS_KEY)],["Money transactions",read(LEDGER_KEY)],["Scans",read(SCANS_KEY)]
 ];
 const clients=read(KEYS.clients),bills=read(VENDOR_BILLS_KEY),vendorRows=read(VENDOR_GROUPS_KEY),workers=read(WORKERS_KEY);
 const vendorNames=[...new Set(vendorRows.map(x=>(x.vendor||"").trim()).filter(Boolean))];
 const clientFees=clients.reduce((n,x)=>n+(Number(x.fee)||0),0);
 const clientReceived=clients.reduce((n,x)=>n+(x.payments||[]).reduce((s,p)=>s+(Number(p.amount)||0),0),0);
 const billAmount=bills.reduce((n,x)=>n+(Number(x.amount)||0),0);
 const billPaid=bills.reduce((n,x)=>n+(Number(x.paid)||0),0);
 const ledger=read(LEDGER_KEY);
 const ledgerIn=ledger.filter(x=>x.type==="in").reduce((n,x)=>n+(Number(x.amount)||0),0);
 const ledgerOut=ledger.filter(x=>x.type==="out").reduce((n,x)=>n+(Number(x.amount)||0),0);
 return {collections,clients,bills,vendorRows,workers,vendorNames,clientFees,clientReceived,billAmount,billPaid,ledger,ledgerIn,ledgerOut};
}
function assistantOfficeReport(){
 const d=assistantWorkspaceData();
 const countLine=d.collections.map(([name,rows])=>name+": "+rows.length).join("; ");
 const cash=$("ledger-cash")?.textContent||"not available",bank=$("ledger-bank")?.textContent||"not available";
 return "OASIS workspace analysis. "+countLine+". Unique vendors: "+d.vendorNames.length+". Client fees recorded: "+money(d.clientFees)+", client payments received: "+money(d.clientReceived)+", calculated client balance: "+money(Math.max(0,d.clientFees-d.clientReceived))+". Vendor invoices: "+d.bills.length+", billed: "+money(d.billAmount)+", paid: "+money(d.billPaid)+", outstanding: "+money(Math.max(0,d.billAmount-d.billPaid))+". Money ledger receipts: "+money(d.ledgerIn)+", payments out: "+money(d.ledgerOut)+". Current recorded cash: "+cash+", bank: "+bank+". This is a summary of records saved in the app, not a bank verification or an audit.";
}
function assistantSearchAll(term){
 const q=term.toLowerCase(),d=assistantWorkspaceData(),matches=[];
 const add=(kind,rows,getTitle,getBody)=>rows.forEach(x=>{
  const hay=JSON.stringify(x).toLowerCase();
  if(hay.includes(q)&&matches.length<8)matches.push(kind+": "+getTitle(x)+(getBody(x)?" — "+getBody(x):""));
 });
 add("Client",d.clients,x=>x.name||"Unnamed client",x=>x.status||"");
 add("Worker",d.workers,x=>x.name||"Unnamed worker",x=>[x.role,x.place].filter(Boolean).join(", "));
 add("Vendor",d.vendorRows,x=>x.vendor||"Unnamed vendor",x=>[x.group,x.arrivalDate].filter(Boolean).join(", "));
 add("Invoice",d.bills,x=>(x.vendor||"Vendor")+" "+(x.invoiceNo||""),x=>"Due "+money(Math.max(0,(Number(x.amount)||0)-(Number(x.paid)||0))));
 add("Day Book",read(KEYS.entries),x=>x.type+" · "+x.date,x=>x.text);
 add("Office document",read(KEYS.docs),x=>x.title||"Untitled document",x=>x.category||"");
 add("Vendor ledger",read(VENDOR_LEDGER_KEY),x=>(x.vendor||"Vendor")+" · "+x.date,x=>x.type+" "+money(x.amount));
 add("Money transaction",d.ledger,x=>(x.party||"Transaction")+" · "+x.date,x=>x.type+" "+money(x.amount));
 return matches;
}
function assistantCommand(raw){
  const text=raw.trim(),q=text.toLowerCase();
  if(!text)return;
  const say=m=>assistantSay(m,true);
  const openDaybook=target=>{
    go("daybook");
    if(target){const el=$(target);if(el){el.scrollIntoView({behavior:"smooth",block:"start"});}}
  };
  const routes=[
    {keys:["dashboard","home"],id:"dashboard",label:"Dashboard"},
    {keys:["post studio","create a post","make a post","social post"],id:"studio",label:"Post Studio"},
    {keys:["day book","daybook","daily log"],id:"daybook",label:"Smart Day Book"},
    {keys:["client records","clients","client register"],id:"clients",label:"Client Records"},
    {keys:["worker records","workers","staff register"],id:"workers",label:"Worker Records"},
    {keys:["vendor records","vendors","vendor groups","vendor register"],id:"vendors",label:"Vendor & Group Records"},
    {keys:["bills","invoices","bills and invoices"],id:"bills",label:"Bills & Invoices"},
    {keys:["scan","scan and upload","upload"],id:"scan",label:"Scan & Upload"},
    {keys:["data center","data centre","office files","documents"],id:"data",label:"Office Data Center"},
    {keys:["master control","administrators","team chat"],id:"master",label:"Master Control"},
    {keys:["search","find records","office search"],id:"assistant",label:"Oasis AI Search"}
  ];
  const route=routes.find(r=>r.keys.some(k=>q==="open "+k||q==="go to "+k||q==="show "+k||q===k));
  if(route){go(route.id);say("Opening "+route.label+".");return}
  if(q.includes("analy")||q.includes("full office report")||q.includes("all data summary")||q.includes("analyse all")||q.includes("analyze all")){
    say(assistantOfficeReport());return
  }
  if(q.includes("pending vendor bill")||q.includes("unpaid invoice")||q.includes("outstanding invoice")){
    const pending=read(VENDOR_BILLS_KEY).filter(x=>(Number(x.amount)||0)>(Number(x.paid)||0)).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
    if(!pending.length){say("There are no vendor invoices with an outstanding balance in the saved records.");return}
    const details=pending.slice(0,6).map(x=>(x.vendor||"Vendor")+" invoice "+(x.invoiceNo||"without number")+" has "+money(Math.max(0,(Number(x.amount)||0)-(Number(x.paid)||0)))+" due").join("; ");
    say("I found "+pending.length+" invoices with outstanding balances. "+details+". Review the Bills and Invoices section for details.");return
  }
  if(q.includes("how many worker")||q.includes("worker count")||q.includes("staff count")){
    const workers=read(WORKERS_KEY);say("There are "+workers.length+" worker records saved in OASIS.");return
  }
  if(q.includes("how many vendor")||q.includes("vendor count")){
    const names=[...new Set(read(VENDOR_GROUPS_KEY).map(x=>(x.vendor||"").trim()).filter(Boolean))];say("There are "+names.length+" unique vendors in "+read(VENDOR_GROUPS_KEY).length+" vendor group records.");return
  }
  if(q.startsWith("search all ")||q.startsWith("find in all ")||q.startsWith("find record ")||q.startsWith("search record ")){
    const term=text.replace(/^(search all|find in all|find record|search record)\s+/i,"").trim();
    if(!term){say("Tell me a name or word to search for.");return}
    const matches=assistantSearchAll(term);
    say(matches.length?"I found "+matches.length+" matching records. "+matches.join(". "):"I couldn't find "+term+" in the saved OASIS records.");return
  }
  if(q.includes("help")||q==="what can you do"){
    say("I am OASIS, your personal office assistant. I can open Dashboard, Post Studio, Smart Day Book, Client Records, Worker Records, Vendor Records, Bills & Invoices, Scan & Upload, Office Data Center and Master Control. I can search saved records, analyse totals, count workers and vendors, list unpaid invoices, prepare client and money forms, add Day Book notes, and speak office summaries. I only perform the commands listed here; I am not yet a full general-purpose AI and I cannot operate your phone or external apps. Try: prepare new client Acme, read office summary, read payment summary, prepare cash received 500, or add note followed by your note.");return
  }
  if(q.startsWith("prepare new client")||q.startsWith("add new client")){
    const name=text.replace(/^(prepare new client|add new client)\s*/i,"").trim();
    go("clients");resetClientForm();
    if(name)$("client-name").value=name;
    $("client-name").focus();
    say(name?"I opened a new client form for "+name+". Add only details you are authorised to store, review them, and tap Save client record.":"I opened a blank client form. Enter the details and save when ready.");return
  }
  if(q.startsWith("search client ")||q.startsWith("find client ")){
    const term=text.replace(/^(search client|find client)\s+/i,"").trim();
    go("clients");$("client-search").value=term;$("client-search").dispatchEvent(new Event("input"));
    const count=$("clients-list").querySelectorAll(".client-record").length;
    say(count?"I found "+count+" matching client records. They are displayed in Client Records.":"I could not find a matching client record.");return
  }
  if(q.includes("read payment summary")||q.includes("payment summary")||q.includes("client payment summary")){
    const clients=read(KEYS.clients);
    const fees=clients.reduce((n,c)=>n+(Number(c.fee)||0),0);
    const received=clients.reduce((n,c)=>n+(c.payments||[]).reduce((s,p)=>s+(Number(p.amount)||0),0),0);
    const pending=Math.max(0,fees-received);
    say("Across "+clients.length+" client records, agreed fees total "+money(fees)+", payments recorded total "+money(received)+", and the calculated remaining amount is "+money(pending)+". Please verify this summary against your accounts.");return
  }
  if(q.includes("read office summary")||q.includes("office summary")||q==="what is happening in the office"){
    const clients=read(KEYS.clients),entries=read(KEYS.entries),docs=read(KEYS.docs);
    const cash=$("ledger-cash")?.textContent||"not available",bank=$("ledger-bank")?.textContent||"not available";
    say("Here is your office summary. You have "+clients.length+" client records, "+entries.length+" Day Book entries, and "+docs.length+" document references. Recorded cash in hand is "+cash+" and recorded bank balance is "+bank+". These are local browser records, not a verified bank feed.");return
  }
  if(q.includes("cash in hand")||q.includes("cashbook")||q.includes("cash book")){
    openDaybook("cash-in-hand-section");say("Opening the Cash in Hand section.");return
  }
  if(q.includes("money in")||q.includes("money out")||q.includes("bank ledger")||q.includes("transactions")||q.includes("cash and bank")){
    openDaybook("money-list");say("Opening Money In and Money Out. You can review the ledger and transaction history.");return
  }
  if(q.includes("read balance")||q.includes("show balance")||q.includes("cash balance")||q.includes("bank balance")||q.includes("how much cash")||q.includes("how much money")){
    const cash=$("ledger-cash")?.textContent||"not available",bank=$("ledger-bank")?.textContent||"not available";
    const received=$("ledger-in")?.textContent||"not available",paid=$("ledger-out")?.textContent||"not available";
    say("Your current recorded cash in hand is "+cash+". Your recorded bank balance is "+bank+". Total received is "+received+" and total paid out is "+paid+". Please verify these figures against your actual records.");return
  }
  if(q.startsWith("prepare ")||q.startsWith("fill transaction ")||q.startsWith("record ")){
    const amountMatch=text.match(/(?:₹|rs\.?\s*)?([0-9]+(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)/i);
    const amount=amountMatch?Number(amountMatch[1].replace(/,/g,"")):NaN;
    const account=/\bbank\b|\bupi\b|\btransfer\b/i.test(text)?"bank":"cash";
    const type=/\bpaid\b|\bpayment\b|\bsent\b|\bout\b/i.test(text)?"out":"in";
    if(!Number.isFinite(amount)||amount<=0){openDaybook("money-amount");say("Tell me the amount, for example: prepare cash received 500.");return}
    $("money-type").value=type;$("money-account").value=account;$("money-amount").value=amount;
    $("money-party").value=text.replace(/^(prepare|fill transaction|record)\s+/i,"").replace(/(?:₹|rs\.?\s*)?[0-9]+(?:,[0-9]{3})*(?:\.[0-9]{1,2})?/i,"").replace(/\b(cash|bank|upi|received|receive|paid|payment|sent|money|in|out)\b/ig,"").trim();
    $("money-type").dispatchEvent(new Event("change"));openDaybook("money-amount");
    say("I prepared a "+(type==="in"?"money received":"money paid")+" entry of "+money(amount)+" from "+account+". Please check the details and tap Save transaction yourself.");return
  }
  if(q.startsWith("add note ")||q.startsWith("save note ")||q.startsWith("day book note ")){
    const note=text.replace(/^(add note|save note|day book note)\s+/i,"").trim();
    if(!note){go("daybook");say("Please enter the note in Smart Day Book.");return}
    const entries=read(KEYS.entries);entries.push({date:new Date().toISOString().slice(0,10),type:"Daily activity",text:note,attachment:"",created:Date.now()});
    if(write(KEYS.entries,entries)){renderEntries();metrics();go("daybook");say("I saved that note in today's Smart Day Book on this device.");}else say("I couldn't save the note. Browser storage may be full.");return
  }
  if(q.startsWith("search ")||q.startsWith("find ")){
    const term=text.replace(/^(search|find)\s+/i,"").trim();
    if(!term){say("Tell me what word or name to search for.");return}
    go("assistant");$("assistant-query").value=term;$("assistant-search").click();
    const count=$("assistant-results").querySelectorAll(".entry-card").length;
    say(count?"I found "+count+" matching saved records. Results are on Oasis AI Search.":"I couldn't find a matching saved record. Results are on Oasis AI Search.");return
  }
  if(q.includes("summary")||q.includes("how many")||q.includes("status")){
    say(assistantOfficeReport());return
  }
  if(q.includes("post")||q.includes("hiring")||q.includes("recruitment")){go("studio");say("Post Studio is open. Add your headline and message, then preview the artwork.");return}
  if(q.includes("client")){go("clients");if(q.includes("add")||q.includes("new"))$("client-name").focus();say("Client Records is open. You can add or search client records.");return}
  if(q.includes("day book")||q.includes("daybook")||q.includes("note")||q.includes("meeting")){go("daybook");say("Smart Day Book is open. You can type or dictate an entry.");return}
  if(q.includes("document")||q.includes("file")||q.includes("data center")||q.includes("data centre")){go("data");say("Office Data Center is open.");return}
  say("I didn't recognize that command. Say help to hear what I can do.");
}
function sendAssistantCommand(){
  const input=$("oasis-command"),value=input.value.trim();if(!value)return;
  const p=document.createElement("p");p.className="assistant-user-bubble";p.textContent=value;chatLog.append(p);input.value="";assistantCommand(value)
}
$("oasis-send").addEventListener("click",sendAssistantCommand);
$("oasis-command").addEventListener("keydown",e=>{if(e.key==="Enter")sendAssistantCommand()});
$("oasis-voice").addEventListener("click",()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){assistantVoiceStatus("Speech recognition is not available in this app/browser. Try opening the app in Chrome and allow microphone access, or type your command.");assistantSay("I can't access speech recognition here. You can still type a command.");return}
  if(assistantListening)return;
  try{
    assistantRecognition=new SR();assistantRecognition.lang=$("oasis-voice-language").value;assistantRecognition.continuous=false;assistantRecognition.interimResults=true;assistantListening=true;
    $("oasis-voice").disabled=true;$("oasis-stop-listening").disabled=false;assistantVoiceStatus("Listening… speak a short command.");
    assistantRecognition.onresult=e=>{
      let finalText="",interim="";
      for(let i=e.resultIndex;i<e.results.length;i++){if(e.results[i].isFinal)finalText+=e.results[i][0].transcript;else interim+=e.results[i][0].transcript}
      if(interim)assistantVoiceStatus("Hearing: "+interim);
      if(finalText.trim()){
        const heard=finalText.trim();$("oasis-command").value=heard;
        const p=document.createElement("p");p.className="assistant-user-bubble";p.textContent=heard;chatLog.append(p);
        assistantVoiceStatus("Heard: "+heard);assistantCommand(heard)
      }
    };
    assistantRecognition.onerror=e=>{assistantVoiceStatus("Microphone / speech error: "+e.error+". Check app microphone permission or use Chrome. You can type commands too.");assistantListening=false;$("oasis-voice").disabled=false;$("oasis-stop-listening").disabled=true};
    assistantRecognition.onend=()=>{assistantListening=false;$("oasis-voice").disabled=false;$("oasis-stop-listening").disabled=true;if($("oasis-voice-status").textContent.startsWith("Listening"))assistantVoiceStatus("Listening ended. Tap Talk to Oasis to try again.")};
    assistantRecognition.start();
  }catch{assistantListening=false;$("oasis-voice").disabled=false;$("oasis-stop-listening").disabled=true;assistantVoiceStatus("Could not start microphone. Check microphone permission, then try again.")}
});



/* Cash and bank ledger: local prototype accounting only. */
const LEDGER_KEY="oasis_money_ledger_v1", OPENING_KEY="oasis_money_opening_v1";
const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:2}).format(Number(n)||0);
const opening=()=>{try{return JSON.parse(localStorage.getItem(OPENING_KEY)||'{"cash":0,"bank":0}')}catch{return {cash:0,bank:0}}};
function ledgerRows(){try{return JSON.parse(localStorage.getItem(LEDGER_KEY)||"[]")}catch{return []}}
function deleteLedgerTransaction(id){
 if(!confirm("Delete this transaction? The cash and bank balances will be recalculated."))return;
 const next=ledgerRows().filter(t=>(t.id||String(t.created))!==id);
 try{localStorage.setItem(LEDGER_KEY,JSON.stringify(next));$("money-status").textContent="Transaction deleted. Balances have been recalculated.";renderLedger();renderCashbook()}catch{$("money-status").textContent="Could not delete transaction. Browser storage may be full."}
}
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
  const item=card(label+" · "+money(t.amount),t.date+" · "+(t.account==="cash"?"Cash":"Bank")+" · "+signed,detail);
  const actions=document.createElement("div");actions.className="actions";const edit=document.createElement("button");edit.className="secondary";edit.type="button";edit.textContent="Edit";edit.addEventListener("click",()=>{const date=prompt("Transaction date (YYYY-MM-DD):",t.date);if(date===null)return;const amount=Number(prompt("Amount (₹):",String(t.amount)));if(!Number.isFinite(amount)||amount<=0){alert("Enter a valid amount greater than zero.");return}const party=prompt("Client, supplier or purpose:",t.party||"");if(party===null)return;const note=prompt("Description / note:",t.note||"");if(note===null)return;const rows=ledgerRows(),i=rows.findIndex(v=>(v.id||String(v.created))===(t.id||String(t.created)));if(i<0)return;rows[i]={...rows[i],date:date.trim(),amount,party:party.trim(),note:note.trim(),updated:Date.now()};try{localStorage.setItem(LEDGER_KEY,JSON.stringify(rows));renderLedger();renderCashbook()}catch{alert("Could not update transaction.")}});const del=document.createElement("button");del.className="transaction-delete";del.type="button";del.textContent="Delete";del.setAttribute("aria-label","Delete transaction");del.addEventListener("click",()=>deleteLedgerTransaction(t.id||String(t.created)));actions.append(edit,del);item.append(actions);return item;
 });
}
$("money-date").value=new Date().toISOString().slice(0,10);
$("save-opening").addEventListener("click",()=>{
 const cash=Number($("opening-cash").value),bank=Number($("opening-bank").value);
 if(!Number.isFinite(cash)||!Number.isFinite(bank)||cash<0||bank<0){$("money-status").textContent="Enter valid opening balances (zero or higher).";return}
 try{localStorage.setItem(OPENING_KEY,JSON.stringify({cash,bank}));$("money-status").textContent="Opening balances saved on this device.";renderLedger();renderCashbook()}catch{$("money-status").textContent="Could not save balances. Browser storage may be full."}
});
$("money-type").addEventListener("change",()=>{
 const transfer=$("money-type").value==="transfer";
 $("money-party").placeholder=transfer?"Transfer reference (optional)":"Client, supplier or purpose";
 $("money-account").previousElementSibling.textContent=transfer?"Transfer from account":"Account / method";
});
$("save-money").addEventListener("click",()=>{
 const amount=Number($("money-amount").value),date=$("money-date").value,type=$("money-type").value,account=$("money-account").value;
 if(!date||!Number.isFinite(amount)||amount<=0){$("money-status").textContent="Enter a valid date and amount greater than zero.";return}
 const rows=ledgerRows();rows.push({id:"money-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),date,type,account,amount,party:$("money-party").value.trim(),note:$("money-note").value.trim(),created:Date.now()});
 try{localStorage.setItem(LEDGER_KEY,JSON.stringify(rows));$("money-amount").value="";$("money-party").value="";$("money-note").value="";$("money-status").textContent="Transaction saved. Balances have been recalculated.";renderLedger();renderCashbook()}catch{$("money-status").textContent="Could not save transaction. Browser storage may be full."}
});
$("money-search").addEventListener("input",renderLedger);
renderLedger();
renderCashbook();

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
  const item=card(label+" · "+money(t.amount),t.date+" · "+sign,[t.party,t.note].filter(Boolean).join(" · "));
  const del=document.createElement("button");del.className="transaction-delete";del.type="button";del.textContent="Delete";del.setAttribute("aria-label","Delete transaction");del.addEventListener("click",()=>deleteLedgerTransaction(t.id||String(t.created)));item.append(del);return item;
 });
}
$("cashbook-add-in").addEventListener("click",()=>{$("money-type").value="in";$("money-account").value="cash";$("money-type").dispatchEvent(new Event("change"));$("money-amount").focus();$("money-status").textContent="Enter the cash received in the transaction form above, then save it."});
$("cashbook-add-out").addEventListener("click",()=>{$("money-type").value="out";$("money-account").value="cash";$("money-type").dispatchEvent(new Event("change"));$("money-amount").focus();$("money-status").textContent="Enter the cash payment in the transaction form above, then save it."});
$("cashbook-search").addEventListener("input",renderCashbook);


/* Master Control prototype: three equal administrator profiles and local-only team chat. */
const MASTER_CHAT_KEY="oasis_master_chat_v1",MASTER_NAMES_KEY="oasis_master_names_v1";
function renderMasterChat(){
 const log=$("master-chat-log");if(!log)return;
 let messages=[];try{messages=JSON.parse(localStorage.getItem(MASTER_CHAT_KEY)||"[]")}catch{}
 log.textContent="";
 if(!messages.length){const p=document.createElement("p");p.className="empty-state";p.textContent="No messages yet. This prototype chat is saved only on this device.";log.append(p);return}
 messages.slice(-100).forEach(m=>{const p=document.createElement("p");p.className="master-chat-message";const b=document.createElement("b");b.textContent=m.sender+" · ";const t=document.createElement("time");t.textContent=new Date(m.created).toLocaleString("en-IN");const body=document.createElement("span");body.textContent=m.text;p.append(b,t,document.createElement("br"),body);log.append(p)});
 log.scrollTop=log.scrollHeight;
}
function saveMasterNames(){
 const names=[1,2,3].map(n=>$("admin-name-"+n)?.value.trim()||"Administrator "+n);
 try{localStorage.setItem(MASTER_NAMES_KEY,JSON.stringify(names))}catch{}
}
try{const saved=JSON.parse(localStorage.getItem(MASTER_NAMES_KEY)||"[]");[1,2,3].forEach(n=>{if($("admin-name-"+n)&&saved[n-1])$("admin-name-"+n).value=saved[n-1]})}catch{}
[1,2,3].forEach(n=>$("admin-name-"+n)?.addEventListener("change",saveMasterNames));
$("master-chat-send")?.addEventListener("click",()=>{
 const input=$("master-chat-message"),message=input.value.trim();if(!message)return;
 let messages=[];try{messages=JSON.parse(localStorage.getItem(MASTER_CHAT_KEY)||"[]")}catch{}
 messages.push({sender:$("master-chat-sender").value,text:message,created:Date.now()});
 try{localStorage.setItem(MASTER_CHAT_KEY,JSON.stringify(messages));input.value="";renderMasterChat()}catch{alert("Could not save message in this browser.")}
});
$("master-chat-message")?.addEventListener("keydown",e=>{if(e.key==="Enter")$("master-chat-send").click()});
renderMasterChat();


/* No-API ChatGPT handoff: shares only the text the user explicitly types here. */
function buildChatGPTPrompt(){
 const request=$("chatgpt-request").value.trim();
 if(!request){$("chatgpt-share-status").textContent="Type a question or describe the entry you want help preparing.";return ""}
 return [
  "I am using the Oasis Office Management app for Oasis Security and Placement Services.",
  "Help me prepare the information or steps for this request. Do not assume you can access my Oasis app or database.",
  "If preparing a record, return a clearly labelled, copy-ready draft and identify any missing fields. Do not invent names, dates, amounts or payment details.",
  "I will review the result and enter it into Oasis myself.",
  "",
  "My request:",
  request
 ].join("\n");
}
async function copyChatGPTPrompt(){
 const prompt=buildChatGPTPrompt();if(!prompt)return;
 try{
  if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(prompt)}
  else{
   const helper=document.createElement("textarea");helper.value=prompt;helper.style.position="fixed";helper.style.opacity="0";document.body.append(helper);helper.select();
   const copied=document.execCommand("copy");helper.remove();if(!copied)throw new Error("Clipboard unavailable");
  }
  $("chatgpt-share-status").textContent="Prompt copied. Open ChatGPT and paste it into a chat.";
 }catch{$("chatgpt-share-status").textContent="Copy was blocked by the browser. Select and copy the text manually."}
}
$("chatgpt-copy")?.addEventListener("click",copyChatGPTPrompt);
$("chatgpt-share")?.addEventListener("click",async()=>{
 const prompt=buildChatGPTPrompt();if(!prompt)return;
 try{
  if(navigator.share){
   await navigator.share({title:"Oasis request for ChatGPT",text:prompt});
   $("chatgpt-share-status").textContent="Share sheet opened. Choose ChatGPT to send your request.";
  }else{
   await copyChatGPTPrompt();
   window.open("https://chatgpt.com/","_blank","noopener");
  }
 }catch(error){
  if(error&&error.name==="AbortError"){$("chatgpt-share-status").textContent="Sharing cancelled. Your request remains here."}
  else{$("chatgpt-share-status").textContent="Sharing is unavailable. Use Copy prompt, then paste it into ChatGPT."}
 }
});


/* Scan & Upload: local OCR with explicit human review before saving. */
const SCANS_KEY="oasis_scans_v1";
let selectedScanFile=null;
let scanPreviewUrl=null;
function renderScanHistory(){
 const rows=read(SCANS_KEY).sort((a,b)=>b.created-a.created);
 renderList("scan-history",rows,"No scans saved yet.",s=>{
  const el=card(s.title||s.name||"Scanned document",new Date(s.created).toLocaleString("en-IN"),(s.category||"Other")+" · "+(s.text||"").slice(0,240));
  return el;
 });
}
$("scan-photo")?.addEventListener("change",()=>{
 const file=$("scan-photo").files?.[0];selectedScanFile=file||null;
 $("scan-read").disabled=!file;$("scan-save").disabled=true;$("scan-text").value="";
 if(scanPreviewUrl)URL.revokeObjectURL(scanPreviewUrl);
 if(file){scanPreviewUrl=URL.createObjectURL(file);$("scan-preview").src=scanPreviewUrl;$("scan-preview").classList.remove("hidden");$("scan-title").value=file.name.replace(/\.[^.]+$/,"");$("scan-status").textContent="Photo selected. Tap Read text from photo."}
 else{$("scan-preview").classList.add("hidden");$("scan-status").textContent="Choose a photo to begin."}
});
async function prepareOcrImage(file){
 const image=await createImageBitmap(file);
 const scale=Math.min(1,2600/Math.max(image.width,image.height));
 const canvas=document.createElement("canvas");
 canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
 const ctx=canvas.getContext("2d",{willReadFrequently:true});
 ctx.drawImage(image,0,0,canvas.width,canvas.height);
 const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
 for(let i=0;i<pixels.data.length;i+=4){
  const gray=0.299*pixels.data[i]+0.587*pixels.data[i+1]+0.114*pixels.data[i+2];
  const enhanced=Math.max(0,Math.min(255,(gray-128)*1.25+128));
  pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=enhanced;
 }
 ctx.putImageData(pixels,0,0);
 return await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
}
$("scan-read")?.addEventListener("click",async()=>{
 if(!selectedScanFile)return;
 if(!window.Tesseract||typeof Tesseract.createWorker!=="function"){
  $("scan-status").textContent="OCR engine is unavailable. Connect to the internet, close and reopen the app, then try again.";return
 }
 $("scan-read").disabled=true;$("scan-status").textContent="Preparing photo for text recognition…";
 let worker=null;
 try{
  const language=$("scan-language")?.value||"eng";
  const workerOptions={
   workerPath:"https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js",
   corePath:"https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1/tesseract-core.wasm.js",
   langPath:"https://tessdata.projectnaptha.com/4.0.0",
   logger:m=>{
    if(m.status==="loading language traineddata")$("scan-status").textContent="Downloading recognition language… "+Math.round((m.progress||0)*100)+"%";
    else if(m.status==="recognizing text")$("scan-status").textContent="Reading photo… "+Math.round((m.progress||0)*100)+"%";
    else if(m.status)$("scan-status").textContent=m.status+"…";
   }
  };
  worker=await Tesseract.createWorker(language,1,workerOptions);
  await worker.setParameters({preserve_interword_spaces:"1"});
  const imageBlob=await prepareOcrImage(selectedScanFile);
  const result=await worker.recognize(imageBlob);
  $("scan-text").value=(result.data.text||"").trim();
  $("scan-save").disabled=!$("scan-text").value.trim();
  $("scan-status").textContent=$("scan-text").value.trim()?"Text extracted. Correct names, dates and amounts before saving.":"No text found. Try a closer, sharper photo with the page flat and good lighting.";
 }catch(err){
  const reason=String(err?.message||err||"").slice(0,180);
  $("scan-status").textContent="Recognition failed: "+(reason||"OCR could not start")+". Check internet access and try again.";
 }finally{
  if(worker){try{await worker.terminate()}catch{}}
  $("scan-read").disabled=false;
 }
});
$("scan-text")?.addEventListener("input",()=>{$("scan-save").disabled=!$("scan-text").value.trim()});
$("scan-clear")?.addEventListener("click",()=>{
 selectedScanFile=null;$("scan-photo").value="";$("scan-text").value="";$("scan-title").value="";$("scan-preview").removeAttribute("src");$("scan-preview").classList.add("hidden");$("scan-read").disabled=true;$("scan-save").disabled=true;$("scan-status").textContent="Choose a photo to begin.";if(scanPreviewUrl)URL.revokeObjectURL(scanPreviewUrl);scanPreviewUrl=null;
});
$("scan-copy")?.addEventListener("click",async()=>{
 const text=$("scan-text").value.trim();if(!text){$("scan-save-status").textContent="There is no text to copy.";return}
 try{await navigator.clipboard.writeText(text);$("scan-save-status").textContent="Extracted text copied."}
 catch{$("scan-text").focus();$("scan-text").select();$("scan-save-status").textContent="Select the text above and copy it manually."}
});
function saveScanPhoto(id,file){
 return new Promise((resolve,reject)=>{
  if(!window.indexedDB||!file){resolve(false);return}
  const request=indexedDB.open("OasisScanStorage",1);
  request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains("photos"))request.result.createObjectStore("photos",{keyPath:"id"})};
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{const db=request.result;const tx=db.transaction("photos","readwrite");tx.objectStore("photos").put({id,name:file.name,type:file.type,blob:file,created:Date.now()});tx.oncomplete=()=>{db.close();resolve(true)};tx.onerror=()=>{db.close();reject(tx.error)}};
 });
}
$("scan-save")?.addEventListener("click",async()=>{
 const text=$("scan-text").value.trim(),title=$("scan-title").value.trim();
 if(!text){$("scan-save-status").textContent="Review and enter the extracted text first.";return}
 $("scan-save").disabled=true;$("scan-save-status").textContent="Saving the reviewed scan on this device…";
 const id="scan-"+Date.now();
 try{
  const photoSaved=await saveScanPhoto(id,selectedScanFile);
  const rows=read(KEYS.docs);rows.push({id,title:title||"Scanned document",category:$("scan-category").value,note:text,fileName:selectedScanFile?.name||"",photoStored:photoSaved,source:"Photo OCR · reviewed by user",created:Date.now()});
  if(!write(KEYS.docs,rows))throw new Error("storage");
  $("scan-save-status").textContent=photoSaved?"Reviewed text and original photo saved on this device in the Office Data Center index.":"Reviewed text saved on this device. Photo storage was unavailable.";
  renderScanHistory();metrics();
 }catch{$("scan-save-status").textContent="Could not save. Check available device storage and try again.";$("scan-save").disabled=false}
});
renderScanHistory();

 
/* OASIS Forms: customer agreements, worker records and affidavit drafts */
function saveOasisForm(type,fields){
 const clean=fields.map(([label,id])=>({label,value:($(id)?.value||"").trim()}));
 const required=clean.filter((f)=>f.required);
 const record={id:"form-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),type,fields:clean.map(({label,value})=>({label,value})),created:Date.now()};
 const requiredByType={"Customer Agreement":["Customer / company","Service / scope"],"Worker Record":["Worker full name"],"Affidavit Draft":["Affidavit type","Deponent / person's name","Declaration text"]};
 const missing=(requiredByType[type]||[]).filter(label=>!clean.find(f=>f.label===label)?.value);
 if(missing.length){alert("Please complete: "+missing.join(", "));return}
 const rows=read(KEYS.forms);rows.push(record);
 if(!write(KEYS.forms,rows)){alert("Could not save this form. Check device storage.");return}
 fields.forEach(([,id])=>{const el=$(id);if(el&&el.tagName!=="SELECT")el.value="";});
 renderOasisForms();
 alert(type+" saved in the OASIS Forms register on this device.");
}
function renderOasisForms(){
 const q=($("forms-search")?.value||"").toLowerCase();
 const all=read(KEYS.forms).sort((a,b)=>b.created-a.created);
 const shown=all.filter(x=>(x.type+" "+(x.fields||[]).map(f=>f.label+" "+f.value).join(" ")).toLowerCase().includes(q));
 if($("forms-count"))$("forms-count").textContent=all.length+" saved form"+(all.length===1?"":"s")+" · "+shown.length+" shown";
 renderList("forms-list",shown,"No matching forms found.",x=>{
  const el=document.createElement("article");el.className="entry-card";
  const h=document.createElement("b");h.textContent=x.type;
  const time=document.createElement("time");time.textContent="Saved "+new Date(x.created).toLocaleString("en-IN");
  const p=document.createElement("p");p.textContent=(x.fields||[]).filter(f=>f.value).map(f=>f.label+": "+f.value).join(" · ");
  const del=document.createElement("button");del.type="button";del.className="transaction-delete";del.textContent="Delete";
  del.addEventListener("click",()=>{if(!confirm("Delete this saved form?"))return;write(KEYS.forms,read(KEYS.forms).filter(v=>v.id!==x.id));renderOasisForms()});
  el.append(h,time,p,del);return el;
 });
}
$("save-customer-agreement")?.addEventListener("click",()=>saveOasisForm("Customer Agreement",[
 ["Customer / company","form-customer-name"],["Contact person","form-customer-contact"],["Address","form-customer-address"],["Service / scope","form-customer-service"],["Agreed fee (₹)","form-customer-fee"],["Start date","form-customer-start"],["End date","form-customer-end"],["Terms and conditions","form-customer-terms"],["Authorised signatory","form-customer-signatory"]
]));
$("form-worker-photo")?.addEventListener("change",()=>{$("form-worker-photo-name").textContent=$("form-worker-photo").files[0]?.name||"No photo selected."});
$("download-worker-registration-form")?.addEventListener("click",async()=>{
 const photo=$("form-worker-photo")?.files?.[0];
 if(!photo){$("form-worker-status").textContent="Please choose the worker's photo first.";return}
 const id="form-worker-"+Date.now();
 const worker={id,name:$("form-worker-name").value.trim(),place:$("form-worker-address").value.trim(),parentage:$("form-worker-parentage").value.trim(),address:$("form-worker-address").value.trim(),pin:$("form-worker-pin").value.trim(),skill:$("form-worker-skill").value,role:$("form-worker-role").value.trim(),arrivalDate:$("form-worker-arrival").value,medicalTests:$("form-worker-medical-tests").value.trim(),medicalRemarks:$("form-worker-medical-remarks").value.trim(),qualification:$("form-worker-qualification").value,bloodGroup:$("form-worker-blood-group").value.trim(),emergencyContact:$("form-worker-phone").value.trim(),vendorName:$("form-worker-vendor").value.trim(),vendorParentage:$("form-worker-vendor-parentage").value.trim(),vendorAddress:$("form-worker-vendor-address").value.trim(),vendorContact:$("form-worker-vendor-contact").value.trim()};
 const button=$("download-worker-registration-form");button.disabled=true;
 try{
  await saveScanPhoto(id,photo);
  const ok=await downloadWorkerRegistration(worker);
  if(ok)$("form-worker-status").textContent="PDF created. If it did not appear, open Chrome Downloads and check OASIS-Worker-Registration-"+(worker.name||"Worker").replace(/[^a-z0-9-]/gi,"_")+".pdf";
 }catch(e){$("form-worker-status").textContent="PDF download failed: "+(e.message||"Please try again.")+". Try opening OASIS in Chrome."}
 finally{button.disabled=false}
});
$("save-worker-form")?.addEventListener("click",async()=>{
 const name=$("form-worker-name").value.trim(),photo=$("form-worker-photo")?.files?.[0];
 if(!name){$("form-worker-status").textContent="Enter the worker's name before saving.";return}
 const id="form-worker-"+Date.now();
 try{
  if(photo) await saveScanPhoto(id,photo);
  const fields=[["Worker full name","form-worker-name"],["Parentage","form-worker-parentage"],["Permanent address","form-worker-address"],["PIN code","form-worker-pin"],["Skill description","form-worker-role"],["Arrival date","form-worker-arrival"],["Medical tests","form-worker-medical-tests"],["Medical remarks","form-worker-medical-remarks"],["Qualification","form-worker-qualification"],["Blood group","form-worker-blood-group"],["Emergency contact","form-worker-phone"],["Vendor name","form-worker-vendor"],["Vendor parentage","form-worker-vendor-parentage"],["Vendor address","form-worker-vendor-address"],["Vendor contact","form-worker-vendor-contact"]];
  const record={id,type:"Worker Record",photoStored:!!photo,fields:fields.map(([label,key])=>({label,value:($(key)?.value||"").trim()})),created:Date.now()};
  const rows=read(KEYS.forms);rows.push(record);
  if(!write(KEYS.forms,rows))throw new Error("Storage is full or unavailable.");
  renderOasisForms();
  $("form-worker-status").textContent="Worker form saved in OASIS Forms"+(photo?" with the photo saved on this device.":".");
 }catch(e){$("form-worker-status").textContent="Could not save: "+(e.message||"Please try again.");}
});
$("save-affidavit-form")?.addEventListener("click",()=>saveOasisForm("Affidavit Draft",[
 ["Affidavit type","form-affidavit-type"],["Deponent / person's name","form-affidavit-person"],["Address","form-affidavit-address"],["Date","form-affidavit-date"],["Declaration text","form-affidavit-declaration"],["Witness name","form-affidavit-witness"],["Document status","form-affidavit-status"]
]));
$("forms-search")?.addEventListener("input",renderOasisForms);
renderOasisForms();
