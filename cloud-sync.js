/* OASIS cloud backup/restore. Uses only the Supabase public anon/publishable key.
   Never place a service-role key in this app. */
(()=>{
 const $=id=>document.getElementById(id);
 const DATA_KEYS=[
  "oasis_daybook_v2","oasis_clients_v1","oasis_docs_v1","oasis_posts_v1",
  "oasis_workers_v1","oasis_vendor_groups_v1","oasis_vendor_verification_register_v1",
  "oasis_vendor_ledger_v1","oasis_vendor_bills_v1","oasis_money_ledger_v1",
  "oasis_master_chat_v1","oasis_master_names_v1","oasis_money_opening_v1","oasis_mess_ledger_v1","oasis_scans_v1","oasis_assistant_voice_prefs_v1","oasis_forms_v1"
 ];
 const CFG="oasis_cloud_public_config_v1";
 let client=null, syncing=false, queued=new Set(), flushTimer=null;
 const status=(s)=>{const e=$("cloud-status");if(e)e.textContent=s};
 const readConfig=()=>{try{return JSON.parse(localStorage.getItem(CFG)||"{}")}catch{return {}}};
 const config=readConfig();
 if($("cloud-project-url"))$("cloud-project-url").value=config.url||"";
 if($("cloud-anon-key"))$("cloud-anon-key").value=config.key||"";
 function makeClient(){
  if(!window.supabase?.createClient)throw Error("Supabase library did not load. Check internet access and reopen OASIS.");
  const c=readConfig();
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(c.url||"")||!(c.key||"").trim())throw Error("Enter your Supabase Project URL and public anon/publishable key.");
  client=window.supabase.createClient(c.url,c.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
  return client;
 }
 async function pushKey(key){
  if(!client||syncing)return;
  const raw=localStorage.getItem(key);
  if(raw===null)return;
  let value;try{value=JSON.parse(raw)}catch{return}
  const {data:{user}}=await client.auth.getUser();
  if(!user)throw Error("Please sign in again.");
  const {error}=await client.from("oasis_app_state").upsert({storage_key:key,value,updated_by:user.id,updated_at:new Date().toISOString()},{onConflict:"storage_key"});
  if(error)throw error;
 }
 async function openPhotoDb(){
  return await new Promise((resolve,reject)=>{
   if(!window.indexedDB){resolve(null);return}
   const req=indexedDB.open("OasisScanStorage",1);
   req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("photos"))req.result.createObjectStore("photos",{keyPath:"id"})};
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
 }
 async function syncScanPhotos(){
  if(!client)return;
  const {data:{user}}=await client.auth.getUser();
  if(!user)throw Error("Please sign in again before syncing photos.");
  const db=await openPhotoDb();if(!db)return;
  const local=await new Promise((resolve,reject)=>{
   const tx=db.transaction("photos","readonly"),req=tx.objectStore("photos").getAll();
   req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error);
  });
  for(const photo of local){
   if(!photo?.id||!photo.blob)continue;
   const path="shared/"+String(photo.id).replace(/[^a-zA-Z0-9._-]/g,"_");
   const {error}=await client.storage.from("oasis-office-files").upload(path,photo.blob,{upsert:true,contentType:photo.type||photo.blob.type||"application/octet-stream"});
   if(error)throw error;
  }
  const {data:files,error:listError}=await client.storage.from("oasis-office-files").list("shared",{limit:1000});
  if(listError)throw listError;
  for(const file of files||[]){
   if(!file.name||file.name.startsWith("."))continue;
   const {data:blob,error}=await client.storage.from("oasis-office-files").download("shared/"+file.name);
   if(error)throw error;
   await new Promise((resolve,reject)=>{
    const tx=db.transaction("photos","readwrite");
    tx.objectStore("photos").put({id:file.name,name:file.name,type:blob.type||"application/octet-stream",blob,created:Date.now()});
    tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);
   });
  }
  db.close();
 }
 async function flush(){
  if(!client||syncing)return;
  const keys=[...queued];queued.clear();
  try{for(const key of keys)await pushKey(key);await syncScanPhotos();status("Cloud backup up to date · "+new Date().toLocaleTimeString());}
  catch(e){status("Cloud backup error: "+(e.message||"Check connection and database setup."));}
 }
 async function restoreOrSeed(){
  syncing=true;
  try{
   const {data,error}=await client.from("oasis_app_state").select("storage_key,value");
   if(error)throw error;
   const cloud=new Map((data||[]).map(r=>[r.storage_key,r.value]));
   const {data:{user}}=await client.auth.getUser();
   for(const key of DATA_KEYS){
    if(cloud.has(key))localStorage.setItem(key,JSON.stringify(cloud.get(key)));
    else{
     const raw=localStorage.getItem(key);
     if(raw!==null){
      let value;try{value=JSON.parse(raw)}catch{continue}
      const {error:upsertError}=await client.from("oasis_app_state").upsert({storage_key:key,value,updated_by:user.id},{onConflict:"storage_key"});
      if(upsertError)throw upsertError;
     }
    }
   }
   await syncScanPhotos();
   status("Backup connected. Office records and scanned photos synced. Changes will sync when saved.");
   document.dispatchEvent(new CustomEvent("oasis-cloud-restored"));
  }finally{syncing=false}
 }
 $("cloud-save-config")?.addEventListener("click",()=>{
  const url=$("cloud-project-url").value.trim(),key=$("cloud-anon-key").value.trim();
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)||!key){status("Enter a valid project URL and public key.");return}
  localStorage.setItem(CFG,JSON.stringify({url,key}));
  status("Public project settings saved on this device. Sign in to connect.");
 });
 $("cloud-sign-in")?.addEventListener("click",async()=>{
  try{
   // Save the visible settings again at sign-in time. This avoids a stale/empty
   // saved config when the user pasted values but the Save button did not fire.
   const url=$("cloud-project-url")?.value.trim()||"";
   const key=$("cloud-anon-key")?.value.trim()||"";
   if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)||!key){
    throw Error("Enter a valid Supabase Project URL and public anon/publishable key, then tap Save project settings.");
   }
   localStorage.setItem(CFG,JSON.stringify({url,key}));
   const c=makeClient(),email=$("cloud-email").value.trim(),password=$("cloud-password").value;
   if(!email||!password)throw Error("Enter your invited administrator email and password.");
   status("Settings saved. Signing in…");
   const {error}=await c.auth.signInWithPassword({email,password});
   if(error)throw error;
   $("cloud-password").value="";
   await restoreOrSeed();
  }catch(e){status("Sign-in / restore failed: "+(e.message||"Please check the setup."));}
 });
 $("cloud-sign-out")?.addEventListener("click",async()=>{
  if(!client)return;
  const {error}=await client.auth.signOut();
  status(error?"Sign-out failed: "+error.message:"Signed out. This device's local copy remains.");
 });
 // Keep the existing app working offline; every saved data collection is queued for cloud backup.
 const originalSet=Storage.prototype.setItem;
 Storage.prototype.setItem=function(key,value){
  originalSet.call(this,key,value);
  if(this===localStorage&&DATA_KEYS.includes(String(key))&&client&&!syncing){
   queued.add(String(key));clearTimeout(flushTimer);flushTimer=setTimeout(flush,700);
  }
 };
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&client){flush();}});
 window.addEventListener("focus",()=>{if(client)flush();});
 // If this device already has a saved public config, initialize the SDK.
 if(config.url&&config.key&&window.supabase?.createClient){
  try{client=window.supabase.createClient(config.url,config.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
   client.auth.getSession().then(async({data,error})=>{if(error)throw error;if(data.session)await restoreOrSeed();else status("Cloud settings loaded. Sign in with an invited administrator account.");}).catch(e=>status("Cloud connection: "+e.message));
  }catch(e){status(e.message)}
 }else status("Cloud backup not connected yet. Add Supabase project settings and sign in.");
})();
