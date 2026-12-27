const byId = id => document.getElementById(id);
const watchCode = new URLSearchParams(location.hash?.slice(1)).get('placar');
const watching = Boolean(watchCode);
let editing;
function teamHeader(p,card,index){
  if(p.ink) {
    card.style.setProperty('--pen-color',PEN_PALETTE[p.ink]);
    card.style.setProperty('--pen-stroke',PEN_PALETTE[p.ink]);
  }
  card.style.setProperty('--writing',fontOf(p.font));
  card.classList.toggle('current',index===state.turn && state.players.length>1 && !isGameComplete());
  return '<div class="people">'+p.members.map(m=>{
    const image=m.avatar ? '<img alt="" src="'+escapeHtml(m.avatar)+'">' : '<i>'+escapeHtml(Array.from(m.name)[0])+'</i>';
    return '<button type="button" data-edit-player="'+p.id+'" style="color:'+(PEN_PALETTE[m.ink]||'var(--pen-color)')+';font-family:'+fontOf(m.font)+',cursive">'+image+'<span>'+escapeHtml(m.name)+'</span></button>';
  }).join('')+'</div>';
}
function addMember(person={}){
  const row=document.createElement('div');
  row.className='person';
  row.innerHTML=`<label class="portrait" title="Escolher foto"><input aria-label="Escolher foto" type="file" accept="image/*"><span>Foto</span></label>
    <input class="text-input" aria-label="Nome" list="names" placeholder="Nome" maxlength="14" required>
    <button type="button" class="paper-btn" aria-label="Remover pessoa">×</button>
    <select aria-label="Letra"><option>Marck Script</option><option>Caveat</option><option>Inter</option></select>
    <select aria-label="Tinta"><option value="">Cor da folha</option><option value="blue">Azul</option><option value="black">Preta</option><option value="green">Verde</option><option value="red">Vermelha</option><option value="graphite">Grafite</option></select>`;
  const [file,name]=row.querySelectorAll('input');
  const [font,ink]=row.querySelectorAll('select');
  const preview=row.querySelector('span');
  name.value=person.name||'';
  font.value=fontOf(person.font);
  ink.value=inkOf(person.ink);
  function style(){
    name.style.fontFamily=font.value+', cursive';
    name.style.color=PEN_PALETTE[ink.value||state.penColor];
    name.setCustomValidity(name.value && !name.value.trim()?'Digite um nome.':'');
  }
  function photo(src){
    row.photo=src;
    preview.style.backgroundImage=src?'url("'+src+'")':'none';
    preview.textContent=src?'':'Foto';
    clear.hidden=!src;
  }
  const clear=document.createElement('button');
  clear.type='button'; clear.textContent='Tirar foto da tabela'; clear.className='link-btn';
  clear.onclick=()=>{photo(null);file.value=''};
  row.append(clear);
  name.oninput=style;
  name.onchange=()=>{const old=roster.find(m=>m.name===name.value);if(old&&!row.photo)photo(old.avatar)};
  font.onchange=ink.onchange=style;
  style();photo(person.avatar);
  file.onchange=async()=>{
    if(!file.files.length)return;
    row.dataset.loading='1';
    try{
      const bitmap=await createImageBitmap(file.files[0]);
      const canvas=document.createElement('canvas'); canvas.width=canvas.height=144;
      const side=Math.min(bitmap.width,bitmap.height);
      canvas.getContext('2d').drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,144,144);
      bitmap.close();photo(canvas.toDataURL('image/jpeg',.82));
    }catch{alert('Não foi possível abrir a imagem. Escolha outra foto.')}
    finally{delete row.dataset.loading}
  };
  row.querySelector('button').onclick=()=>{
    if(byId('people').children.length>1)row.remove();
    else name.focus();
  };
  row.read=()=>({name:name.value.trim(),avatar:row.photo,font:font.value,ink:ink.value});
  byId('people').append(row);
  name.focus();
}
function openAddPlayerModal(){openPlayerEditModal(null)}
function openPlayerEditModal(id){
  editing=state.players.find(p=>p.id===id);
  byId('people').replaceChildren();
  byId('names').replaceChildren(...roster.map(p=>new Option(p.name,p.name)));
  byId('editTitle').textContent=editing?'Editar tabela':'Nova tabela';
  byId('commitTeam').textContent=editing?'Aplicar':'Adicionar tabela';
  byId('removeTeam').hidden=!editing;
  (editing?.members||[{}]).forEach(addMember);
  byId('editor').showModal();
  byId('people').querySelector('.text-input').focus();
}
function commitMembers(members,player){
  const data={members,name:members[0].name,avatar:members[0].avatar,partner:members[1]?.name||'',ink:members[0].ink,font:members[0].font};
  if(player) Object.assign(player,data);
  else state.players.push(createSheetPlayer(data));
  for(const m of members)roster=[...roster.filter(p=>p.name!==m.name),m];
}
function nextIndex(){
  for(let step=1;step<=state.players.length;step++){
    const i=(state.turn+step)%state.players.length;
    if(BOZO_CELLS.some(c=>!state.players[i].scores[c.key]))return i;
  }
  return -1;
}
function advance(){
  const next=nextIndex();
  if(next<0)return;
  if(next<=state.turn)state.round++;
  state.turn=next;
  saveSheetState();renderPlayers();
}
function reorder(i,j){
  const current=state.players[state.turn];
  state.players.splice(j,0,state.players.splice(i,1)[0]);
  state.turn=state.players.indexOf(current);
  saveSheetState();renderPlayers();
}
function orderRows(){
  byId('orderRows').replaceChildren(...state.players.map((p,i)=>{
    const row=document.createElement('div');
    const name=document.createElement('span'); name.textContent=(i+1)+'. '+tableName(p);
    row.append(name);
    for(const [label,delta] of [['↑',-1],['↓',1],['Dar vez',0]]){
      const b=document.createElement('button');b.className='paper-btn';b.textContent=label;
      b.disabled=!state.players[i+delta]||(!delta&&state.turn===i);
      b.setAttribute('aria-label',(!delta?'Dar vez a ':delta<0?'Subir ':'Descer ')+tableName(p));
      b.onclick=()=>{if(delta)reorder(i,i+delta);else{state.turn=i;saveSheetState();renderPlayers()}orderRows()};
      row.append(b);
    }
    return row;
  }));
}
function renderTurn(){
  const count=state.players.length;
  byId('turnBar').hidden=!count;
  byId('btnShareBottom').closest('footer').hidden=!count||watching;
  byId('btnShareTop').disabled=byId('btnClearSheet').disabled=!count;
  if(!count)return;
  const next=nextIndex();
  byId('order').hidden=count<2||watching;
  byId('nextTurn').hidden=next<0||watching;
  byId('turnInfo').textContent=next<0?'Partida completa':'Rodada '+state.round+' · Vez de '+tableName(state.players[state.turn])+(count>1?' · Depois: '+tableName(state.players[next]):'');
}
function initTableControls(){
  byId('help').onclick=()=>byId('helpBox').showModal();
  byId('order').onclick=()=>{orderRows();byId('orderBox').showModal()};
  byId('nextTurn').onclick=advance;
  byId('more').onclick=()=>byId('people').children.length<32?addMember():alert('Limite de 32 pessoas por tabela.');
  byId('cancelTeam').onclick=()=>byId('editor').close();
  byId('removeTeam').onclick=()=>{byId('editor').close();openConfirmDeletePlayerModal(editing.id)};
  byId('teamForm').onsubmit=e=>{
    e.preventDefault();
    if(byId('people').querySelector('[data-loading]'))return alert('Aguarde a foto carregar.');
    const members=Array.from(byId('people').children,r=>r.read());
    if(!editing&&state.players.length>=100)return alert('Limite de 100 tabelas.');
    commitMembers(members,editing);
    byId('editor').close(); saveSheetState();renderPlayers();
  };
}
