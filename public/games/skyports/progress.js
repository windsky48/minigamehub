// Keep standalone saves compatible with earlier releases and the SQLite server.
const inHub = window.parent !== window
const progressKeys = ['', 1, 2, 3, 4, 5]
let progress = {}, readyToSave = false, dirty = false, writing = false

function checkBoard(board) {
 if (!board || !Array.isArray(board.tiles) || !board.tiles.length || board.tiles.length > 784 ||
     !Number.isInteger(board.round) || board.round < 1 ||
     !Number.isInteger(board.tribe) || !tribes[board.tribe] || !Array.isArray(board.money))
   throw Error('无法识别对局存档')
}

async function unpackProgress(saved) {
 if (saved.version !== 1 || typeof saved.gzip !== 'string') throw Error('无法识别存档版本')
 const bytes = Uint8Array.from(atob(saved.gzip), c => c.charCodeAt(0))
 const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 const boards = await new Response(stream).json()
 if (!boards || typeof boards !== 'object' || Array.isArray(boards)) throw Error('存档格式无效')
 const restored = {}
 for (const slot of Object.keys(boards)) {
   if (!progressKeys.some(k => String(k) === slot)) throw Error('未知的存档位置')
   checkBoard(boards[slot])
   restored[slot] = JSON.stringify(boards[slot])
 }
 return restored
}

async function packProgress() {
 const boards = Object.fromEntries(Object.entries(progress).map(([slot, raw]) => [slot, JSON.parse(raw)]))
 const stream = new Blob([JSON.stringify(boards)]).stream().pipeThrough(new CompressionStream('gzip'))
 const bytes = new Uint8Array(await new Response(stream).arrayBuffer())
 if (bytes.length > 49128) throw Error('地图存档超过大厅容量')
 return {version: 1, gzip: btoa(Array.from(bytes, n => String.fromCharCode(n)).join(''))}
}

async function loadProgress() {
 menu.textContent = '正在读取航行存档…'
 try {
   if (inHub) {
     const saved = await MiniGameHub.loadGame()
     if (saved !== null) progress = await unpackProgress(saved)
     else if (progressKeys.some(k => localStorage.getItem(key+k)) &&
              confirm('将此浏览器中的旧航行进度和五个档位复制到当前大厅存档？')) {
       const imported = {}
       for (const slot of progressKeys) {
         const raw = localStorage.getItem(key+slot)
         if (raw) { checkBoard(JSON.parse(raw)); imported[slot] = raw }
       }
       progress = imported
       dirty = true
     }
   }
   game = window.personalGame?.progress?.board ?? readLocal('')
   if (game) { choice = game.tribe ?? 1; difficulty = game.difficulty ?? 1 }
   readyToSave = true
   home()
   if (dirty) void flushProgress()
 } catch (error) {
   menu.textContent = error.message + '。'
   const retry = document.createElement('button')
   retry.textContent = '重新读取存档'
   retry.onclick = loadProgress
   menu.append(retry)
 }
}

function storeProgress(slot, board) {
 if (!readyToSave) return
 const raw = JSON.stringify(board)
 if (!inHub) {
   try { localStorage.setItem(key+slot, raw) } catch { alert('本地保存失败，请检查存储空间') }
   return
 }
 if (progress[slot] === raw) return
 progress[slot] = raw
 dirty = true
 void flushProgress()
}

async function flushProgress() {
 if (!inHub || !readyToSave || writing || !dirty) return
 writing = true
 try {
   while (dirty) {
     dirty = false
     await MiniGameHub.saveGame(await packProgress())
   }
   $('saveRetry').hidden = true
 } catch (error) {
   dirty = true
   $('saveRetry').textContent = error.message + '，点击重试'
   $('saveRetry').hidden = false
 } finally { writing = false }
}
