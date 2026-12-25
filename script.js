const DB_KEY = "myNotebookData_v1";
let data = loadData();
let currentView = "home";
let activeSubjectId = null, activeUnitId = null, editingNoteId = null;
let savedEditorRange = null;
let pastedContentRange = null;

function uid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
function loadData(){
  try { return JSON.parse(localStorage.getItem(DB_KEY)) || {subjects:[],units:[],notes:[]}; }
  catch { return {subjects:[],units:[],notes:[]}; }
}
function persist(){ localStorage.setItem(DB_KEY, JSON.stringify(data)); renderAll(); }
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function toast(msg){const t=document.getElementById("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2200);}
function showView(name){
  currentView=name;
  document.body.classList.toggle("note-focus-mode",name==="editor");
  document.querySelectorAll(".view").forEach(v=>v.classList.add("hidden"));
  const el=document.getElementById(name+"View"); if(el)el.classList.remove("hidden");
  document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
  window.scrollTo(0,0);
}
function addSubject(){
  const name=prompt("Enter subject name:"); if(!name||!name.trim())return;
  data.subjects.push({id:uid(),name:name.trim(),created:Date.now()});persist();showView("subjects");
}
function openSubject(id){
  activeSubjectId=id;const s=data.subjects.find(x=>x.id===id);if(!s)return;
  document.getElementById("detailTitle").textContent=s.name;
  document.getElementById("detailMeta").textContent=`${data.units.filter(u=>u.subjectId===id).length} units`;
  renderUnits();showView("detail");
}
function renderUnits(){
  const list=document.getElementById("unitList"),units=data.units.filter(u=>u.subjectId===activeSubjectId);
  list.innerHTML=units.length?units.map(u=>`<div class="unit-card" data-unit="${u.id}"><div><strong>${esc(u.name)}</strong><p>${data.notes.filter(n=>n.unitId===u.id).length} notes</p></div><span>→</span></div>`).join(""):`<div class="empty">No units yet. Add your first unit.</div>`;
  list.querySelectorAll("[data-unit]").forEach(el=>el.onclick=()=>openUnit(el.dataset.unit));
}
function addUnit(){
  const name=prompt("Enter unit name (e.g. Unit 1):");if(!name||!name.trim())return;
  data.units.push({id:uid(),subjectId:activeSubjectId,name:name.trim()});persist();renderUnits();
}
function openUnit(id){
  activeUnitId=id;const u=data.units.find(x=>x.id===id),s=data.subjects.find(x=>x.id===u.subjectId);
  document.getElementById("unitTitle").textContent=u.name;document.getElementById("unitSubjectName").textContent=s?.name||"SUBJECT";
  renderUnitNotes();showView("unit");
}
function renderUnitNotes(){renderNoteList(document.getElementById("unitNotes"),data.notes.filter(n=>n.unitId===activeUnitId));}
function renderNoteList(container,notes){
  if(!notes.length){container.innerHTML='<div class="empty">No notes here yet. Create a note to get started.</div>';return;}
  container.innerHTML=notes.slice().sort((a,b)=>b.updated-a.updated).map(n=>noteRow(n)).join("");
  bindNoteRows(container);
}
function noteRow(n){
  const u=data.units.find(x=>x.id===n.unitId),s=data.subjects.find(x=>x.id===n.subjectId);
  return `<div class="note-row"><div class="note-main" data-open-note="${n.id}"><strong>${esc(n.title||"Untitled note")}</strong><small>${esc(s?.name||"No subject")} ${u?" · "+esc(u.name):""}</small></div><span class="note-date">${new Date(n.updated).toLocaleDateString()}</span><div class="note-actions"><button class="small-btn" data-edit="${n.id}">Edit</button><button class="small-btn" data-delete="${n.id}">Delete</button></div></div>`;
}
function bindNoteRows(container){
  container.querySelectorAll("[data-open-note],[data-edit]").forEach(el=>el.onclick=()=>editNote(el.dataset.openNote||el.dataset.edit));
  container.querySelectorAll("[data-delete]").forEach(el=>el.onclick=()=>deleteNote(el.dataset.delete));
}
function newNote(subjectId=null,unitId=null){
  editingNoteId=null;document.getElementById("editorHeading").textContent="Create a note";document.getElementById("deleteNoteBtn").hidden=true;
  document.getElementById("noteTitle").value="";document.getElementById("noteContent").innerHTML="";
  fillSubjectOptions(subjectId,unitId);showView("editor");
}
function editNote(id){
  const n=data.notes.find(x=>x.id===id);if(!n)return;
  editingNoteId=id;document.getElementById("editorHeading").textContent="Edit note";document.getElementById("deleteNoteBtn").hidden=false;
  document.getElementById("noteTitle").value=n.title;fillSubjectOptions(n.subjectId,n.unitId);
  document.getElementById("noteContent").innerHTML=n.content;showView("editor");
}
function fillSubjectOptions(subjectId=null,unitId=null){
  const s=document.getElementById("noteSubject"),u=document.getElementById("noteUnit");
  s.innerHTML='<option value="">Choose subject</option>'+data.subjects.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join("");
  s.value=subjectId||"";fillUnitOptions(unitId);
}
function fillUnitOptions(selected=null){
  const subjectId=document.getElementById("noteSubject").value,u=document.getElementById("noteUnit");
  const units=data.units.filter(x=>x.subjectId===subjectId);
  u.disabled=!subjectId;u.innerHTML='<option value="">Choose unit</option>'+units.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join("");u.value=selected||"";
}
function saveNote(){
  const title=document.getElementById("noteTitle").value.trim(),subjectId=document.getElementById("noteSubject").value,unitId=document.getElementById("noteUnit").value,content=document.getElementById("noteContent").innerHTML;
  if(!title){toast("Please enter a note title.");return;}
  if(!subjectId||!unitId){toast("Please choose a subject and unit.");return;}
  if(!document.getElementById("noteContent").textContent.trim()&&!document.getElementById("noteContent").querySelector("img")){toast("Please add some note content.");return;}
  const note={id:editingNoteId||uid(),title,subjectId,unitId,content,updated:Date.now()};
  if(editingNoteId){data.notes=data.notes.map(n=>n.id===editingNoteId?note:n);}else data.notes.push(note);
  editingNoteId=note.id;
  persist();toast("Note saved on this device.");if(activeUnitId===unitId){renderUnitNotes();showView("unit");}else showView("all-notes");
}
function deleteNote(id){
  if(!confirm("Delete this note permanently from this browser?"))return;
  data.notes=data.notes.filter(n=>n.id!==id);persist();toast("Note deleted.");
  if(currentView==="unit")renderUnitNotes();if(currentView==="all-notes")renderAllNotes();
  if(currentView==="editor")showView("all-notes");
}
function renderSubjects(){
  const html=data.subjects.map(s=>`<div class="subject-card" data-subject="${s.id}"><div class="subject-icon">▤</div><h3>${esc(s.name)}</h3><p>${data.units.filter(u=>u.subjectId===s.id).length} units · ${data.notes.filter(n=>n.subjectId===s.id).length} notes</p></div>`).join("")||'<div class="empty">No subjects yet. Add a subject to begin.</div>';
  ["subjectCards","allSubjectCards"].forEach(id=>{const el=document.getElementById(id);el.innerHTML=html;el.querySelectorAll("[data-subject]").forEach(c=>c.onclick=()=>openSubject(c.dataset.subject));});
  document.getElementById("sidebarSubjects").innerHTML=data.subjects.map(s=>`<button class="side-subject" data-side-subject="${s.id}">▤ ${esc(s.name)}</button>`).join("");
  document.querySelectorAll("[data-side-subject]").forEach(b=>b.onclick=()=>openSubject(b.dataset.sideSubject));
}
function renderAllNotes(){renderNoteList(document.getElementById("allNotesList"),data.notes);}
function renderRecent(){renderNoteList(document.getElementById("recentNotes"),data.notes.slice().sort((a,b)=>b.updated-a.updated).slice(0,4));}
function renderAll(){renderSubjects();renderAllNotes();renderRecent();}
function exportBackup(){
  const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="my-notebook-backup.json";a.click();URL.revokeObjectURL(url);
}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
["addSubjectBtn","addSubjectBtn2"].forEach(id=>document.getElementById(id).onclick=addSubject);
["newNoteBtn","welcomeNewNote","allNewNote","addUnitNoteBtn"].forEach(id=>document.getElementById(id).onclick=()=>newNote(null,id==="addUnitNoteBtn"?activeUnitId:null));
document.getElementById("addUnitBtn").onclick=addUnit;
document.getElementById("saveNoteBtn").onclick=saveNote;
document.getElementById("deleteNoteBtn").onclick=()=>editingNoteId&&deleteNote(editingNoteId);
document.getElementById("noteSubject").onchange=()=>fillUnitOptions();
document.getElementById("cancelEditor").onclick=()=>showView("home");
document.getElementById("backToSubjects").onclick=()=>showView("subjects");
document.getElementById("backToSubject").onclick=()=>openSubject(activeSubjectId);
document.querySelectorAll("[data-command]").forEach(b=>b.onclick=()=>{document.getElementById("noteContent").focus();document.execCommand(b.dataset.command,false,null);});
document.getElementById("formatBlock").onchange=e=>{document.getElementById("noteContent").focus();document.execCommand("formatBlock",false,e.target.value);e.target.value="P";};
// Apply font size to the selected text; with no selection, set the editor's typing size.
const fontSizeControl=document.getElementById("fontSizeSelect");
fontSizeControl.addEventListener("mousedown",()=>{
  const sel=window.getSelection();
  if(sel && sel.rangeCount && document.getElementById("noteContent").contains(sel.anchorNode)){
    savedEditorRange=sel.getRangeAt(0).cloneRange();
  }
});
fontSizeControl.onchange=e=>{
  const editor=document.getElementById("noteContent"), size=Number(e.target.value), sel=window.getSelection();
  if(savedEditorRange){
    editor.focus();sel.removeAllRanges();sel.addRange(savedEditorRange);
  }
  if(sel && sel.rangeCount && !sel.isCollapsed && editor.contains(sel.anchorNode) && editor.contains(sel.focusNode)){
    document.execCommand("fontSize",false,"7");
    editor.querySelectorAll('font[size="7"]').forEach(font=>{
      const span=document.createElement("span");span.style.fontSize=size+"px";
      while(font.firstChild)span.appendChild(font.firstChild);font.replaceWith(span);
    });
  } else {
    editor.style.fontSize=size+"px";
  }
  savedEditorRange=null;
};
document.getElementById("insertImageBtn").onclick=()=>document.getElementById("imageInput").click();
document.getElementById("insertImageUrlBtn").onclick=()=>{const url=prompt("Paste a direct image URL:");if(url){makeImageFromUrl(url);toast("Image link added. If it is accessible, it will appear as an image.");}};
document.getElementById("convertImageLinksBtn").onclick=()=>convertImageLinks();
document.getElementById("imageInput").onchange=e=>{const file=e.target.files[0];if(!file)return;imageFileToDataURL(file,src=>{insertImage(src);toast("Image added to your note.");});e.target.value="";};
document.getElementById("printNoteBtn").onclick=printNote;
// Select only the note body with the button or Ctrl+A while editing the note.
function selectAllNoteText(){
  const editor=document.getElementById("noteContent");editor.focus();
  const range=document.createRange();range.selectNodeContents(editor);
  const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
}
document.getElementById("selectNoteTextBtn").onclick=selectAllNoteText;
document.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="a"&&currentView==="editor"){
    const editor=document.getElementById("noteContent"),selection=window.getSelection();
    if(document.activeElement===editor || (selection?.anchorNode && editor.contains(selection.anchorNode))){
      e.preventDefault();e.stopImmediatePropagation();selectAllNoteText();
    }
  }
},true);
document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"&&currentView==="editor"){e.preventDefault();saveNote();}});

function insertNodeAtCursor(node){
  const editor=document.getElementById("noteContent");editor.focus();
  const sel=window.getSelection();
  if(sel && sel.rangeCount && editor.contains(sel.anchorNode)){
    const range=sel.getRangeAt(0);range.deleteContents();
    const last=node.nodeType===11?node.lastChild:node;
    range.insertNode(node);
    if(last){range.setStartAfter(last);range.collapse(true);sel.removeAllRanges();sel.addRange(range);}
  } else editor.append(node);
}
function insertImage(src,alt="Study note image"){
  if(!src)return;
  const img=document.createElement("img");img.src=src;img.alt=alt;img.loading="lazy";img.className="note-image";
  insertNodeAtCursor(img);
}
function imageFileToDataURL(file,done){
  if(!file||!file.type||!file.type.startsWith("image/"))return;
  const reader=new FileReader();reader.onerror=()=>toast("Could not read this image.");
  reader.onload=()=>{
    const source=new Image();source.onerror=()=>done(reader.result);
    source.onload=()=>{
      const maxSide=1800,scale=Math.min(1,maxSide/Math.max(source.width,source.height));
      const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(source.width*scale));canvas.height=Math.max(1,Math.round(source.height*scale));
      try{canvas.getContext("2d").drawImage(source,0,0,canvas.width,canvas.height);done(canvas.toDataURL("image/jpeg",.86));}
      catch{done(reader.result);}
    };source.src=reader.result;
  };reader.readAsDataURL(file);
}
function safeUrl(value){try{const u=new URL(value);return ["http:","https:"].includes(u.protocol)?u.href:null;}catch{return null;}}
function makeImageFromUrl(url,alt="Pasted reference image"){
  const safe=safeUrl(url);if(!safe)return false;
  const img=document.createElement("img");img.src=safe;img.alt=alt;img.loading="lazy";img.className="note-image";
  img.onerror=()=>{img.classList.add("image-load-failed");img.title="This image link could not be loaded here. It may need a login or may have expired.";};
  insertNodeAtCursor(img);return true;
}
function cleanClipboardHTML(html){
  const doc=new DOMParser().parseFromString(html,"text/html");
  doc.querySelectorAll("script,style,iframe,object,embed,form,meta,link,button,input,svg,canvas").forEach(el=>el.remove());
  const allowed=new Set(["P","DIV","SPAN","BR","H1","H2","H3","H4","STRONG","B","EM","I","U","S","UL","OL","LI","BLOCKQUOTE","PRE","CODE","TABLE","THEAD","TBODY","TR","TH","TD","A","IMG","HR","SUB","SUP"]);
  const walker=doc.createTreeWalker(doc.body,NodeFilter.SHOW_ELEMENT),elements=[];while(walker.nextNode())elements.push(walker.currentNode);
  elements.reverse().forEach(el=>{
    if(!allowed.has(el.tagName)){el.replaceWith(...el.childNodes);return;}
    const keep={};
    [...el.attributes].forEach(a=>{
      const n=a.name.toLowerCase(),v=a.value.trim();
      if(el.tagName==="IMG"&&["src","data-src","srcset","alt","title","width","height"].includes(n))keep[n]=v;
      else if(el.tagName==="A"&&n==="href"&&safeUrl(v))keep.href=v;
      else if(n==="style"&&/^(color|background-color|text-align|font-weight|font-style|text-decoration)/i.test(v))keep.style=v;
    });
    [...el.attributes].forEach(a=>el.removeAttribute(a.name));
    Object.entries(keep).forEach(([k,v])=>el.setAttribute(k,v));
    if(el.tagName==="IMG"){
      let src=el.getAttribute("src")||el.getAttribute("data-src");
      if(!src&&el.getAttribute("srcset"))src=el.getAttribute("srcset").split(",")[0].trim().split(/\s+/)[0];
      if(src&&(/^(https?:\/\/|data:image\/)/i.test(src)))el.setAttribute("src",src);else el.remove();
      el.removeAttribute("data-src");el.removeAttribute("srcset");el.classList.add("note-image");
    }
  });
  doc.body.querySelectorAll("p,div").forEach(el=>{
    if(!el.textContent.trim() && !el.querySelector("img,br")) el.remove();
    else if(el.tagName==="DIV" && el.querySelector("p,h1,h2,h3,h4,ul,ol,blockquote,pre,table")) el.replaceWith(...el.childNodes);
  });
  return doc.body;
}
function linkifyPlainUrls(root){
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const nodes=[];
  while(walker.nextNode())if(/https?:\/\//i.test(walker.currentNode.nodeValue)&&!walker.currentNode.parentElement?.closest("a"))nodes.push(walker.currentNode);
  const re=/(https?:\/\/[^\s<>"']+)/gi;
  nodes.forEach(node=>{
    const text=node.nodeValue,frag=document.createDocumentFragment();let last=0,m;
    while((m=re.exec(text))){frag.append(document.createTextNode(text.slice(last,m.index)));const raw=m[0].replace(/[),.;!?]+$/g,"");const trail=m[0].slice(raw.length);const url=safeUrl(raw);
      if(url){const a=document.createElement("a");a.href=url;a.textContent=raw;a.target="_blank";a.rel="noopener noreferrer";a.className="pasted-link";frag.append(a);}else frag.append(document.createTextNode(raw));
      if(trail)frag.append(document.createTextNode(trail));last=m.index+m[0].length;
    }
    frag.append(document.createTextNode(text.slice(last)));node.replaceWith(frag);
  });
}
function isImageCandidate(url,label=""){
  const u=safeUrl(url);if(!u)return false;
  return /\.(png|jpe?g|gif|webp|bmp|svg)(\?|#|$)/i.test(u)||/(oaiusercontent|openai|blob\.core\.windows\.net|images\.|image\.)/i.test(u)||/^(https?:\/\/)/i.test(label.trim())||/\b(image|view image|open image|download image)\b/i.test(label);
}
function replaceMarkdownImageSyntax(root){
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];while(walker.nextNode())if(/!\[[^\]]*\]\(https?:\/\//i.test(walker.currentNode.nodeValue))nodes.push(walker.currentNode);
  nodes.forEach(node=>{const text=node.nodeValue,re=/!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/g,frag=document.createDocumentFragment();let last=0,m;
    while((m=re.exec(text))){frag.append(document.createTextNode(text.slice(last,m.index)));const url=safeUrl(m[2]);if(url){const img=document.createElement("img");img.src=url;img.alt=m[1]||"Reference image";img.loading="lazy";img.className="note-image";img.onerror=()=>{img.classList.add("image-load-failed");};frag.append(img);}else frag.append(document.createTextNode(m[0]));last=m.index+m[0].length;}
    frag.append(document.createTextNode(text.slice(last)));node.replaceWith(frag);
  });
}
function convertImageLinks(root=document.getElementById("noteContent")){
  replaceMarkdownImageSyntax(root);
  linkifyPlainUrls(root);
  const links=[...root.querySelectorAll("a[href]")].filter(a=>isImageCandidate(a.href,a.textContent));let converted=0,checked=0;
  links.forEach(a=>{
    const url=safeUrl(a.href);if(!url)return;checked++;
    const probe=new Image();let finished=false;
    const timer=setTimeout(()=>{if(!finished){finished=true;}},10000);
    probe.onload=()=>{
      if(finished)return;finished=true;clearTimeout(timer);
      const img=document.createElement("img");img.src=url;img.alt=a.textContent.trim()||"Reference image";img.loading="lazy";img.className="note-image";a.replaceWith(img);converted++;
    };
    probe.onerror=()=>{if(finished)return;finished=true;clearTimeout(timer);a.classList.add("image-link-failed");a.title="Could not load as an image. It may require sign-in or the link may have expired.";};
    probe.src=url;
  });
  if(!checked)toast("No image links found in this note.");
  else toast("Checking " + checked + " image link(s)…");
}
function showSeparatorAction(){
  const btn=document.getElementById("insertSeparatorBtn");if(btn)btn.hidden=false;
  const sel=window.getSelection();
  if(sel && sel.rangeCount)pastedContentRange=sel.getRangeAt(0).cloneRange();
}
function insertSeparatorLine(){
  const editor=document.getElementById("noteContent");editor.focus();
  const sel=window.getSelection();
  if(pastedContentRange && editor.contains(pastedContentRange.startContainer)){
    sel.removeAllRanges();sel.addRange(pastedContentRange);
  }
  const line=document.createElement("hr");line.className="topic-separator";
  insertNodeAtCursor(line);
  const paragraph=document.createElement("p");insertNodeAtCursor(paragraph);
  const range=document.createRange();range.selectNodeContents(paragraph);range.collapse(true);
  sel.removeAllRanges();sel.addRange(range);editor.focus();
  pastedContentRange=range.cloneRange();
  document.getElementById("insertSeparatorBtn").hidden=true;
  toast("Separator line added. Paste the next topic below it.");
}
document.getElementById("insertSeparatorBtn").onclick=insertSeparatorLine;
function pasteRichContent(e){
  const clipboard=e.clipboardData;if(!clipboard)return;
  const html=clipboard.getData("text/html"),plain=clipboard.getData("text/plain");
  const imageItem=[...(clipboard.items||[])].find(item=>item.type.startsWith("image/"));
  if(imageItem){const file=imageItem.getAsFile();if(file){e.preventDefault();imageFileToDataURL(file,src=>{insertImage(src);showSeparatorAction();toast("Image pasted into your note.");});return;}}
  if(html){
    e.preventDefault();const clean=cleanClipboardHTML(html);const frag=document.createDocumentFragment();while(clean.firstChild)frag.append(clean.firstChild);insertNodeAtCursor(frag);showSeparatorAction();
    const editor=document.getElementById("noteContent");convertImageLinks(editor);setTimeout(()=>{if(editor.querySelector("img"))toast("Pasted content: checking image links.");},350);return;
  }
  if(plain){
    e.preventDefault();const frag=document.createDocumentFragment();plain.split(/\n/).forEach((line,i)=>{if(i)frag.append(document.createElement("br"));frag.append(document.createTextNode(line));});insertNodeAtCursor(frag);showSeparatorAction();convertImageLinks();
  }
}
function getCurrentNoteData(){
  const title=document.getElementById("noteTitle").value.trim()||"Untitled note";
  const subjectId=document.getElementById("noteSubject").value,unitId=document.getElementById("noteUnit").value;
  const subject=data.subjects.find(x=>x.id===subjectId),unit=data.units.find(x=>x.id===unitId);
  return {title,subject:subject?.name||"Unsorted",unit:unit?.name||"",content:document.getElementById("noteContent").innerHTML};
}
function buildExportHtml(){
  const n=getCurrentNoteData();
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(n.title)}</title><style>@page{size:A4;margin:18mm 17mm}body{font:11pt/1.42 Arial,sans-serif;max-width:850px;margin:28px auto;padding:0 24px;color:#202938}h1{font-size:20pt;line-height:1.2}.meta{color:#667085;border-bottom:1px solid #ddd;padding-bottom:10px;margin-bottom:18px;font-size:9pt}.content p,.content div,.content li{line-height:1.42;margin:0 0 3pt}.content h1{font-size:18pt;margin:12pt 0 6pt;break-after:avoid}.content h2{font-size:15pt;margin:10pt 0 5pt;break-after:avoid}.content h3{font-size:12pt;margin:8pt 0 4pt;break-after:avoid}.content img{max-width:100%;max-height:220mm;height:auto;display:block;margin:12px auto;object-fit:contain;break-inside:avoid}.content table{border-collapse:collapse;width:100%}.content tr{break-inside:avoid}.content td,.content th{border:1px solid #ddd;padding:6px}.content pre{white-space:pre-wrap;background:#f4f5f7;padding:10px;border-radius:6px;break-inside:avoid}a{color:#245bd6;overflow-wrap:anywhere}.pdf-watermark{display:none;position:fixed;right:16mm;bottom:10mm;font:10pt Arial,sans-serif;letter-spacing:1px;color:rgba(90,100,115,.20);pointer-events:none}@media print{body{margin:0;max-width:none;padding:0}.pdf-watermark{display:block}}</style></head><body><h1>${esc(n.title)}</h1><div class="meta">${esc(n.subject)}${n.unit?" · "+esc(n.unit):""} · Created by Avinash Swarnkar</div><main class="content">${n.content}</main><div class="pdf-watermark" aria-hidden="true">Avinash</div></body></html>`;
}
function printNote(){const win=window.open("","_blank");if(!win){toast("Allow pop-ups to print or save as PDF.");return;}win.document.open();win.document.write(buildExportHtml());win.document.close();win.onload=()=>{win.focus();win.print();};}

document.getElementById("noteContent").addEventListener("paste",pasteRichContent);
document.getElementById("noteContent").addEventListener("dragover",e=>e.preventDefault());
document.getElementById("noteContent").addEventListener("drop",e=>{const file=[...(e.dataTransfer?.files||[])].find(f=>f.type.startsWith("image/"));if(file){e.preventDefault();imageFileToDataURL(file,src=>{insertImage(src);toast("Image added.");});}});
document.getElementById("searchInput").oninput=e=>{
  const q=e.target.value.toLowerCase().trim();if(!q){renderAllNotes();return;}
  showView("all-notes");
  const matches=data.notes.filter(n=>n.title.toLowerCase().includes(q)||n.content.replace(/<[^>]*>/g," ").toLowerCase().includes(q));
  renderNoteList(document.getElementById("allNotesList"),matches);
};
document.getElementById("themeBtn").onclick=()=>{document.body.classList.toggle("dark");localStorage.setItem("notebookDark",document.body.classList.contains("dark")?"1":"0");};
if(localStorage.getItem("notebookDark")==="1")document.body.classList.add("dark");
const editorObserver=new MutationObserver(records=>{
  const imageWasInserted=records.some(record=>[...record.addedNodes].some(node=>node.nodeType===1&&(node.tagName==="IMG"||node.querySelector?.("img"))));
  if(!imageWasInserted||!editingNoteId)return;
  const note=data.notes.find(n=>n.id===editingNoteId);if(!note)return;
  note.content=document.getElementById("noteContent").innerHTML;note.updated=Date.now();
  try{localStorage.setItem(DB_KEY,JSON.stringify(data));}catch{}
});
editorObserver.observe(document.getElementById("noteContent"),{childList:true,subtree:true});
renderAll();showView("home");
