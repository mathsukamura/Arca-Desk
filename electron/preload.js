const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  produtos: {
    getAll: () => ipcRenderer.invoke('produtos:getAll'),
    create: (data) => ipcRenderer.invoke('produtos:create', data),
    update: (id, data) => ipcRenderer.invoke('produtos:update', id, data),
    delete: (id) => ipcRenderer.invoke('produtos:delete', id),
  },
  participantes: {
    getAll: () => ipcRenderer.invoke('participantes:getAll'),
    create: (data) => ipcRenderer.invoke('participantes:create', data),
    update: (id, data) => ipcRenderer.invoke('participantes:update', id, data),
    delete: (id) => ipcRenderer.invoke('participantes:delete', id),
    recarregar: (id, valor, usuarioId) => ipcRenderer.invoke('participantes:recarregar', id, valor, usuarioId),
    getById: (id) => ipcRenderer.invoke('participantes:getById', id),
    getVendas: (id) => ipcRenderer.invoke('participantes:getVendas', id),
    getRecargas: (id) => ipcRenderer.invoke('participantes:getRecargas', id),
    getExtrato: (id) => ipcRenderer.invoke('participantes:getExtrato', id),
  },
  vendas: {
    registrar: (data) => ipcRenderer.invoke('vendas:registrar', data),
    getAll: () => ipcRenderer.invoke('vendas:getAll'),
    getItens: (vendaId) => ipcRenderer.invoke('vendas:getItens', vendaId),
  },
  relatorios: {
    resumo: () => ipcRenderer.invoke('relatorios:resumo'),
    porParticipante: () => ipcRenderer.invoke('relatorios:porParticipante'),
    porProduto: () => ipcRenderer.invoke('relatorios:porProduto'),
  },
  auth: {
    login: (email, senha) => ipcRenderer.invoke('auth:login', email, senha),
  },
  usuarios: {
    getAll: () => ipcRenderer.invoke('usuarios:getAll'),
    create: (data) => ipcRenderer.invoke('usuarios:create', data),
    update: (id, data) => ipcRenderer.invoke('usuarios:update', id, data),
    delete: (id) => ipcRenderer.invoke('usuarios:delete', id),
  },
  perfis: {
    getAll: () => ipcRenderer.invoke('perfis:getAll'),
    getById: (id) => ipcRenderer.invoke('perfis:getById', id),
    create: (data) => ipcRenderer.invoke('perfis:create', data),
    update: (id, data) => ipcRenderer.invoke('perfis:update', id, data),
    delete: (id) => ipcRenderer.invoke('perfis:delete', id),
  },
  evento: {
    get: () => ipcRenderer.invoke('evento:get'),
    save: (data) => ipcRenderer.invoke('evento:save', data),
  },
});
