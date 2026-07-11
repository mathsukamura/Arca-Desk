const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const Database = require('better-sqlite3');

let mainWindow;
let db;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const isDev = process.argv.includes('--dev');
  if (isDev) {
    mainWindow.loadURL('http://localhost:4300');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/template-arca/browser/index.html'));
  }
}

function initDatabase() {
  const dbPath = path.join(app.getPath('userData'), 'arca-desk.db');
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS evento (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      dataInicio TEXT,
      dataFim TEXT,
      ativo INTEGER DEFAULT 1,
      dataCriacao TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS perfil (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      dataCriacao TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS perfil_permissao (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      perfilId INTEGER NOT NULL,
      funcionalidade TEXT NOT NULL,
      FOREIGN KEY (perfilId) REFERENCES perfil(id)
    );

    CREATE TABLE IF NOT EXISTS usuario (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      senha TEXT NOT NULL,
      perfilId INTEGER,
      ativo INTEGER DEFAULT 1,
      dataCriacao TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (perfilId) REFERENCES perfil(id)
    );

    CREATE TABLE IF NOT EXISTS produto (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      precoCusto REAL DEFAULT 0,
      precoVenda REAL NOT NULL,
      estoque INTEGER DEFAULT 0,
      ativo INTEGER DEFAULT 1,
      dataCriacao TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS participante (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      telefone TEXT,
      saldo REAL DEFAULT 0,
      ativo INTEGER DEFAULT 1,
      dataCriacao TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS venda (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      participanteId INTEGER NOT NULL,
      usuarioId INTEGER,
      total REAL NOT NULL,
      dataHora TEXT DEFAULT (datetime('now')),
      sincronizado INTEGER DEFAULT 0,
      FOREIGN KEY (participanteId) REFERENCES participante(id),
      FOREIGN KEY (usuarioId) REFERENCES usuario(id)
    );

    CREATE TABLE IF NOT EXISTS venda_item (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vendaId INTEGER NOT NULL,
      produtoId INTEGER NOT NULL,
      quantidade INTEGER NOT NULL,
      precoUnitario REAL NOT NULL,
      subtotal REAL NOT NULL,
      FOREIGN KEY (vendaId) REFERENCES venda(id),
      FOREIGN KEY (produtoId) REFERENCES produto(id)
    );

    CREATE TABLE IF NOT EXISTS recarga (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      participanteId INTEGER NOT NULL,
      usuarioId INTEGER,
      valor REAL NOT NULL,
      dataHora TEXT DEFAULT (datetime('now')),
      sincronizado INTEGER DEFAULT 0,
      FOREIGN KEY (participanteId) REFERENCES participante(id),
      FOREIGN KEY (usuarioId) REFERENCES usuario(id)
    );
  `);

  const userCount = db.prepare('SELECT COUNT(*) as count FROM usuario').get().count;
  if (userCount === 0) {
    const perfilResult = db.prepare("INSERT INTO perfil (nome) VALUES ('Administrador')").run();
    const perfilId = perfilResult.lastInsertRowid;

    const funcionalidades = ['pdv', 'participantes', 'produtos', 'relatorios', 'config', 'usuarios'];
    for (const func of funcionalidades) {
      db.prepare('INSERT INTO perfil_permissao (perfilId, funcionalidade) VALUES (?, ?)').run(perfilId, func);
    }

    db.prepare("INSERT INTO usuario (nome, email, senha, perfilId) VALUES ('Administrador', 'admin@admin.com', '123$$', ?)").run(perfilId);
  }
}

function registerIpcHandlers() {
  ipcMain.handle('produtos:getAll', () => {
    return db.prepare('SELECT * FROM produto WHERE ativo = 1 ORDER BY nome').all();
  });

  ipcMain.handle('produtos:create', (_, data) => {
    const stmt = db.prepare('INSERT INTO produto (nome, precoCusto, precoVenda, estoque) VALUES (?, ?, ?, ?)');
    const result = stmt.run(data.nome, data.precoCusto || 0, data.precoVenda, data.estoque || 0);
    return db.prepare('SELECT * FROM produto WHERE id = ?').get(result.lastInsertRowid);
  });

  ipcMain.handle('produtos:update', (_, id, data) => {
    db.prepare('UPDATE produto SET nome = ?, precoCusto = ?, precoVenda = ?, estoque = ? WHERE id = ?')
      .run(data.nome, data.precoCusto || 0, data.precoVenda, data.estoque || 0, id);
    return db.prepare('SELECT * FROM produto WHERE id = ?').get(id);
  });

  ipcMain.handle('produtos:delete', (_, id) => {
    db.prepare('UPDATE produto SET ativo = 0 WHERE id = ?').run(id);
  });

  ipcMain.handle('participantes:getAll', () => {
    return db.prepare('SELECT * FROM participante WHERE ativo = 1 ORDER BY nome').all();
  });

  ipcMain.handle('participantes:create', (_, data) => {
    const stmt = db.prepare('INSERT INTO participante (nome, telefone, saldo) VALUES (?, ?, ?)');
    const result = stmt.run(data.nome, data.telefone || null, data.saldo || 0);
    return db.prepare('SELECT * FROM participante WHERE id = ?').get(result.lastInsertRowid);
  });

  ipcMain.handle('participantes:update', (_, id, data) => {
    db.prepare('UPDATE participante SET nome = ?, telefone = ? WHERE id = ?')
      .run(data.nome, data.telefone || null, id);
    return db.prepare('SELECT * FROM participante WHERE id = ?').get(id);
  });

  ipcMain.handle('participantes:delete', (_, id) => {
    db.prepare('UPDATE participante SET ativo = 0 WHERE id = ?').run(id);
  });

  ipcMain.handle('participantes:recarregar', (_, id, valor, usuarioId) => {
    const participante = db.prepare('SELECT * FROM participante WHERE id = ?').get(id);
    if (!participante) throw new Error('Participante nao encontrado');
    const novoSaldo = participante.saldo + valor;
    db.prepare('UPDATE participante SET saldo = ? WHERE id = ?').run(novoSaldo, id);
    db.prepare('INSERT INTO recarga (participanteId, usuarioId, valor) VALUES (?, ?, ?)').run(id, usuarioId || null, valor);
    return db.prepare('SELECT * FROM participante WHERE id = ?').get(id);
  });

  ipcMain.handle('vendas:registrar', (_, data) => {
    const participante = db.prepare('SELECT * FROM participante WHERE id = ?').get(data.participanteId);
    if (!participante) throw new Error('Participante nao encontrado');
    if (participante.saldo < data.total) throw new Error('Saldo insuficiente');

    const insertVenda = db.prepare('INSERT INTO venda (participanteId, usuarioId, total) VALUES (?, ?, ?)');
    const vendaResult = insertVenda.run(data.participanteId, data.usuarioId || null, data.total);
    const vendaId = vendaResult.lastInsertRowid;

    const insertItem = db.prepare('INSERT INTO venda_item (vendaId, produtoId, quantidade, precoUnitario, subtotal) VALUES (?, ?, ?, ?, ?)');
    const updateEstoque = db.prepare('UPDATE produto SET estoque = estoque - ? WHERE id = ?');

    for (const item of data.itens) {
      insertItem.run(vendaId, item.produtoId, item.quantidade, item.precoUnitario, item.subtotal);
      updateEstoque.run(item.quantidade, item.produtoId);
    }

    db.prepare('UPDATE participante SET saldo = saldo - ? WHERE id = ?').run(data.total, data.participanteId);

    return { id: vendaId, total: data.total };
  });

  ipcMain.handle('vendas:getAll', () => {
    return db.prepare(`
      SELECT v.*, p.nome as participanteNome
      FROM venda v
      JOIN participante p ON p.id = v.participanteId
      ORDER BY v.dataHora DESC
    `).all();
  });

  ipcMain.handle('vendas:getItens', (_, vendaId) => {
    return db.prepare(`
      SELECT vi.*, p.nome as produtoNome
      FROM venda_item vi
      JOIN produto p ON p.id = vi.produtoId
      WHERE vi.vendaId = ?
    `).all(vendaId);
  });

  ipcMain.handle('participantes:getById', (_, id) => {
    return db.prepare('SELECT * FROM participante WHERE id = ?').get(id) || null;
  });

  ipcMain.handle('participantes:getVendas', (_, participanteId) => {
    const vendas = db.prepare(`
      SELECT v.id, v.total, v.dataHora
      FROM venda v
      WHERE v.participanteId = ?
      ORDER BY v.dataHora DESC
    `).all(participanteId);
    for (const v of vendas) {
      v.itens = db.prepare(`
        SELECT vi.quantidade, vi.precoUnitario, vi.subtotal, p.nome as produtoNome
        FROM venda_item vi
        JOIN produto p ON p.id = vi.produtoId
        WHERE vi.vendaId = ?
      `).all(v.id);
    }
    return vendas;
  });

  ipcMain.handle('participantes:getRecargas', (_, participanteId) => {
    return db.prepare(`
      SELECT r.id, r.valor, r.dataHora, u.nome as usuarioNome
      FROM recarga r
      LEFT JOIN usuario u ON u.id = r.usuarioId
      WHERE r.participanteId = ?
      ORDER BY r.dataHora DESC
    `).all(participanteId);
  });

  ipcMain.handle('participantes:getExtrato', (_, participanteId) => {
    const vendas = db.prepare(`
      SELECT 'saida' as tipo, v.total as valor, v.dataHora, 'Compra #' || v.id as descricao
      FROM venda v WHERE v.participanteId = ?
    `).all(participanteId);
    const recargas = db.prepare(`
      SELECT 'entrada' as tipo, r.valor, r.dataHora, 'Recarga' as descricao
      FROM recarga r WHERE r.participanteId = ?
    `).all(participanteId);
    const saldoInicial = db.prepare('SELECT dataCriacao FROM participante WHERE id = ?').get(participanteId);
    const extrato = [...vendas, ...recargas].sort((a, b) => new Date(b.dataHora).getTime() - new Date(a.dataHora).getTime());
    return extrato;
  });

  ipcMain.handle('relatorios:resumo', () => {
    const totalVendas = db.prepare('SELECT COUNT(*) as count FROM venda').get().count;
    const totalReceita = db.prepare('SELECT COALESCE(SUM(total), 0) as total FROM venda').get().total;
    const participantesAtivos = db.prepare('SELECT COUNT(*) as count FROM participante WHERE ativo = 1').get().count;

    const custoTotal = db.prepare(`
      SELECT COALESCE(SUM(vi.quantidade * pr.precoCusto), 0) as total
      FROM venda_item vi
      JOIN produto pr ON pr.id = vi.produtoId
    `).get().total;

    return { totalVendas, totalReceita, totalLucro: totalReceita - custoTotal, participantesAtivos };
  });

  ipcMain.handle('relatorios:porParticipante', () => {
    return db.prepare(`
      SELECT p.nome, COUNT(v.id) as totalCompras, COALESCE(SUM(v.total), 0) as totalGasto, p.saldo as saldoAtual
      FROM participante p
      LEFT JOIN venda v ON v.participanteId = p.id
      WHERE p.ativo = 1
      GROUP BY p.id
      ORDER BY totalGasto DESC
    `).all();
  });

  ipcMain.handle('relatorios:porProduto', () => {
    return db.prepare(`
      SELECT pr.nome, COALESCE(SUM(vi.quantidade), 0) as qtdVendida,
        COALESCE(SUM(vi.subtotal), 0) as receita,
        COALESCE(SUM(vi.subtotal) - SUM(vi.quantidade * pr.precoCusto), 0) as lucro,
        pr.precoVenda, pr.precoCusto, pr.estoque
      FROM produto pr
      LEFT JOIN venda_item vi ON vi.produtoId = pr.id
      WHERE pr.ativo = 1
      GROUP BY pr.id
      ORDER BY qtdVendida DESC
    `).all();
  });

  ipcMain.handle('auth:login', (_, email, senha) => {
    const user = db.prepare(`
      SELECT u.*, p.nome as perfilNome
      FROM usuario u
      LEFT JOIN perfil p ON p.id = u.perfilId
      WHERE u.email = ? AND u.senha = ? AND u.ativo = 1
    `).get(email, senha);
    if (!user) throw new Error('Email ou senha invalidos');
    const permissoes = db.prepare('SELECT funcionalidade FROM perfil_permissao WHERE perfilId = ?').all(user.perfilId).map(p => p.funcionalidade);
    return { ...user, permissoes };
  });

  ipcMain.handle('usuarios:getAll', () => {
    return db.prepare(`
      SELECT u.id, u.nome, u.email, u.perfilId, u.ativo, u.dataCriacao, p.nome as perfilNome
      FROM usuario u
      LEFT JOIN perfil p ON p.id = u.perfilId
      WHERE u.ativo = 1
      ORDER BY u.nome
    `).all();
  });

  ipcMain.handle('usuarios:create', (_, data) => {
    const exists = db.prepare('SELECT id FROM usuario WHERE email = ?').get(data.email);
    if (exists) throw new Error('Email ja cadastrado');
    const stmt = db.prepare('INSERT INTO usuario (nome, email, senha, perfilId) VALUES (?, ?, ?, ?)');
    const result = stmt.run(data.nome, data.email, data.senha, data.perfilId);
    return db.prepare('SELECT u.*, p.nome as perfilNome FROM usuario u LEFT JOIN perfil p ON p.id = u.perfilId WHERE u.id = ?').get(result.lastInsertRowid);
  });

  ipcMain.handle('usuarios:update', (_, id, data) => {
    if (data.senha) {
      db.prepare('UPDATE usuario SET nome = ?, email = ?, senha = ?, perfilId = ? WHERE id = ?').run(data.nome, data.email, data.senha, data.perfilId, id);
    } else {
      db.prepare('UPDATE usuario SET nome = ?, email = ?, perfilId = ? WHERE id = ?').run(data.nome, data.email, data.perfilId, id);
    }
    return db.prepare('SELECT u.*, p.nome as perfilNome FROM usuario u LEFT JOIN perfil p ON p.id = u.perfilId WHERE u.id = ?').get(id);
  });

  ipcMain.handle('usuarios:delete', (_, id) => {
    db.prepare('UPDATE usuario SET ativo = 0 WHERE id = ?').run(id);
  });

  ipcMain.handle('perfis:getAll', () => {
    return db.prepare('SELECT * FROM perfil ORDER BY nome').all();
  });

  ipcMain.handle('perfis:getById', (_, id) => {
    const perfil = db.prepare('SELECT * FROM perfil WHERE id = ?').get(id);
    if (!perfil) return null;
    const permissoes = db.prepare('SELECT funcionalidade FROM perfil_permissao WHERE perfilId = ?').all(id).map(p => p.funcionalidade);
    return { ...perfil, permissoes };
  });

  ipcMain.handle('perfis:create', (_, data) => {
    const result = db.prepare('INSERT INTO perfil (nome) VALUES (?)').run(data.nome);
    const perfilId = result.lastInsertRowid;
    for (const func of (data.permissoes || [])) {
      db.prepare('INSERT INTO perfil_permissao (perfilId, funcionalidade) VALUES (?, ?)').run(perfilId, func);
    }
    return db.prepare('SELECT * FROM perfil WHERE id = ?').get(perfilId);
  });

  ipcMain.handle('perfis:update', (_, id, data) => {
    db.prepare('UPDATE perfil SET nome = ? WHERE id = ?').run(data.nome, id);
    db.prepare('DELETE FROM perfil_permissao WHERE perfilId = ?').run(id);
    for (const func of (data.permissoes || [])) {
      db.prepare('INSERT INTO perfil_permissao (perfilId, funcionalidade) VALUES (?, ?)').run(id, func);
    }
    return db.prepare('SELECT * FROM perfil WHERE id = ?').get(id);
  });

  ipcMain.handle('perfis:delete', (_, id) => {
    db.prepare('DELETE FROM perfil_permissao WHERE perfilId = ?').run(id);
    db.prepare('DELETE FROM perfil WHERE id = ?').run(id);
  });

  ipcMain.handle('evento:get', () => {
    return db.prepare('SELECT * FROM evento WHERE ativo = 1 ORDER BY id DESC LIMIT 1').get() || null;
  });

  ipcMain.handle('evento:save', (_, data) => {
    const existing = db.prepare('SELECT * FROM evento WHERE ativo = 1 ORDER BY id DESC LIMIT 1').get();
    if (existing) {
      db.prepare('UPDATE evento SET nome = ?, dataInicio = ?, dataFim = ? WHERE id = ?')
        .run(data.nome, data.dataInicio || null, data.dataFim || null, existing.id);
      return db.prepare('SELECT * FROM evento WHERE id = ?').get(existing.id);
    } else {
      const result = db.prepare('INSERT INTO evento (nome, dataInicio, dataFim) VALUES (?, ?, ?)')
        .run(data.nome, data.dataInicio || null, data.dataFim || null);
      return db.prepare('SELECT * FROM evento WHERE id = ?').get(result.lastInsertRowid);
    }
  });
}

app.whenReady().then(() => {
  initDatabase();
  registerIpcHandlers();
  createWindow();
});

app.on('window-all-closed', () => {
  if (db) db.close();
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
