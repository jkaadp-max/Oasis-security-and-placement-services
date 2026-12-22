/* OASIS Firebase secondary backup. Supabase remains the primary cloud store.
   Firebase client config is public; Firestore rules and Firebase Auth enforce access. */
(()=>{
 const $=id=>document.getElementById(id);
 const KEYS=["oasis_daybook_v2","oasis_clients_v1","oasis_docs_v1","oasis_posts_v1","oasis_workers_v1","oasis_vendor_groups_v1","oasis_vendor_verification_register_v1","oasis_vendor_ledger_v1","oasis_vendor_bills_v1","oasis_money_ledger_v1","oasis_master_chat_v1","oasis_master_names_v1","oasis_money_opening_v1","oasis_mess_ledger_v1","oasis_scans_v1","oasis_assistant_voice_prefs_v1","oasis_forms_v1"];
 const CFG="oasis_firebase_backup_config_v1";
 let auth=null,db=null,active=false,saving=false,queue=new Set(),timer=null;
 const status=s=>{const e=$("firebase-status");if(e)e.textContent=s};
 const read=()=>{try{return JSON.parse(localStorage.getItem(CFG)||"{}")}catch{return {}}};
 const config=read();
 ["apiKey","authDomain","projectId","appId"].forEach(k=>{const el=$("firebase-"+({"apiKey":"api-key","authDomain":"auth-domain","projectId":"project-id","appId":"app-id"}[k]));if(el)el.value=config[k]||""});
 function init(){
  if(!window.firebase?.initializeApp||!window.firebase?.firestore)throw Error("Firebase SDK did not load. Check internet and reopen OASIS.");
  const c=read();if(!c.apiKey||!c.authDomain||!c.projectId||!c.appId)throw Error("Enter all four Firebase web app settings and save them.");
  const appName="oasis-secondary-backup";
  let app=window.firebase.apps.find(a=>a.name===appName);
  if(!app)app=window.firebase.initializeApp(c,appName);
  auth=app.auth();db=app.firestore();return app;
 }
 async function requireUser(){if(!auth||!auth.currentUser)throw Error("Sign in to Firebase first.");return auth.currentUser;}
 async function backup(keys=KEYS){
  const user=await requireUser();if(saving)return;saving=true;
  try{
   const batch=db.batch();let count=0;
   for(const key of keys){const raw=localStorage.getItem(key);if(raw===null)continue;
    let value;try{value=JSON.parse(raw)}catch{continue}
    batch.set(db.collection("oasis_app_state").doc(key),{value,updatedAt:new Date().toISOString(),updatedBy:user.uid},{merge:true});count++;
   }
   if(count)await batch.commit();
   status("Firebase backup completed for "+count+" record collections. "+new Date().toLocaleTimeString());
  }finally{saving=false}
 }
 async function restore(){
  await requireUser();if(!confirm("Restore will replace matching OASIS collections on this device with the Firebase copy. Continue only after making a backup."))return;
  saving=true;
  try{
   const snap=await db.collection("oasis_app_state").get();let count=0;
   for(const doc of snap.docs){if(!KEYS.includes(doc.id))continue;const data=doc.data();if(!Object.prototype.hasOwnProperty.call(data,"value"))continue;localStorage.setItem(doc.id,JSON.stringify(data.value));count++;}
   status("Restored "+count+" collections from Firebase. Refresh OASIS if a screen does not update.");
   document.dispatchEvent(new CustomEvent("oasis-cloud-restored"));
  }finally{saving=false}
 }
 $("firebase-save-config")?.addEventListener("click",()=>{
  const c={apiKey:$("firebase-api-key").value.trim(),authDomain:$("firebase-auth-domain").value.trim(),projectId:$("firebase-project-id").value.trim(),appId:$("firebase-app-id").value.trim()};
  if(Object.values(c).some(v=>!v)){status("Complete all four Firebase settings.");return}
  localStorage.setItem(CFG,JSON.stringify(c));status("Firebase web app settings saved on this device. Sign in next.");
 });
 $("firebase-sign-in")?.addEventListener("click",async()=>{
  try{init();const email=$("firebase-email").value.trim(),password=$("firebase-password").value;if(!email||!password)throw Error("Enter your Firebase administrator email and password.");status("Signing in to Firebase…");await auth.signInWithEmailAndPassword(email,password);$("firebase-password").value="";active=true;status("Firebase connected as "+auth.currentUser.email+". Tap Back up OASIS data now to create the first backup.");}
  catch(e){status("Firebase sign-in failed: "+(e.message||"Check project settings and admin account."))}
 });
 $("firebase-sign-out")?.addEventListener("click",async()=>{try{if(auth)await auth.signOut();active=false;status("Signed out of Firebase. Supabase is unchanged.");}catch(e){status(e.message)}});
 $("firebase-backup-now")?.addEventListener("click",()=>backup().catch(e=>status("Firebase backup failed: "+(e.message||e))));
 $("firebase-restore-now")?.addEventListener("click",()=>restore().catch(e=>status("Firebase restore failed: "+(e.message||e))));
 const original=Storage.prototype.setItem;
 Storage.prototype.setItem=function(key,value){original.call(this,key,value);if(this===localStorage&&KEYS.includes(String(key))&&active&&!saving){queue.add(String(key));clearTimeout(timer);timer=setTimeout(async()=>{const keys=[...queue];queue.clear();try{await backup(keys)}catch(e){status("Firebase auto-backup failed: "+(e.message||e))}},1200)}};
 if(config.apiKey&&config.authDomain&&config.projectId&&config.appId){try{init();auth.onAuthStateChanged(user=>{active=!!user;status(user?"Firebase signed in as "+user.email+". Automatic secondary backup is active.":"Firebase settings loaded. Sign in to enable secondary backup.");});}catch(e){status(e.message)}}
})();
