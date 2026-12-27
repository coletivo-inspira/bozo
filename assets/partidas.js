const bozoConfig = {
  enabled: true,
  mode: 'coletivo-sso', projectId: 'bozo',
  gatewayUrl: 'https://auth.inspira.dev.br/',
  redirectUri: 'https://bozo.inspira.dev.br/',
  supabaseUrl: 'https://wbudnllduhjewlxhxdzj.supabase.co'
};

function createAccount(config) {
  const el = id => document.getElementById(id);
  const status = text => { el('accountStatus').textContent = text; };
  const draftKey = 'bozo:retorno:v1';
  let auth, user, match, dirty = false, revision = 0, expiry, busy = false;
  let redirecting = false;
  const legacyKey = 'bloco_de_bozo_sheet_v4';
  const free = 'Jogo livre · As jogadas ficam apenas nesta tela.';
  const pending = 'Há alterações sem salvar.';
  let room, timer, syncing=false, again=false;
  function setRoom(value){
    room=value;
    clearTimeout(timer);
    el('livePanel').hidden=!room;
    el('shareLive').hidden=!!room;
    if(room) liveStatus(user?'Ao vivo':'Reconectando…');
  }
  function liveStatus(message){
    if(room) el('liveText').textContent=message+' · Até '+new Date(room.until).toLocaleTimeString('pt-BR')+' · Código '+room.code;
  }
  async function startRoom(){
    if(!state.players.length)return display('Crie uma tabela para compartilhar.');
    if(!user)return login();
    if(!confirm('Quem tiver o link verá nomes, jogadas e turnos por até 4 horas. Fotos e e-mails ficam de fora. Iniciar transmissão?'))return;
    match ||= crypto.randomUUID();
    hideList();
    const id=match, version=revision;
    const result=await request('?room=open',{match,sheet:gameSnapshot(state)});
    if(!result.code || match!==id)throw Error();
    setRoom(result);
    if(version!==revision)scheduleSync();
  }
  function scheduleSync(){
    if(!room||!user)return;
    clearTimeout(timer);
    timer=setTimeout(sync,350);
  }
  async function sync(){
    if(syncing){again=true;return}
    if(!room||!user)return;
    const previous=room;
    syncing=true;
    try{
      const r=await request('?room=sync',{match,code:room.code,sheet:gameSnapshot(state)});
      if(previous!==room)return;
      if(!r.synced){setRoom(null);display('Transmissão encerrada.');return}
      liveStatus('Ao vivo');
    }catch{
      if(room===previous){
        liveStatus(user?'Conexão interrompida. Tentando de novo':'Entre novamente para atualizar');
        if(user)timer=setTimeout(sync,5000);
      }
    }finally{syncing=false;if(again){again=false;scheduleSync()}}
  }
  async function stopRoom(){
    if(!room)return;
    if(!user)return login();
    await request('?room=close',{code:room.code});
    setRoom(null);
    display('Compartilhamento encerrado.');
  }
  async function watch(){
    document.body.classList.add('viewing');
    const line=el('watchStatus');
    line.hidden=false;
    line.textContent='Carregando placar…';
    async function poll(){
      try{
        const res=await fetch(config.supabaseUrl+'/functions/v1/bozo-partidas?room=view',{
          method:'POST',credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000),
          headers:{'Content-Type':'application/json'},body:JSON.stringify({code:watchCode})
        });
        if(!res.ok && res.status!==400)throw Error();
        const data=await res.json();
        if(!data.sheet){
          state=getDefaultSheetState();renderPlayers();
          line.textContent='Código inválido ou transmissão encerrada.';return;
        }
        replace(data.sheet,null,false);
        line.textContent='Somente leitura · Atualizado às '+new Date().toLocaleTimeString('pt-BR');
      }catch{line.textContent='Sem atualização. Tentando reconectar…'}
      setTimeout(poll,document.hidden?15000:4000);
    }
    await poll();
  }
  function hideList() {
    el('versions').replaceChildren();
    el('versions').hidden = true;
  }
  function display(message) {
    el('saveGame').textContent = user ? 'Salvar versão' : 'Entrar para salvar';
    el('exitAccount').hidden = !user && !dirty && !roster.length;
    el('exitAccount').textContent = user ? 'Sair' : 'Descartar';
    if (!config.enabled || location.origin+location.pathname !== config.redirectUri) {
      el('shareLive').hidden = true;
      el('saveGame').hidden = el('listGames').hidden = true;
      message = 'Jogo livre · Sem salvamento em conta. Exporte o placar antes de sair.';
    }
    status((user ? (user.email || user.name || 'Coletivo Inspira') + ' · ' : '') + message);
  }
  function expire() {
    clearTimeout(expiry);
    if(room)liveStatus('Transmissão pausada. Entre para continuar');
    user = null;
    hideList();
    display('Sessão encerrada. Entre novamente para acessar suas partidas.');
  }
  function replace(sheet, id, changed) {
    if(room)throw Error('Encerre a transmissão primeiro');
    const clean = gameSnapshot(sheet);
    state = {...clean, players: clean.players.map(p => ({...createSheetPlayer(p), scores:p.scores}))};
    match = id;
    dirty = changed;
    revision++;
    hideList();
    applyPenTheme();
    renderPlayers();
    applyGuideTheme();
  }
  function recover() {
    const raw = sessionStorage.getItem(draftKey);
    if (!raw) return;
    sessionStorage.removeItem(draftKey);
    const draft = JSON.parse(raw);
    if (draft.until > Date.now() && !dirty) {
      replace(draft.sheet,draft.match,true);
      if(draft.room && Date.parse(draft.room.until)>Date.now())setRoom(draft.room);
    }
  }
  async function login() {
    if (!auth) return status('Login temporariamente indisponível. Exporte o placar antes de sair.');
    if (!confirm('Entrar pelo Coletivo Inspira? Para voltar ao jogo, nomes e pontos ficarão temporariamente nesta aba. Fotos e a lista de perfis serão perdidas. Nada será enviado ao histórico até você tocar em Salvar versão.')) return;
    sessionStorage.setItem(draftKey, JSON.stringify({sheet:gameSnapshot(state),match,room,until:Date.now()+900000}));
    redirecting = true;
    try { await auth.signIn({method:'google'}); }
    catch (error) { redirecting = false; sessionStorage.removeItem(draftKey); throw error; }
  }
  async function request(path, body) {
    const current = user;
    const token = await auth.getAccessToken();
    if (!current || current !== user || !token) { expire(); throw Error('session'); }
    const res = await fetch(config.supabaseUrl + '/functions/v1/bozo-partidas' + path, {
      method:body ? 'POST' : 'GET', redirect:'error', credentials:'omit', cache:'no-store',
      signal:AbortSignal.timeout(15000),
      headers:{Authorization:'Bearer '+token,...(body && {'Content-Type':'application/json'})},
      body:body && JSON.stringify(body)
    });
    if (res.status === 401 || res.status === 403) { expire(); await auth.signOut(); throw Error('session'); }
    if (!res.ok || current !== user) throw Error();
    const data = await res.json();
    if (current !== user) throw Error();
    return data;
  }
  async function save() {
    if (!user) return login();
    if (!state.players.length) return display('Adicione um jogador primeiro.');
    const version = revision;
    match ||= crypto.randomUUID();
    const result = await request('', {match, sheet:gameSnapshot(state)});
    if (!result.id) throw Error();
    hideList();
    if (revision === version) dirty = false;
    display(dirty ? 'Versão anterior salva. Há novas alterações.' : 'Versão salva. As anteriores continuam disponíveis.');
  }
  async function list(offset = 0) {
    if(room)return display('Encerre a transmissão antes de abrir outra partida.');
    if (!user) return login();
    const entries = await request('?offset='+offset);
    const panel = el('versions');
    if (!offset) hideList();
    else panel.lastElementChild?.remove();
    panel.hidden = false;
    function add(label, action) {
      const button = document.createElement('button');
      button.className = 'tb-btn tb-btn-ghost';
      button.textContent = label;
      button.onclick = () => run(action);
      panel.append(button);
    }
    if (!entries.length && !offset) display('Nenhuma versão salva nesta conta.');
    for (const item of entries) {
      const sheet = gameSnapshot(item.sheet);
      const summary = sheet.players.map(p => tableName(p)+' '+calculateTotal(p)).join(' · ');
      add(new Date(item.created_at).toLocaleString('pt-BR')+' · '+item.match_id.slice(0,6)+' · '+summary, () => {
        if (dirty && !confirm('Descartar alterações não salvas e abrir esta versão?')) return;
        replace(sheet,item.match_id,false);
        display('Versão aberta. Salvar criará uma nova versão.');
      });
    }
    if (entries.length === 20) add('Mais antigas',()=>list(offset+20));
  }
  async function run(action) {
    if (busy) return;
    busy = true;
    try { await action(); }
    catch (err) {
      if(room && err.message==='Encerre a transmissão primeiro')display(err.message);
      else if (err.message !== 'session') display('Não foi possível concluir. O placar continua aberto. Tente novamente.');
    }
    finally { busy = false; }
  }
  async function start() {
    if(watching)return watch();
    el('shareLive').onclick=()=>run(startRoom);
    el('stopLive').onclick=()=>run(stopRoom);
    el('copyLive').onclick=async()=>{
      const url=config.redirectUri+'#placar='+room.code;
      try{await navigator.clipboard.writeText(url);showToast('Link copiado.')}catch{prompt('Copie o link',url)}
    };
    el('watch').onclick=()=>{
      const code=prompt('Cole o código ou o link do placar')?.trim().split('#placar=').pop();
      if(!code)return;
      if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(code))return showToast('Código inválido.');
      window.open(config.redirectUri+'#placar='+code,'_blank','noopener,noreferrer');
    };
    window.addEventListener('beforeunload', event => {
      if (!dirty || redirecting) return;
      event.preventDefault();
      event.returnValue = true;
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) {
        redirecting = false;
        try { sessionStorage.removeItem(draftKey); } catch {}
        if (user) expire();
      }
    });
    try { el('legacy').hidden = !localStorage.getItem(legacyKey); } catch {}
    el('legacy').onclick = () => run(() => {
      if (!confirm('Substituir a tela atual pela folha antiga deste navegador? A cópia original continuará no aparelho.')) return;
      replace(JSON.parse(localStorage.getItem(legacyKey)),null,true);
      display(pending);
    });
    el('saveGame').onclick = () => run(save);
    el('listGames').onclick = () => run(() => el('versions').hidden ? list() : hideList());
    el('exitAccount').onclick = () => run(async () => {
      if(room)return display('Encerre a transmissão antes de sair.');
      if (!confirm('Limpar este placar e a lista desta aba? Alterações sem salvar serão perdidas. As versões da conta serão mantidas.')) return;
      expire();
      roster = [];
      replace(getDefaultSheetState(),null,false);
      display(free);
      await auth?.signOut();
    });
    display(free);
    if (!config.enabled || location.origin+location.pathname !== config.redirectUri) return;
    await run(async () => {
      recover();
      if (!window.ColetivoAuth) await new Promise((resolve,reject) => {
        const script = document.createElement('script');
        script.src = './assets/auth-adapter.global.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      });
      auth = window.ColetivoAuth.createAuthAdapter(config);
      const session = await auth.handleCallback();
      if (!session) return display(dirty ? pending : free);
      user = session.user;
      if(room)scheduleSync();
      expiry = setTimeout(expire,Math.max(0,session.expiresAt*1000-Date.now()));
      display(dirty ? pending : 'Escolha uma partida ou salve uma nova versão.');
    });
  }
  return {start, isLive(){return !!room}, newGame(){ match = null; }, changed(){ scheduleSync(); dirty = true; revision++; display(pending); }};
}
const account = createAccount(bozoConfig);
