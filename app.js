
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// Transcribed from the club's attached annual reading list, 2026 section.
const titles = [
  ["The Backyard Bird Chronicles", "Outlive"],
  ["Love in the time of Cholera", "War Horse"],
  ["Something in the woods loves you", "To the Lighthouse"],
  ["All Passion Spent", "The City and its uncertain walls"],
  ["Why Fish Don’t Exist", "Watership Down"],
  ["Atonement", "Rebecca"],
  ["Perfume", "Butter"],
  ["The English Patient", "The Hound of Baskervilles"],
  ["The Odyssey", "Odyssey"],
  ["A Tree Grows in Brooklyn", "The Ocean would paint me blue"],
  ["The Correspondent", "The Tin Drum"],
  ["Hercule Poirot’s Christmas", "Mate"]
];
const books = titles.flatMap((pair, monthIndex) => pair.map((title, index) => ({ id: `${String(monthIndex+1).padStart(2,'0')}-${index+1}`, title, month: months[monthIndex], monthIndex })));
const metadata = [
['Amy Tan','English','Nature'],['Peter Attia with Bill Gifford','English','Health'],['Gabriel García Márquez','Spanish','Fiction'],['Michael Morpurgo','English','Fiction'],['Jarod K. Anderson','English','Nature'],['Virginia Woolf','English','Fiction'],['Vita Sackville-West','English','Fiction'],['Haruki Murakami','Japanese','Fiction'],['Lulu Miller','English','Nonfiction'],['Richard Adams','English','Fantasy'],['Ian McEwan','English','Fiction'],['Daphne du Maurier','English','Mystery'],['Patrick Süskind','German','Fiction'],['Asako Yuzuki','Japanese','Fiction'],['Michael Ondaatje','English','Fiction'],['Arthur Conan Doyle','English','Mystery'],['Homer','Ancient Greek','Epic'],['Stephen Fry','English','Mythology'],['Betty Smith','English','Fiction'],['Zoulfa Katouh','English','Fiction'],['Virginia Evans','English','Fiction'],['Günter Grass','German','Fiction'],['Agatha Christie','English','Mystery'],['Ali Hazelwood','English','Romance']];
books.forEach((b,i)=>[b.author,b.language,b.genre]=metadata[i]);
const palette = [
  ['#dfe8db','#e1b6a6','#6e8974','#fbf3e7','✿'],
  ['#eadbdc','#744d5d','#ba929c','#fff4ed','☾'],
  ['#d7e3e7','#617e8c','#9db4ba','#fff4e4','✧'],
  ['#f1dfcc','#bd8976','#d6aea0','#fff9ed','❋'],
  ['#e5e5d8','#687b68','#9baa87','#fff9e9','❀'],
  ['#e7dce9','#84698c','#b9a3bc','#fff6e9','✦'],
  ['#f2dfce','#a46e62','#d9b29d','#fff6e7','✷'],
  ['#dce5e6','#5d7986','#a7bec4','#fef6e8','✩']
];
const $ = (s) => document.querySelector(s);
const bookGrid = $('#bookGrid');
const monthPicker = $('#monthPicker');
const fileGrid = $('#fileGrid');
const statusEl = $('#libraryStatus');
const otherStatus = $('#otherStatus');
const otherGrid = $('#otherGrid');
const feedback = $('#dialogFeedback');
const config = window.BOOKVERSE_CONFIG || {};
const configured = Boolean(config.supabaseUrl && config.supabaseAnonKey && /^https:\/\//.test(config.supabaseUrl));
let supabase = null, member = null, uploadedFiles = [], otherFiles = [], activeMonth = 'all';

function escapeHTML(s) {return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function formatSize(bytes) {return bytes < 1024*1024 ? `${Math.max(1,Math.round(bytes/1024))} KB` : `${(bytes/(1024*1024)).toFixed(1)} MB`;}
const coverISBN = {'01-1':'9780593536131','01-2':'9780593236598','02-1':'9780307389732','03-2':'9780156907392','05-1':'9781501160349','06-1':'9780385721790','06-2':'9780380730407','07-1':'9780375725845','08-1':'9780679745204','09-1':'9780393356250','10-1':'9780061120077'};
const coverCache = new Map();
function coverMarkup(b){return `<img class="real-cover" data-cover="${b.id}" alt="${escapeHTML(b.title)} book cover" loading="lazy" decoding="async" hidden>`;}
async function coverURL(b){
 if(coverCache.has(b.id))return coverCache.get(b.id);
 const task=(async()=>{if(coverISBN[b.id])return `https://covers.openlibrary.org/b/isbn/${coverISBN[b.id]}-M.jpg?default=false`;
 const q=new URLSearchParams({title:b.title,author:b.author,fields:'title,author_name,cover_i',limit:'8',lang:'en'});
 const res=await fetch('https://openlibrary.org/search.json?'+q,{signal:AbortSignal.timeout(6500)});if(!res.ok)throw Error('Catalog unavailable');const data=await res.json();
 const norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const title=norm(b.title), author=norm(b.author.split(' with ')[0]);
 const hit=data.docs?.find(d=>d.cover_i && norm(d.title).startsWith(title) && d.author_name?.some(a=>norm(a)===author));
 return hit?`https://covers.openlibrary.org/b/id/${hit.cover_i}-M.jpg?default=false`:null;})();coverCache.set(b.id,task);task.catch(()=>coverCache.delete(b.id));return task;
}
function tryCover(img,url){return new Promise(resolve=>{if(!url){resolve(false);return;}let done=false;const finish=ok=>{if(done)return;done=true;clearTimeout(timer);img.onload=null;img.onerror=null;if(!ok)img.removeAttribute('src');resolve(ok);};const timer=setTimeout(()=>finish(false),7000);img.onload=()=>finish(img.naturalWidth>1);img.onerror=()=>finish(false);img.loading='eager';img.src=url;});}
async function loadCover(img,b,local){if(!img||!b)return;img.hidden=true;let ok=await tryCover(img,local);if(!ok && b.id.startsWith("classic-")){const isbn=classicISBN[b.id.slice(8)];if(isbn)ok=await tryCover(img,`https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`);}if(!ok){try{ok=await tryCover(img,await coverURL(b));}catch{}}if(!ok){img.removeAttribute('src');return;}img.hidden=false;img.parentElement.classList.add('has-real-cover');}
function watchCovers(root){root.querySelectorAll('img[data-cover]').forEach(img=>{const b=books.find(x=>x.id===img.dataset.cover);if(b)loadCover(img,b,`assets/covers/${b.id}.jpg`);});}
function paintBooks() {
  if(document.querySelector("#yearSelect")?.value==="2027"){bookGrid.innerHTML="<p>The 2027 reading list has not been announced.</p>";return;}
  const filtered = books.filter(b => (activeMonth === 'all' || b.month === activeMonth) && (!$('#bookQuery') || `${b.title} ${b.author} ${b.genre} ${b.month}`.toLowerCase().includes($('#bookQuery').value.toLowerCase())) && (!$('#languageFilter')?.value || b.language===$('#languageFilter').value) && (!$('#genreFilter')?.value || b.genre===$('#genreFilter').value));
  bookGrid.innerHTML = filtered.map((b) => {
    const p = palette[b.monthIndex % palette.length];
    return `<article class="book-card"><div class="book-art" style="--art-bg:${p[0]};--art-accent:${p[2]};--cover-bg:${p[1]};--cover-text:${p[3]}"><span class="art-doodle" aria-hidden="true">${p[4]}</span><div class="book-cover" aria-hidden="true"><span class="cover-decoration">❦</span><span class="cover-title">${escapeHTML(b.title)}</span></div>${coverMarkup(b)}</div><div class="book-info"><div class="book-meta">${escapeHTML(b.month)} · Book ${b.id.slice(-1)}</div><h3>${escapeHTML(b.title)}</h3><small>${escapeHTML(b.author||"Author to be confirmed")} · ${escapeHTML(b.language+" · "+b.genre)}</small><button type="button" class="book-action" data-detail="${b.id}">Book details ↗</button><button type="button" class="book-action" data-find="${b.id}">Find shared files ↗</button></div></article>`;
  }).join('');
  watchCovers(bookGrid);
}
monthPicker.innerHTML += months.map(m=> `<button class="month" data-month="${m}" type="button">${m}</button>`).join('');
monthPicker.addEventListener('click', e=> {const btn=e.target.closest('[data-month]');if(!btn)return;activeMonth=btn.dataset.month;monthPicker.querySelectorAll('.month').forEach(x=>x.classList.toggle('active',x===btn));paintBooks();});
bookGrid.addEventListener('click', e=> {const btn=e.target.closest('[data-find]');if(!btn)return;const b=books.find(x=>x.id===btn.dataset.find);if(!b)return;$('#librarySearch').value=b.title;renderFiles();$('#shared-library').scrollIntoView({behavior:'smooth'});});
$('#uploadBook').innerHTML = books.map(b=>`<option value="${b.id}">${escapeHTML(b.month)} · ${escapeHTML(b.title)}</option>`).join('');
paintBooks();

function parseObject(obj) {
  // The two shelf formats are: 01-1--uuid--filename and other--uuid--title--filename.
  const otherMatch = /^other--([a-f0-9-]+)--([A-Za-z0-9._-]+)--([A-Za-z0-9._-]+)$/.exec(obj.name);
  if (otherMatch) return {
    key: obj.name, kind: 'other', title: otherMatch[2].replace(/_/g, ' '),
    original: otherMatch[3], size: obj.metadata?.size ?? 0,
    created: obj.created_at || '', ext: otherMatch[3].split('.').pop().toUpperCase()
  };
  const match = /^([0-9]{2}-[12])--([a-f0-9-]+)--(.+)$/.exec(obj.name);
  if (!match) return null;
  const book = books.find(b => b.id === match[1]); if (!book) return null;
  return {key: obj.name, kind: 'reading', book, original: match[3], size: obj.metadata?.size ?? 0,
    created: obj.created_at || '', ext: match[3].split('.').pop().toUpperCase()};
}
function fileCard(f) {
  const url = supabase.storage.from(config.bucket || 'bookclub-files').getPublicUrl(f.key,{download:f.original}).data.publicUrl;
  const date = f.created ? new Date(f.created).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : 'Shared file';
  const title = f.kind === 'other' ? f.title : f.book.title;
  return `<article class="file-item"><div class="file-icon">${escapeHTML(f.ext.slice(0,5))}</div><div class="file-info"><strong title="${escapeHTML(title)}">${escapeHTML(title)}</strong><small>${escapeHTML(f.original)} · ${escapeHTML(date)}${f.size ? ' · ' + formatSize(f.size) : ''}</small></div><a class="download-btn" href="${escapeHTML(url)}" aria-label="Download ${escapeHTML(f.original)}">↓ Download</a></article>`;
}
function renderFiles() {
  const query = $('#librarySearch').value.trim().toLocaleLowerCase();
  const filtered = uploadedFiles.filter(f => `${f.book.title} ${f.original} ${f.book.month}`.toLocaleLowerCase().includes(query));
  $('#fileCount').textContent = `${uploadedFiles.length} shared file${uploadedFiles.length === 1 ? '' : 's'}`;
  fileGrid.innerHTML = filtered.map(fileCard).join('');
  if (!filtered.length && uploadedFiles.length && query) statusEl.textContent = 'No matching files yet. Try another title or filename.';
  else if (!uploadedFiles.length && configured) statusEl.textContent = 'The shelf is waiting for its first shared book. Be the first to contribute!';
  else statusEl.textContent = '';
}
function renderOtherFiles() {
  const query = $('#otherSearch').value.trim().toLocaleLowerCase();
  const filtered = otherFiles.filter(f => `${f.title} ${f.original}`.toLocaleLowerCase().includes(query));
  $('#otherCount').textContent = `${otherFiles.length} shared book${otherFiles.length === 1 ? '' : 's'}`;
  otherGrid.innerHTML = filtered.map(fileCard).join('');
  if (!filtered.length && otherFiles.length && query) otherStatus.textContent = 'No matching books. Try a different search.';
  else if (!otherFiles.length && configured) otherStatus.textContent = 'The Other Books shelf is waiting for its first discovery. ✦';
  else otherStatus.textContent = '';
}
$('#librarySearch').addEventListener('input', renderFiles);
$('#otherSearch').addEventListener('input', renderOtherFiles);
async function loadFiles() {
  if (!supabase) {
    $('#fileCount').textContent='Unavailable';$('#otherCount').textContent='Unavailable';statusEl.textContent = 'File sharing is not connected yet.';
    otherStatus.textContent = 'File sharing is not connected yet.';
    return;
  }
  fileGrid.innerHTML=otherGrid.innerHTML='<div class="skeleton"></div><div class="skeleton"></div>'; $('#fileCount').textContent='Loading…';$('#otherCount').textContent='Loading…';statusEl.textContent = 'Opening the shared bookshelf...';
  otherStatus.textContent = 'Discovering more books...';
  try {
    let result = [];
    for (let offset = 0; offset < 500; offset += 100) {
      const {data,error} = await deadline(supabase.storage.from(config.bucket || 'bookclub-files').list('',{limit:100,offset,sortBy:{column:'created_at',order:'desc'}}));
      if (error) throw error;
      result.push(...data); if (data.length < 100) break;
    }
    const entries = result.map(parseObject).filter(Boolean).sort((a,b) => b.created.localeCompare(a.created));
    uploadedFiles = entries.filter(f => f.kind === 'reading');
    otherFiles = entries.filter(f => f.kind === 'other');
    renderFiles(); renderOtherFiles(); document.querySelectorAll(".v4-updated").forEach(x=>x.textContent="Last refreshed: "+new Date().toLocaleString());
    if (result.length >= 500) {
      statusEl.textContent = 'Showing up to 500 newest shared files.';
      otherStatus.textContent = 'Showing up to 500 newest shared files.';
    }
  } catch(e) {
    fileGrid.replaceChildren();otherGrid.replaceChildren();
    $('#fileCount').textContent='Unavailable';$('#otherCount').textContent='Unavailable';statusEl.textContent = `Could not load shared files: ${e.message}`;
    otherStatus.textContent = `Could not load other books: ${e.message}`;
  }
}
$('#refreshFiles').addEventListener('click', loadFiles);
$('#refreshOther').addEventListener('click', loadFiles);

const dialog=$('#clubDialog');
function setFeedback(message){feedback.textContent=message;}
function showDialog(){if(dialog.open)return;setFeedback('');dialog.showModal();}
document.querySelectorAll('[data-upload]').forEach(btn=>btn.addEventListener('click',()=>{showDialog();if(!member && !configured)setFeedback('Uploads will become available once the club owner connects Supabase.');}));
$('#accountButton').addEventListener('click',showDialog);
function changeShelf(value) {
  const isOther = value === 'other';
  $('#uploadType').value = isOther ? 'other' : 'reading';
  $('#readingBookField').hidden = isOther;
  $('#otherTitleField').hidden = !isOther;
  $('#uploadBook').required = !isOther;
  $('#otherTitle').required = isOther;
}
$('#uploadType').addEventListener('change', e => changeShelf(e.target.value));
document.querySelectorAll('[data-upload-other]').forEach(btn => btn.addEventListener('click', () => {
  changeShelf('other'); showDialog();
}));
changeShelf('reading');
function syncMember(){
  $('#authPanel').hidden=Boolean(member);
  $('#signedPanel').hidden=!member;
  $('#signedEmail').textContent=member?.email||''; if(!member){document.getElementById('admin-console')?.setAttribute('hidden','');document.querySelector('.admin-entry')?.setAttribute('hidden','');}
}
$('#loginForm').addEventListener('submit', async e=> {
  e.preventDefault();
  if(!supabase){setFeedback('The file-sharing service has not been configured by the club owner.');return;}
  const btn=e.target.querySelector('button'); btn.disabled=true;btn.textContent='Sending...';
  try{const email=e.target.elements.email.value.trim();const {error}=await supabase.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname}});if(error)throw error;setFeedback('Check your inbox for a verification code or sign-in link.');}
  catch(err){setFeedback(err.message);}finally{btn.disabled=false;btn.textContent='Send verification code ↗';}
});
$('#signOut').addEventListener('click', async()=>{if(!supabase)return;await supabase.auth.signOut();member=null;syncMember();setFeedback('You have signed out.');});
$('#uploadForm').addEventListener('submit', async e=> {
  e.preventDefault();if(!supabase||!member){setFeedback('Please sign in first.');return;}
  const file=$('#uploadFile').files?.[0], bookId=$('#uploadBook').value;
  const isOther=$('#uploadType').value==='other';
  if(!file){setFeedback('Choose a book file first.');return;}
  if(!/\.(pdf|epub|docx|txt|mobi)$/i.test(file.name)){setFeedback('This file type is not supported.');return;}
  if(file.size>20*1024*1024){setFeedback('Please choose a file under 20 MB.');return;}
  const safeFileName=file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g,'_').replace(/^\.+/,'').slice(-110)||'book.pdf';
  const rawTitle=$('#otherTitle').value.trim();
  if(isOther && !rawTitle){setFeedback('Please enter a book title.');return;}
  const safeTitle=rawTitle.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g,'_').replace(/^\.+/,'').slice(0,80).replace(/_+/g,'_') || 'Untitled';
  const objectName=isOther
    ? `other--${crypto.randomUUID()}--${safeTitle}--${safeFileName}`
    : `${bookId}--${crypto.randomUUID()}--${safeFileName}`;
  const btn=$('#uploadSubmit');btn.disabled=true;btn.textContent='Uploading...';setFeedback('Uploading your file securely...');
  try {
    if(!await invited()) throw Error("Invited members only.");
    await uploadWithProgress(objectName,file);
    $('#uploadFile').value='';if(isOther)$('#otherTitle').value='';setFeedback('Book uploaded! Your club can now download it.');await loadFiles();
  }catch(err){setFeedback(`Upload failed: ${err.message}. If you are not on the club member list, ask the organizer for access.`);}
  finally{btn.disabled=false;btn.textContent='Upload to the club ↗';}
});

async function initialize(){
  syncMember();
  if(!configured){await loadFiles();return;}
  try {
    const {getClient}=await import('./bv-client.js?v=750');
    supabase=getClient();
    const {data}=await supabase.auth.getUser();member=data.user;
    supabase.auth.onAuthStateChange((_event,session)=>{member=session?.user||null;syncMember();});
    syncMember();
    import('./newsletter/ui.js').then(({installNewsletter})=>installNewsletter(supabase,()=>member)).catch(err=>console.warn('Newsletter unavailable:',err));
    await loadFiles();
  }catch(err){$('#fileCount').textContent='Unavailable';$('#otherCount').textContent='Unavailable';statusEl.textContent=`File-sharing connection failed: ${err.message}`;otherStatus.textContent=statusEl.textContent;}
}
initialize();

const navLinks=[...document.querySelectorAll('.nav-link')];
const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){navLinks.forEach(a=>a.classList.toggle('active',a.hash===`#${entry.target.id}`));}})},{rootMargin:'-90px 0px -65% 0px'});
document.querySelectorAll('main section[id]').forEach(x=>observer.observe(x));

// Reading Journal and safe online previews
const journal=document.createElement('section');journal.id='reading-journal';journal.className='section-shell journal';journal.innerHTML=`<span class="pill-label">✦ STORIES IN NUMBERS</span><h2>Our Reading <em>Journal</em></h2><p>Every reader, every chapter, every thought.</p><label>Choose a book <select id="journalBook"></select></label><div id="journalStats"></div><div id="journalReviews"></div><form id="statsForm" class="stack-form"><h3>Update group statistics</h3><label>Currently reading<input name="reading" type="number" min="0" step="1"></label><label>Finished<input name="finished" type="number" min="0" step="1"></label><label>Scores used in the average (comma separated, 0–5, step 0.01)<input name="ratings" placeholder="3, 4, 4.5"></label><button class="button button-primary">Save statistics</button></form><form id="reviewForm" class="stack-form"><h3>Write your review</h3><p>Reviews and display names are public. Do not include personal information.</p><label>Display name<input name="display_name" required maxlength="60"></label><label>Book review<textarea name="review" required maxlength="5000" rows="5"></textarea></label><button class="button button-primary">Save my review</button></form><p id="journalStatus" role="status"></p>`;document.querySelector('.closing').before(journal);
const seed={'11-1':{reading:24,finished:11,ratings:[3,3.5,4.5,4.8,3.5,3.5,3.5,3,4]},'11-2':{reading:3,finished:null,ratings:[]}};
function journalOptions(){const select=$('#journalBook'),old=select.value;const opts=[...books,...Array.from(new Set(otherFiles.map(f=>f.title))).map(title=>({id:'other:'+title,title,month:'Other Books'}))];select.innerHTML=opts.map(b=>`<option value="${escapeHTML(b.id)}">${escapeHTML(b.month+' · '+b.title)}</option>`).join('');select.value=opts.some(b=>b.id===old)?old:'11-1';}
journalOptions();let journalVersion=0;
async function refreshJournal(){const version=++journalVersion,id=$('#journalBook').value;let stat={},reviews=[];$('#journalStatus').textContent='';if(supabase){try{const [a,b]=await Promise.all([supabase.from('reading_stats').select('*').eq('book_id',id).maybeSingle(),supabase.from('book_reviews').select('display_name,review,rating,user_id').eq('book_id',id)]);if(a.error||b.error)throw a.error||b.error;stat=a.data||{};reviews=b.data||[];}catch(e){if(version===journalVersion)$('#journalStatus').textContent='Live journal unavailable: '+e.message;}}else $('#journalStatus').textContent='Connecting to the club…';if(version!==journalVersion)return;const ratings=(stat.ratings||[]).map(Number); const summary=await getRatingSummary(); if(version!==journalVersion)return; const live=summary?.find(x=>x.book_id===id); const avg=live?Number(live.average).toFixed(2):'—';const max=Math.max(1,stat.reading||0,stat.finished||0);const bar=(label,n)=>`<div class="journal-bar"><span>${label}</span><div><i style="width:${n==null?0:n/max*100}%"></i></div><strong>${n??'—'}</strong></div>`;const counts={};ratings.forEach(r=>counts[r]=(counts[r]||0)+1);$('#journalStats').innerHTML=`<div class="journal-metrics"><div>Reading<strong>${stat.reading??'—'}</strong></div><div>Finished<strong>${stat.finished??'—'}</strong></div><div>Average rating<strong>${avg}</strong><small> / 5 · ${live?.total??0} official scores · High ${live?.highest??"—"} · Low ${live?.lowest??"—"}</small></div></div><h3>Reading activity</h3>${bar('Reading',stat.reading)}${bar('Finished',stat.finished)}<h3>Rating distribution</h3>${Object.keys(counts).sort((a,b)=>a-b).map(r=>`<div class="journal-bar"><span>${r} / 5</span><div><i style="width:${counts[r]/Math.max(...Object.values(counts))*100}%"></i></div><strong>${counts[r]}</strong></div>`).join('')||'<p>No scores yet.</p>'}`;$('#journalReviews').innerHTML='<h3>Book Reviews</h3>'+(reviews.map(r=>`<article class="journal-review"><strong>${escapeHTML(r.display_name)}</strong><p>${escapeHTML(r.review)}</p></article>`).join('')||'<p>No reviews yet.</p>');renderOwnReviews(reviews,id);const f=$('#statsForm');f.elements.reading.value=stat.reading??'';f.elements.finished.value=stat.finished??'';f.elements.ratings.value=ratings.join(', ');const mine=reviews.find(r=>r.user_id===member?.id),rf=$('#reviewForm');rf.elements.display_name.value=mine?.display_name||'';rf.elements.review.value=mine?.review||'';}
$('#journalBook').addEventListener('change',refreshJournal);
async function saveJournal(e,kind){e.preventDefault();if(!supabase||!member){showDialog();return;}const f=e.target,button=f.querySelector('button'),id=$('#journalBook').value;button.disabled=true;try{let row={book_id:id};if(kind==='reading_stats'){const val=n=>f.elements[n].value===''?null:Number(f.elements[n].value);const raw=f.elements.ratings.value.trim();const ratings=raw?raw.split(',').map(x=>x.trim()===''?NaN:Number(x)):[];if(ratings.some(x=>!Number.isFinite(x)||x<0||x>5||Math.abs(x*100-Math.round(x*100))>1e-8))throw Error('Enter scores from 0 to 5 in steps of 0.01.');Object.assign(row,{reading:val('reading'),finished:val('finished'),ratings});}else Object.assign(row,{user_id:member.id,display_name:f.elements.display_name.value.trim(),review:f.elements.review.value.trim()});const {error}=await supabase.from(kind).upsert(row);if(error)throw error;await refreshJournal();refreshRatingCards();$('#journalStatus').textContent='Saved to the club.';}catch(err){$('#journalStatus').textContent=err.message;}finally{button.disabled=false;}}
$('#statsForm').hidden=true;$('#statsForm').style.display='none';$('#reviewForm').addEventListener('submit',e=>saveJournal(e,'book_reviews'));
const originalLoad=loadFiles;loadFiles=async function(){await originalLoad();journalOptions();};
// Initial connection is asynchronous; refresh once the existing client becomes available.
let attempts=0;const journalTimer=setInterval(()=>{if(supabase||++attempts>=30){clearInterval(journalTimer);journalOptions();refreshJournal();}},500);refreshJournal();
const preview=document.createElement('dialog');preview.className='club-dialog preview-dialog';preview.innerHTML='<form method="dialog"><button class="dialog-close" aria-label="Close preview">×</button></form><h2 id="previewTitle">Read Online</h2><div id="previewBody"></div>';document.body.append(preview);let previewVersion=0;preview.addEventListener('close',()=>{previewVersion++;$('#previewBody').replaceChildren();});
function addPreviewButtons(){for(const grid of [fileGrid,otherGrid])for(const item of grid.querySelectorAll('.file-item')){if(item.querySelector('.preview-btn'))continue;const a=item.querySelector('.download-btn');if(!a)continue;const f=[...uploadedFiles,...otherFiles].find(x=>supabase.storage.from(config.bucket||'bookclub-files').getPublicUrl(x.key,{download:x.original}).data.publicUrl===a.getAttribute('href'));if(!f)continue;const b=document.createElement('button');b.type='button';b.className='outline-btn preview-btn';b.textContent='Read online';b.onclick=()=>openPreview(f);a.before(b);const j=document.createElement('button');j.type='button';j.className='outline-btn preview-btn';j.textContent='Journal';j.onclick=()=>{journalOptions();$('#journalBook').value=f.kind==='other'?'other:'+f.title:f.book.id;refreshJournal();loadPersonal();journal.scrollIntoView({behavior:'smooth'});};a.before(j);}}
new MutationObserver(addPreviewButtons).observe(fileGrid,{childList:true});new MutationObserver(addPreviewButtons).observe(otherGrid,{childList:true});addPreviewButtons();
async function openPreview(f){const v=++previewVersion,body=$('#previewBody');$('#previewTitle').textContent=f.kind==='other'?f.title:f.book.title;body.textContent='Opening book…';preview.showModal();const url=supabase.storage.from(config.bucket||'bookclub-files').getPublicUrl(f.key).data.publicUrl;try{if(f.ext==='PDF'){const frame=document.createElement('iframe');frame.title='PDF preview';frame.src=url;frame.setAttribute('sandbox','allow-same-origin');body.replaceChildren(frame);const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Open PDF in browser if preview is unavailable';body.append(a);return;}if(!['TXT','DOCX','EPUB'].includes(f.ext))throw Error('Online preview is unavailable for this format. Please download the file.');const response=await fetch(url);if(!response.ok)throw Error('Unable to open file.');let content;if(f.ext==='TXT')content=await response.text();else{const {default:JSZip}=await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm');const zip=await JSZip.loadAsync(await response.arrayBuffer());const parser=new DOMParser();if(f.ext==='DOCX'){const xml=await zip.file('word/document.xml').async('string');content=Array.from(parser.parseFromString(xml,'application/xml').getElementsByTagNameNS('*','p')).map(p=>Array.from(p.getElementsByTagNameNS('*','t')).map(t=>t.textContent).join('')).join('\n\n');}else{const container=parser.parseFromString(await zip.file('META-INF/container.xml').async('string'),'application/xml');const path=container.getElementsByTagNameNS('*','rootfile')[0].getAttribute('full-path');const opf=parser.parseFromString(await zip.file(path).async('string'),'application/xml');const manifest=new Map(Array.from(opf.getElementsByTagNameNS('*','item')).map(x=>[x.getAttribute('id'),x.getAttribute('href')]));const parts=[];for(const item of opf.getElementsByTagNameNS('*','itemref')){const href=manifest.get(item.getAttribute('idref'));if(!href)continue;const resolved=new URL(href,'https://local.invalid/'+path).pathname.slice(1);const entry=zip.file(decodeURIComponent(resolved));if(!entry)continue;const doc=parser.parseFromString(await entry.async('string'),'application/xhtml+xml');parts.push(Array.from(doc.getElementsByTagNameNS('*','body')).map(x=>x.textContent).join('\n'));}content=parts.join('\n\n');}}if(v!==previewVersion)return;const pre=document.createElement('pre');pre.className='reading-text';pre.textContent=content||'No readable text found.';body.replaceChildren(pre);}catch(e){if(v===previewVersion)body.textContent=e.message;}}

// V4 community extension
for(const [id,key] of [['languageFilter','language'],['genreFilter','genre']]){const el=$('#'+id);for(const v of [...new Set(books.map(b=>b[key]).filter(Boolean))].sort())el.add(new Option(v,v));el.addEventListener('change',paintBooks);}
$('#bookQuery').addEventListener('input',paintBooks);
for(const el of [statusEl,otherStatus]){const p=document.createElement('p');p.className='v4-updated';p.textContent='Not refreshed yet';el.before(p);}
const detail=document.createElement('dialog');detail.className='club-dialog v4-detail';detail.innerHTML='<form method="dialog"><button class="dialog-close" aria-label="Close">×</button></form><div class="dialog-content" id="detailBody"></div>';document.body.append(detail);
function goJournal(id){journalOptions();$('#journalBook').value=id;refreshJournal();loadPersonal();journal.scrollIntoView({behavior:'smooth'});}
function showDetail(b){const files=uploadedFiles.filter(f=>f.book.id===b.id);$('#detailBody').innerHTML=`<div class="detail-cover"><div class="detail-cover-placeholder">❦</div>${coverMarkup(b)}</div><h2>${escapeHTML(b.title)}</h2><p>${escapeHTML(b.author||'Author to be confirmed')} · ${escapeHTML(b.language||'Language to be confirmed')} · ${escapeHTML(b.genre||'Unclassified')}</p><p>${escapeHTML(b.month)} selection in our 2026 reading journey. ${escapeHTML(descriptions[b.id]||'A club introduction has not been added yet.')}</p><div id="detailFiles">${files.map(fileCard).join('')||'<p>No shared edition yet.</p>'}</div><button class="button button-primary" id="detailJournal">Reviews & reading progress</button>`;$('#detailJournal').onclick=()=>{detail.close();goJournal(b.id);};for(const [i,item] of [...$('#detailFiles').querySelectorAll('.file-item')].entries()){const btn=document.createElement('button');btn.className='outline-btn';btn.textContent='Read online';btn.onclick=()=>{detail.close();openPreview(files[i]);};item.append(btn);}detail.showModal();watchCovers(detail);mountRating(b.id);}
const descriptions={'01-1':'A nature journal observing birds and the rhythms of everyday life.','01-2':'A discussion of longevity and preventive health.','02-1':'Love, memory and the passage of decades.','02-2':'A horse and the human bonds shaped by war.','03-1':'Nature writing about finding connection in the living world.','04-1':'A widow seeks independence in later life.','04-2':'A mysterious city, memory and the boundaries of reality.','05-1':'Science, classification and the search for meaning.','05-2':'Rabbits seek a new home in an epic adventure.','06-1':'A mistake changes lives across decades.','06-2':'A new marriage haunted by the memory of a former wife.','07-1':'A dark tale of obsession and scent.','07-2':'Food, gender and social expectations in Japan.','08-1':'Intersecting lives in the aftermath of war.','09-1':'An ancient epic of homecoming and endurance.','09-2':'A modern retelling of the Greek homecoming myth.','10-1':'Growing up amid hardship in Brooklyn.','10-2':'Explore identity and belonging through this club selection.','11-1':'A life unfolds through letters, relationships and the enduring power of correspondence.','11-2':'A German novel exploring memory, history and the upheavals of the twentieth century.','12-1':'A family Christmas gathering becomes a mystery for Hercule Poirot.','12-2':'A paranormal romance in the world of Bride.','08-2':'Sherlock Holmes investigates a legend surrounding a family on the moor.','03-2':'A family and its guests reflect on time, art and relationships.'};
bookGrid.addEventListener('click',e=>{const btn=e.target.closest('[data-detail]');if(btn)showDetail(books.find(b=>b.id===btn.dataset.detail));});
const demo=document.createElement('section');demo.id='classics';demo.className='section-shell v4-panel';demo.innerHTML='<h2>Classics Library</h2><p>23 English classics · US public domain editions. Check local copyright rules.</p><input id="classicSearch" type="search" placeholder="Search classics"><div id="classicGrid" class="v4-cards"></div>';$('#other-books').after(demo);
const classicBooks=[[1342, "Pride and Prejudice", "Jane Austen"], [1260, "Jane Eyre", "Charlotte Brontë"], [1661, "The Adventures of Sherlock Holmes", "Arthur Conan Doyle"], [11, "Alice’s Adventures in Wonderland", "Lewis Carroll"], [174, "The Picture of Dorian Gray", "Oscar Wilde"], [84, "Frankenstein", "Mary Shelley"], [345, "Dracula", "Bram Stoker"], [2701, "Moby-Dick", "Herman Melville"], [98, "A Tale of Two Cities", "Charles Dickens"], [1400, "Great Expectations", "Charles Dickens"], [768, "Wuthering Heights", "Emily Brontë"], [514, "Little Women", "Louisa May Alcott"], [45, "Anne of Green Gables", "L. M. Montgomery"], [113, "The Secret Garden", "Frances Hodgson Burnett"], [120, "Treasure Island", "Robert Louis Stevenson"], [74, "The Adventures of Tom Sawyer", "Mark Twain"], [35, "The Time Machine", "H. G. Wells"], [36, "The War of the Worlds", "H. G. Wells"], [43, "The Strange Case of Dr. Jekyll and Mr. Hyde", "Robert Louis Stevenson"], [1080, "A Modest Proposal", "Jonathan Swift"], [1184, "The Count of Monte Cristo", "Alexandre Dumas"], [2554, "Crime and Punishment", "Fyodor Dostoevsky"], [76, "Adventures of Huckleberry Finn", "Mark Twain"]];
const classicISBN={"1342": "9780141439518", "1260": "9780141441146", "1661": "9780141034355", "11": "9780141439761", "174": "9780141439570", "84": "9780141439471", "345": "9780141439846", "2701": "9780142437247", "98": "9780141439600", "1400": "9780141439563", "768": "9780141439556", "514": "9780147514011", "45": "9780141321592", "113": "9780141321066", "120": "9780141321004", "74": "9780143039563", "35": "9780141439976", "36": "9780141441030", "43": "9780141439730", "1080": "9780140436426", "1184": "9780140449266", "2554": "9780143058144", "76": "9780142437179"};
function drawClassics(){const q=$('#classicSearch').value.toLowerCase();$('#classicGrid').innerHTML=classicBooks.filter(b=>b.join(' ').toLowerCase().includes(q)).map(([n,t,a],i)=>`<article><div class="classic-cover" style="--classic-hue:${(i*47+150)%360}"><span>❦</span><strong>${escapeHTML(t)}</strong><small>${escapeHTML(a)}</small><img class="classic-real-cover" data-classic-cover="${n}" alt="${escapeHTML(t)} cover" loading="lazy" decoding="async" hidden></div><h3>${escapeHTML(t)}</h3><p>${escapeHTML(a)}</p><button class="outline-btn" data-classic="${n}">Read online</button> <a class="download-btn" href="assets/books/${n}.epub" download>EPUB</a><p><a href="https://www.gutenberg.org/ebooks/${n}" target="_blank" rel="noopener">Source / backup</a></p></article>`).join('');$('#classicGrid').querySelectorAll('.classic-real-cover').forEach(img=>classicCoverObserver.observe(img.parentElement));}

const classicCoverObserver={observe(el){const img=el.querySelector('img');const n=Number(img.dataset.classicCover);const b=classicBooks.find(x=>x[0]===n);if(!b)return;loadCover(img,{id:'classic-'+n,title:b[1],author:b[2]},`assets/books/${n}.jpg`);}};
$('#classicSearch').oninput=drawClassics;drawClassics();demo.addEventListener('click',async e=>{const n=Number(e.target.dataset.classic);if(!classicBooks.some(b=>b[0]===n))return;const v=++previewVersion;$('#previewTitle').textContent=classicBooks.find(b=>b[0]===n)[1];const body=$('#previewBody');body.textContent='Opening book…';preview.showModal();try{const r=await fetch(`assets/books/${n}.txt`);if(!r.ok)throw Error('Local edition not available yet. Use the source link or try again after the library build.');const t=await r.text();if(v!==previewVersion)return;const pre=document.createElement('pre');pre.className='reading-text';pre.textContent=t;body.replaceChildren(pre);}catch(err){if(v===previewVersion)body.textContent=err.message;}});

$('#uploadFile').addEventListener('change',()=>{const f=$('#uploadFile').files[0];const msg=!f?'':! /\.(pdf|epub|docx|txt|mobi)$/i.test(f.name)?'Unsupported format / 不支持此格式':f.size>20*1024*1024?'Maximum 20 MB / 文件超过20 MB':'Ready / 可以上传';$('#uploadCheck').textContent=msg;$('#uploadFile').setCustomValidity(f&&(!/\.(pdf|epub|docx|txt|mobi)$/i.test(f.name)||f.size>20*1024*1024)?msg:'');});
async function uploadWithProgress(name,file){const {data,error}=await supabase.auth.getSession();if(error||!data.session)throw Error('Sign in again.');const bar=$('#uploadProgress');bar.hidden=false;bar.value=0;await new Promise((resolve,reject)=>{const x=new XMLHttpRequest();x.open('POST',config.supabaseUrl.replace(/\/$/,'')+'/storage/v1/object/'+encodeURIComponent(config.bucket||'bookclub-files')+'/'+encodeURIComponent(name));x.setRequestHeader('apikey',config.supabaseAnonKey);x.setRequestHeader('Authorization','Bearer '+data.session.access_token);x.setRequestHeader('x-upsert','false');x.setRequestHeader('Content-Type',file.type||'application/octet-stream');x.upload.onprogress=e=>{if(e.lengthComputable)bar.value=Math.min(99,e.loaded/e.total*100);};x.onload=()=>{if(x.status>=200&&x.status<300){bar.value=100;resolve();}else reject(Error('Storage rejected upload ('+x.status+')'));};x.onerror=()=>reject(Error('Network error'));x.ontimeout=()=>reject(Error('Upload timed out'));x.timeout=180000;x.send(file);});}
const community=document.createElement('section');community.id='community';community.className='section-shell v4-panel';community.innerHTML='<h2>Community dashboard</h2><p id="communityStatus" role="status">Connecting…</p><h3>Monthly reading activity</h3><select id="chartMonth"></select><div id="monthChart"></div><h3>2026 reading leaderboard</h3><p>Finished annual selections, using member-chosen public aliases. Historical group totals are separate.</p><div id="leaderboard"></div><h3>Release notes · V5.1</h3><p>Book details, personal progress, daily check-ins, featured reviews, responsive shelves and upload progress.</p>';journal.after(community);
months.forEach((m,i)=>$('#chartMonth').add(new Option(m,String(i+1).padStart(2,'0'))));$('#chartMonth').value='11';
const featured=document.createElement('section');featured.className='section-shell v4-panel';featured.innerHTML='<h2>Featured reviews</h2><div id="featuredReviews">No featured reviews yet.</div>';$('.intro').after(featured);
const personal=document.createElement('form');personal.className='stack-form';personal.innerHTML='<h3>My reading journey</h3><p>Choose a public nickname for the leaderboard. Your individual progress is private.</p><label>Nickname<input name="alias" required maxlength="60"></label><label>Status<select name="status"><option>Want to Read</option><option>Reading</option><option>Finished</option></select></label><label>Progress (%)<input name="progress" type="number" min="0" max="100" required value="0"></label><button class="button button-primary">Save my progress</button><button type="button" class="outline-btn" id="checkin">Check in today</button><p id="personalStatus" role="status"></p>';$('#journalStats').after(personal);
let personalVersion=0,nickCheck=0,nickTimer;
const nickInput=personal.elements.alias;
const nickHint=document.createElement('p');nickHint.setAttribute('role','status');nickInput.after(nickHint);
const rename=document.createElement('button');rename.type='button';rename.className='outline-btn';rename.textContent='Change nickname';nickHint.after(rename);rename.hidden=true;
rename.onclick=()=>{nickInput.readOnly=false;nickInput.focus();nickHint.textContent='Choose a new unique nickname, then save.';};
nickInput.addEventListener('input',()=>{clearTimeout(nickTimer);const v=++nickCheck,uid=member?.id,name=nickInput.value.trim();nickHint.textContent='';if(!uid||!name)return;nickTimer=setTimeout(async()=>{const {data,error}=await supabase.rpc('bv_nickname_available',{p_name:name});if(v!==nickCheck||member?.id!==uid)return;nickHint.textContent=error?'Unable to check nickname.':data?'Nickname available.':'This nickname is already taken. Please choose another one.';},350);});
async function loadPersonal(){const v=++personalVersion;++nickCheck;clearTimeout(nickTimer);nickInput.value='';nickInput.readOnly=false;rename.hidden=true;nickHint.textContent='';personal.elements.status.value='Want to Read';personal.elements.progress.value=0;$('#personalStatus').textContent='';if(!supabase||!member)return;const uid=member.id;const [p,n]=await Promise.all([supabase.from('bv_progress').select('*').eq('user_id',uid).eq('book_id',$('#journalBook').value).maybeSingle(),supabase.rpc('bv_my_nickname')]);if(v!==personalVersion||member?.id!==uid)return;if(p.error||n.error){$('#personalStatus').textContent=(p.error||n.error).message;return;}if(n.data){nickInput.value=n.data;nickInput.readOnly=true;rename.hidden=false;}if(p.data){personal.elements.status.value=p.data.status;personal.elements.progress.value=p.data.progress;}}
$('#journalBook').addEventListener('change',loadPersonal);personal.onsubmit=async e=>{e.preventDefault();if(!member||!supabase){showDialog();return;}const uid=member.id,book=$('#journalBook').value,status=personal.elements.status.value,progress=status==='Finished'?100:Number(personal.elements.progress.value),name=nickInput.value.trim(),btn=personal.querySelector('button[type="submit"],button:not([type])');if(btn)btn.disabled=true;try{const n=await supabase.rpc('bv_set_nickname',{p_name:name});if(n.error)throw n.error;if(member?.id!==uid)return;const {error}=await supabase.from('bv_progress').upsert({user_id:uid,book_id:book,status,progress,display_name:n.data,updated_at:new Date().toISOString()});if(error)throw error;await loadPersonal();$('#personalStatus').textContent='Progress saved.';refreshCommunity();}catch(err){$('#personalStatus').textContent=err.message||'Unable to save.';}finally{if(btn)btn.disabled=false;}};

$('#checkin').onclick=async()=>{if(!member||!supabase){showDialog();return;}const {error}=await supabase.from('bv_checkins').insert({user_id:member.id,book_id:$('#journalBook').value});$('#personalStatus').textContent=error?(error.code==='23505'?'Already checked in today.':error.message):'Checked in today!';};
let allStats=[],isAdmin=false;function drawMonth(){const m=$('#chartMonth').value;const entries=books.filter(b=>b.id.startsWith(m));const max=Math.max(1,...allStats.flatMap(s=>[s.reading||0,s.finished||0]));$('#monthChart').innerHTML=entries.map(b=>{const s=allStats.find(x=>x.book_id===b.id)||{};const r=s.ratings||[];return `<article class="journal-review"><h3>${escapeHTML(b.title)}</h3>${[['Reading',s.reading],['Finished',s.finished]].map(([label,n])=>`<div class="journal-bar"><span>${label}</span><div><i style="width:${(n||0)/max*100}%"></i></div><strong>${n??'—'}</strong></div>`).join('')}<p>Average rating: ${r.length?(r.reduce((a,b)=>a+Number(b),0)/r.length).toFixed(2):'—'}</p></article>`;}).join('');}$('#chartMonth').onchange=drawMonth;drawMonth();
async function refreshCommunity(){if(!supabase){$('#communityStatus').textContent='Live community unavailable.';return;}try{const [s,l,f,r]=await Promise.all([supabase.from('reading_stats').select('*'),supabase.rpc('bv_leaderboard'),supabase.from('bv_featured').select('*'),supabase.from('book_reviews').select('book_id,user_id,display_name,review,rating')]);for(const x of [s,l,f,r])if(x.error)throw x.error;allStats=s.data;drawMonth();$('#leaderboard').innerHTML=l.data.map((x,i)=>`<p>${i+1}. ${escapeHTML(x.display_name)} · ${x.finished} finished</p>`).join('')||'No personal completion records yet.';$('#featuredReviews').innerHTML=r.data.filter(x=>f.data.some(y=>y.book_id===x.book_id&&y.user_id===x.user_id)).map(x=>`<article class="journal-review"><strong>${escapeHTML(books.find(b=>b.id===x.book_id)?.title||x.book_id)}</strong><p>${escapeHTML(x.review)}</p><small>${escapeHTML(x.display_name)}</small></article>`).join('')||'No featured reviews yet.';$('#communityStatus').textContent='Updated '+new Date().toLocaleString();}catch(e){$('#communityStatus').textContent='Community data unavailable: '+e.message;}}
const admin=document.createElement('div');admin.id='admin-console';admin.className='section-shell v4-panel';admin.hidden=true;community.after(admin);const adminLink=document.createElement('button');adminLink.className='outline-btn admin-entry';adminLink.textContent='Admin Console';adminLink.hidden=true;adminLink.onclick=()=>{renderAdmin();admin.scrollIntoView({behavior:'smooth'});};$('.nav-actions').prepend(adminLink);async function checkAdmin(){const id=member?.id;isAdmin=false;renderAdmin();if(!id||!supabase)return;const a=await supabase.rpc('bv_admin');if(member?.id!==id)return;isAdmin=!a.error&&a.data===true;renderAdmin();}function renderAdmin(){admin.replaceChildren();adminLink.hidden=!isAdmin;admin.hidden=!isAdmin;if(!isAdmin)return;const h=document.createElement('h3');h.textContent='Administrator tools';admin.append(h);for(const f of [...uploadedFiles,...otherFiles]){const b=document.createElement('button');b.className='outline-btn';b.textContent='Remove '+(f.title||f.book.title)+' · '+f.original;b.onclick=async()=>{if(!confirm('Permanently remove this shared file?'))return;const {error}=await supabase.storage.from(config.bucket||'bookclub-files').remove([f.key]);$('#communityStatus').textContent=error?error.message:'File removed.';await loadFiles();renderAdmin();};admin.append(b);}mountStatsAdmin(admin);mountReviewAdmin(admin);}
const refreshButton=document.createElement('button');refreshButton.className='outline-btn';refreshButton.textContent='Refresh community';refreshButton.onclick=()=>{refreshCommunity();loadPersonal();};community.prepend(refreshButton);
let lastMember="initial";setInterval(()=>{if(supabase&&lastMember!==(member?.id||null)){lastMember=member?.id||null;checkAdmin();refreshCommunity();loadPersonal();}},1500);
// Optional Chinese navigation and key controls; content remains in its original language.
const lang=document.createElement('button');lang.className='outline-btn v4-lang';lang.textContent='中文';$('.nav-actions').prepend(lang);let chinese=false;const translations={'Home':'首页','2026 Books':'2026书单','Shared Library':'共读书架','Other Books':'其他书籍','Reading Journal':'阅读日志','Community':'社区','Read online':'在线阅读','Journal':'日志','↓ Download':'↓ 下载','Book details ↗':'书籍详情 ↗','Find shared files ↗':'查找文件 ↗','Refresh community':'刷新社区','Check in today':'今日打卡','Save my progress':'保存进度','Want to Read':'想读','Reading':'在读','Finished':'完读'};lang.onclick=()=>{chinese=!chinese;lang.textContent=chinese?'EN':'中文';document.documentElement.lang=chinese?'zh-CN':'en';document.querySelectorAll('a,button,option').forEach(el=>{if(el.children.length)return;const t=el.textContent.trim();if(chinese&&translations[t]){el.dataset.en=t;if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.value=t;el.textContent=translations[t];}else if(!chinese&&el.dataset.en){el.textContent=el.dataset.en;delete el.dataset.en;}});};

// V5 additions; retain existing journal and public shelf identifiers.
function deadline(p,ms=12000){let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Connection timed out. Use Refresh to retry.')),ms)})]).finally(()=>clearTimeout(timer));}
async function invited(){if(!supabase||!member)return false;const r=await deadline(supabase.rpc('bv_member'));return !r.error&&r.data===true;}
const menu=$('#menuToggle');menu.onclick=()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));$('#mainNav').classList.toggle('open',open);};$('#mainNav').addEventListener('click',()=>{menu.setAttribute('aria-expanded','false');$('#mainNav').classList.remove('open');});
const year=document.createElement('select');year.id='yearSelect';year.setAttribute('aria-label','Reading year');year.innerHTML='<option>2026</option><option>2027</option>';$('#reading-list .section-heading-row').append(year);year.onchange=paintBooks;
const homeLinks=document.createElement('section');homeLinks.className='section-shell v4-panel v5-home';homeLinks.innerHTML='<h2>Your next chapter</h2><div class="v5-tiles"><article><h3>Reading Journal</h3><p>Track your reading, reflect and discuss.</p><a href="#reading-journal">Open journal ↗</a></article><article><h3>Classics Corner</h3><p>Pride and Prejudice · Jane Eyre · Little Women</p><a href="#classics">Explore 23 classics ↗</a></article><article><h3>Join the club</h3><p>1. Browse the list. 2. Ask the organizer for an invitation. 3. Sign in to share authorized editions and reviews.</p><a href="#community">Community ↗</a></article></div><p>Share only editions you may distribute. Respect fellow readers and avoid personal information in public posts.</p><button class="outline-btn" id="shareClean">Copy club link</button>';$('.intro').after(homeLinks);$('#shareClean').onclick=async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname);$('#shareClean').textContent='Copied';}catch{prompt('Copy this link',location.origin+location.pathname);}};
const rec=document.createElement('form');rec.className='stack-form';rec.innerHTML='<h3>Recommend a future read</h3><label>Title<input name="title" maxlength="150" required></label><label>Author<input name="author" maxlength="100" required></label><label>Why this book?<textarea name="reason" maxlength="1000" required></textarea></label><button class="button button-primary">Send recommendation</button><p role="status"></p>';community.append(rec);rec.onsubmit=async e=>{e.preventDefault();const msg=rec.querySelector('p');try{if(!member){showDialog();return;}if(!await invited())throw Error('Complete club verification in Profile first.');const {error}=await supabase.from('bv_recommendations').insert(Object.fromEntries(new FormData(rec)));if(error)throw error;rec.reset();msg.textContent='Recommendation sent.';}catch(e){msg.textContent=e.message;}};
const oldSync=syncMember;syncMember=function(){oldSync();const id=member?.id;$('#uploadSubmit').disabled=true;if(!id)return;setTimeout(async()=>{try{const ok=await invited();if(member?.id===id){$('#uploadSubmit').disabled=!ok;$('#uploadCheck').textContent=ok?'Invited member · ready to upload.':'This account is not invited.';}}catch(e){$('#uploadCheck').textContent=e.message;}},0);};syncMember();
const oldPaint=paintBooks;paintBooks=function(){oldPaint();if(!member||!supabase)return;const uid=member.id;deadline(supabase.from('bv_progress').select('book_id,status').eq('user_id',uid)).then(r=>{if(r.error||member?.id!==uid)return;for(const b of bookGrid.querySelectorAll('[data-detail]')){const status=r.data.find(x=>x.book_id===b.dataset.detail)?.status;const el=document.createElement('small');el.className='v5-reading-status';el.textContent=status||'Not started';b.before(el);}}).catch(()=>{});};personal.addEventListener('submit',()=>setTimeout(paintStatusOnly,1200));let statusMember=null;setInterval(()=>{const id=member?.id||null;if(id!==statusMember){statusMember=id;paintBooks();}},1500);async function paintStatusOnly(){try{const uid=member?.id;if(!uid)return;const r=await deadline(supabase.from('bv_progress').select('book_id,status').eq('user_id',uid));if(r.error||member?.id!==uid)return;for(const b of bookGrid.querySelectorAll('[data-detail]')){let el=b.parentElement.querySelector('.v5-reading-status');if(!el){el=document.createElement('small');el.className='v5-reading-status';b.before(el);}el.textContent=r.data.find(x=>x.book_id===b.dataset.detail)?.status||'Not started';}}catch{}}

import {startSalon} from "./salon.js?v=752";
startSalon({books,db:()=>supabase,user:()=>member,login:showDialog,journal,community,refresh:()=>{refreshCommunity();loadPersonal();paintStatusOnly();}});

// V7.2.5 review management
function reviewButton(label,action){const b=document.createElement('button');b.type='button';b.className='outline-btn';b.textContent=label;b.onclick=action;return b;}
function reviewText(tag,value){const e=document.createElement(tag);e.textContent=value;return e;}
async function removeReview(row){const {data,error}=await supabase.from('book_reviews').delete().eq('book_id',row.book_id).eq('user_id',row.user_id).select('book_id');if(error)throw error;if(!data?.length)throw Error('Review not removed. Check your permissions.');}
function renderOwnReviews(rows,id){const root=$('#journalReviews');const mine=rows.find(r=>r.user_id===member?.id);if(!mine)return;const box=document.createElement('article');box.className='journal-review';box.append(reviewText('h3','My Review'),reviewText('p',mine.review));const msg=reviewText('p','');msg.setAttribute('role','status');box.append(reviewButton('Edit my review',()=>{const f=$('#reviewForm');f.elements.display_name.value=mine.display_name;f.elements.review.value=mine.review;f.scrollIntoView({block:'center'});f.elements.review.focus();}),reviewButton('Delete my review',async e=>{if(!confirm('Permanently delete your review?'))return;const b=e.currentTarget;b.disabled=true;try{await removeReview({...mine,book_id:id});await refreshJournal();await refreshCommunity();}catch(err){msg.textContent=err.message;b.disabled=false;}}),msg);root.prepend(box);}
function mountReviewAdmin(root){const panel=document.createElement('section');panel.className='journal-review';const list=document.createElement('div'),status=reviewText('p','');status.setAttribute('role','status');const search=document.createElement('input');search.placeholder='Search nickname, book or review';search.setAttribute('aria-label',search.placeholder);const filter=document.createElement('select');filter.setAttribute('aria-label','Filter reviews');for(const [v,t] of [['all','All reviews'],['featured','Featured'],['regular','Not featured']])filter.add(new Option(t,v));let rows=[],featured=[];const title=r=>books.find(b=>b.id===r.book_id)?.title||r.book_id;const key=r=>r.book_id+'|'+r.user_id;function draw(){list.replaceChildren();const q=search.value.trim().toLowerCase();for(const r of rows){const on=featured.some(x=>key(x)===key(r));if(filter.value==='featured'&&!on||filter.value==='regular'&&on)continue;if(![title(r),r.display_name,r.review].join(' ').toLowerCase().includes(q))continue;const card=document.createElement('article');card.className='journal-review';const details=document.createElement('details');details.append(reviewText('summary','View full review'),reviewText('p',r.review));card.append(reviewText('h4',title(r)),reviewText('p',r.display_name+' · '+('Historical review')+(on?' · Featured':'')),details);const action=(label,fn)=>reviewButton(label,async e=>{const b=e.currentTarget;b.disabled=true;try{await fn();await load();await refreshJournal();await refreshCommunity();}catch(err){status.textContent=err.message;b.disabled=false;}});card.append(action(on?'Unfeature':'Feature',async()=>{const t=supabase.from('bv_featured');const result=on?await t.delete().eq('book_id',r.book_id).eq('user_id',r.user_id).select('book_id'):await t.insert({book_id:r.book_id,user_id:r.user_id}).select('book_id');if(result.error)throw result.error;if(!result.data?.length)throw Error('No change saved. Check administrator permissions.');}),action('Delete review',async()=>{if(!confirm('Permanently delete this review?'))return;await removeReview(r);}));list.append(card);}if(!list.children.length)list.append(reviewText('p','No matching reviews.'));}async function load(){status.textContent='Loading reviews…';try{const [r,f]=await Promise.all([supabase.from('book_reviews').select('*'),supabase.from('bv_featured').select('*')]);if(r.error||f.error)throw r.error||f.error;rows=r.data;featured=f.data;draw();status.textContent=rows.length+' reviews loaded.';}catch(e){status.textContent=e.message;}}search.oninput=filter.onchange=draw;panel.append(reviewText('h3','Review Management'),search,filter,reviewButton('Load / Refresh reviews',load),status,list);root.append(panel);}

async function getRatingSummary(){if(!supabase)return null;try{const r=await deadline(supabase.rpc('bv_official_rating_summary'));return r.error?null:r.data}catch{return null}}
async function refreshRatingCards(){const rows=await getRatingSummary();if(!rows)return;for(const b of document.querySelectorAll('#bookGrid [data-detail]')){let el=b.parentElement.querySelector('.bv-unified-rating');if(!el){el=document.createElement('small');el.className='bv-unified-rating';b.before(el)}const r=rows.find(x=>x.book_id===b.dataset.detail);el.textContent=r?`★ ${Number(r.average).toFixed(2)} / 5 · ${r.total} scores · High ${Number(r.highest).toFixed(2)} · Low ${Number(r.lowest).toFixed(2)}`:'Not rated yet';}}
async function mountRating(id){const root=document.createElement('section');root.className='journal-review';$('#detailBody').prepend(root);const rows=await getRatingSummary();const r=rows?.find(x=>x.book_id===id);root.textContent=r?`Official rating: ${Number(r.average).toFixed(2)} / 5 · Highest ${Number(r.highest).toFixed(2)} · Lowest ${Number(r.lowest).toFixed(2)} · ${r.total} scores`:rows?'Not rated':'Rating service unavailable';}
function mountStatsAdmin(root){const panel=document.createElement('section');panel.className='journal-review';root.prepend(panel);panel.append(reviewText('h3','Book Statistics Management'));const pick=document.createElement('select'),form=document.createElement('form'),msg=reviewText('p','');form.className='stack-form';form.innerHTML='<label>Currently reading<input name="reading" type="number" min="0" step="1"></label><label>Finished<input name="finished" type="number" min="0" step="1"></label><label>Official scores (0–5, comma separated)<input name="ratings"></label><button>Save statistics</button>';panel.append(pick,form,msg);let seq=0;const cutoff=b=>new Date(Date.UTC(2026,b.monthIndex+1,10,1));const eligible=b=>Date.now()<cutoff(b).getTime();function options(){const old=pick.value;pick.replaceChildren(...books.filter(eligible).map(b=>new Option(b.title,b.id)));if([...pick.options].some(o=>o.value===old))pick.value=old;form.hidden=!pick.value;form.style.display=pick.value?'':'none';}async function load(){const n=++seq,id=pick.value;if(!id){msg.textContent='All statistics are closed.';return}form.querySelector('button').disabled=true;const r=await supabase.from('reading_stats').select('*').eq('book_id',id).maybeSingle();if(n!==seq)return;if(r.error){msg.textContent=r.error.message;return}for(const k of ['reading','finished'])form.elements[k].value=r.data?.[k]??'';form.elements.ratings.value=(r.data?.ratings||[]).join(', ');msg.textContent='Deadline: '+cutoff(books.find(b=>b.id===id)).toLocaleString('en-GB',{timeZone:'Asia/Shanghai'})+' Beijing';form.querySelector('button').disabled=false;}pick.onchange=load;form.onsubmit=async e=>{e.preventDefault();const id=pick.value,b=books.find(b=>b.id===id);if(!b||!eligible(b)){options();load();return}const raw=form.elements.ratings.value.trim(),ratings=raw?raw.split(',').map(x=>x.trim()===''?NaN:Number(x)):[];if(ratings.some(x=>!Number.isFinite(x)||x<0||x>5||Math.abs(x*100-Math.round(x*100))>1e-8)){msg.textContent='Invalid score';return}const val=k=>form.elements[k].value===''?null:Number(form.elements[k].value);const btn=form.querySelector('button');btn.disabled=true;try{const r=await supabase.from('reading_stats').upsert({book_id:id,reading:val('reading'),finished:val('finished'),ratings});if(r.error)throw r.error;msg.textContent='Saved';await refreshJournal();await refreshRatingCards();await refreshCommunity();}catch(e){msg.textContent=e.message}finally{btn.disabled=false}};options();load();const timer=setInterval(()=>{if(!panel.isConnected){clearInterval(timer);return}if(pick.value&&!eligible(books.find(b=>b.id===pick.value))){options();load()}},15000);}
let ratingTimer;new MutationObserver(()=>{clearTimeout(ratingTimer);ratingTimer=setTimeout(refreshRatingCards,250)}).observe(bookGrid,{childList:true});window.addEventListener('focus',refreshRatingCards);document.addEventListener('bv-rating-change',refreshRatingCards);setTimeout(refreshRatingCards,1500);
