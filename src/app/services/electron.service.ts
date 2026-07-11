import { Injectable } from '@angular/core';

declare global {
  interface Window {
    electronAPI: {
      produtos: {
        getAll: () => Promise<any[]>;
        create: (data: any) => Promise<any>;
        update: (id: number, data: any) => Promise<any>;
        delete: (id: number) => Promise<void>;
      };
      participantes: {
        getAll: () => Promise<any[]>;
        create: (data: any) => Promise<any>;
        update: (id: number, data: any) => Promise<any>;
        delete: (id: number) => Promise<void>;
        recarregar: (id: number, valor: number, usuarioId?: number) => Promise<any>;
        getById: (id: number) => Promise<any>;
        getVendas: (id: number) => Promise<any[]>;
        getRecargas: (id: number) => Promise<any[]>;
        getExtrato: (id: number) => Promise<any[]>;
      };
      vendas: {
        registrar: (data: any) => Promise<any>;
        getAll: () => Promise<any[]>;
        getItens: (vendaId: number) => Promise<any[]>;
      };
      relatorios: {
        resumo: () => Promise<any>;
        porParticipante: () => Promise<any[]>;
        porProduto: () => Promise<any[]>;
      };
      auth: {
        login: (email: string, senha: string) => Promise<any>;
      };
      usuarios: {
        getAll: () => Promise<any[]>;
        create: (data: any) => Promise<any>;
        update: (id: number, data: any) => Promise<any>;
        delete: (id: number) => Promise<void>;
      };
      perfis: {
        getAll: () => Promise<any[]>;
        getById: (id: number) => Promise<any>;
        create: (data: any) => Promise<any>;
        update: (id: number, data: any) => Promise<any>;
        delete: (id: number) => Promise<void>;
      };
      evento: {
        get: () => Promise<any>;
        save: (data: any) => Promise<any>;
      };
    };
  }
}

@Injectable({ providedIn: 'root' })
export class ElectronService {
  get isElectron(): boolean {
    return !!(window as any).electronAPI;
  }

  get produtos() { return window.electronAPI.produtos; }
  get participantes() { return window.electronAPI.participantes; }
  get vendas() { return window.electronAPI.vendas; }
  get relatorios() { return window.electronAPI.relatorios; }
  get auth() { return window.electronAPI.auth; }
  get usuarios() { return window.electronAPI.usuarios; }
  get perfis() { return window.electronAPI.perfis; }
  get evento() { return window.electronAPI.evento; }
}
