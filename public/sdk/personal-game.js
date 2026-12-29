(() => {
  const {game, schema, progress} = JSON.parse(document.getElementById('personal-data').textContent);
  const values = window.hubPersonal;
  const query = '?game=' + encodeURIComponent(game) + '&slot=1';
  const endpoint = '/api/save' + query;
  const star = game === 'star-dodge';
  const progressKeys = {
    'cat-closet':['cat-closet-look'],
    'color-pairs':['memoryBest','memoryResume'],
    'dawn-route':['dawn-route-inventory'],
    'pixel-nightwatch':['pnw_save_v4'],
    skyports:['skyports-four-v2']
  };
  let adapter, pending, writing, scheduled;
  let saved = progress ? JSON.stringify({values,progress}) : undefined;
  let report = () => {};

  function flush() {
    if (writing) return writing;
    writing = Promise.resolve().then(async () => {
      report('正在保存…');
      try {
        while (pending) {
          const body = pending;
          if (body !== saved) {
            const response = await fetch(endpoint, {
              method:'PUT',headers:{'Content-Type':'application/json'},body
            });
            if (!response.ok || await response.json() !== true) throw Error('存档失败');
            saved = body;
          }
          if (pending === body) pending = undefined;
        }
        report('已保存到专属云存档。');
      } catch {
        report('保存失败，请重试。',true);
      } finally {
        writing = undefined;
      }
    });
    return writing;
  }

  function checkpoint(data) {
    if (!adapter) return;
    const snapshot = data ?? adapter.snapshot();
    if (!snapshot) return;
    const body = JSON.stringify({values,progress:snapshot});
    if (body === saved && !pending) return;
    pending = body;
    return flush();
  }

  window.personalGame = {
    progress,
    paused: false,
    checkpoint,
    storageChanged(key) {
      if (!adapter || scheduled || !progressKeys[game]?.includes(key)) return;
      scheduled = true;
      queueMicrotask(() => {
        scheduled = false;
        void checkpoint();
      });
    },
    attach(gameAdapter) {
      adapter = gameAdapter;
      const host = document.createElement('div');
      document.body.append(host);
      const root = host.attachShadow({mode:'open'});
      root.innerHTML = `
        <style>
          :host {font:14px/1.5 system-ui;color:#eff6ff}
          button,input {font:inherit;border-radius:8px;padding:7px 10px;border:1px solid #465779;color:inherit;background:#202f4a}
          button {cursor:pointer}
          button:hover,input:focus {border-color:#baf77e}
          button:disabled {opacity:.55}
          #retry {position:fixed;right:110px;bottom:10px;z-index:2147483647;background:#513429}
          #open {position:fixed;right:10px;bottom:10px;z-index:2147483647;color:#caff95}
          dialog {margin:auto 8px auto auto;width:min(340px,90vw);max-height:90dvh;padding:0;border:1px solid #465779;
            background:#0d172b;color:inherit;border-radius:14px;box-shadow:0 12px 40px #0006}
          dialog::backdrop {background:#02081738}
          header,footer,label {display:flex;align-items:center;justify-content:space-between;gap:8px}
          header,footer {position:sticky;background:#0d172b;padding:12px 14px;flex-wrap:wrap}
          header {top:0;font-size:16px}
          footer {bottom:0}
          label {margin:6px 14px}
          input {width:80px}
          p {margin:0 14px 10px;color:#bbcae1}
          #save {background:#baf77e;color:#102014;font-weight:bold}
          a,output {color:#caff95}
          output {width:100%}
        </style>
        <button id="open">实时调节</button><button id="retry" hidden>存档失败，重试</button>
        <dialog aria-label="实时调节">
          <header><strong>实时调节 · 已暂停</strong><button id="close">继续游戏</button></header>
          <p></p><form></form>
          <footer><button id="save">保存到永久存档</button>
          <a hidden>读取永久存档</a><output role="status"></output></footer>
        </dialog>`;
      const find = selector => root.querySelector(selector);
      const dialog = find('dialog');
      const form = find('form');
      const status = find('output');
      const save = find('#save');
      const load = find('a');
      const retry = find('#retry');
      retry.onclick = () => { void flush(); };
      report = (message,failed=false) => {
        status.textContent = message;
        retry.hidden = !failed;
        load.hidden = !saved;
      };
      load.href = '/api/personal-game' + query + '&play=1';
      load.hidden = !progress;
      find('p').textContent = (adapter.saveHint || (star ? '保存当前战场或商店及数值。' : '保存装备、通关进度、资源和炮台设置，不含本局布阵与波次。')) +
        '在游戏检查点自动保存专属进度，也可手动保存。';
      let edited = false;
      const labels = {coins:'星币', lives:'生命及上限', armor:'装甲及上限', gold:'金币', parts:'零件'};
      form.onsubmit = event => event.preventDefault();
      for (const [key, label, , min, max] of schema) {
        const row = document.createElement('label');
        row.textContent = labels[key] || label;
        const input = document.createElement('input');
        Object.assign(input, {name:key, type:'number', min, max, required:true});
        input.oninput = () => {
          input.required = true;
          status.textContent = '';
          if (!input.validity.valid) return;
          edited = true;
          values[key] = input.valueAsNumber;
          adapter.apply(key, values[key]);
        };
        row.append(input);
        form.append(row);
      }
      find('#open').onclick = () => {
        window.personalGame.paused = true;
        const current = {...values, ...adapter.current()};
        for (const input of form.elements) {
          // Earned upgrades can exceed the editable preset range.
          input.value = current[input.name];
          input.required = true;
          input.placeholder = '';
          if (!input.validity.valid) {
            input.placeholder = input.value;
            input.value = '';
            input.required = false;
          }
        }
        status.textContent = '';
        dialog.showModal();
      };
      dialog.onkeydown = event => event.stopPropagation();
      dialog.onclose = () => {
        window.personalGame.paused = false;
        if (edited) void checkpoint();
        edited = false;
      };
      find('#close').onclick = () => dialog.close();
      save.onclick = () => {
        if (!form.reportValidity()) return;
        const snapshot = adapter.snapshot();
        if (!snapshot) {
          status.textContent = adapter.emptyHint || '请在飞船存活时保存。';
          return;
        }
        if (!checkpoint(snapshot)) report('已保存到专属云存档。');
      };
    }
  };
})();
