import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PageHeader } from '../../components/page-header/page-header';
import { CardContainer } from '../../components/card-container/card-container';
import { ModalWrapper } from '../../components/modal-wrapper/modal-wrapper';
import { ElectronService } from '../../services/electron.service';

const FUNCIONALIDADES = [
  { key: 'pdv', label: 'PDV' },
  { key: 'participantes', label: 'Participantes' },
  { key: 'produtos', label: 'Produtos' },
  { key: 'relatorios', label: 'Relatorios' },
  { key: 'config', label: 'Configuracoes' },
  { key: 'usuarios', label: 'Usuarios' },
];

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeader, CardContainer, ModalWrapper],
  templateUrl: './usuarios.component.html',
})
export default class UsuariosComponent implements OnInit {
  private electron = inject(ElectronService);

  tab: 'usuarios' | 'perfis' = 'usuarios';

  usuarios: any[] = [];
  perfis: any[] = [];
  funcionalidades = FUNCIONALIDADES;

  userModalAberto = false;
  editandoUserId: number | null = null;
  formNome = '';
  formEmail = '';
  formSenha = '';
  formPerfilId: number | null = null;

  perfilModalAberto = false;
  editandoPerfilId: number | null = null;
  formPerfilNome = '';
  formPermissoes: string[] = [];

  ngOnInit() {
    this.carregarDados();
  }

  private async carregarDados() {
    if (!this.electron.isElectron) return;
    this.usuarios = await this.electron.usuarios.getAll();
    this.perfis = await this.electron.perfis.getAll();
  }

  abrirNovoUsuario() {
    this.editandoUserId = null;
    this.formNome = '';
    this.formEmail = '';
    this.formSenha = '';
    this.formPerfilId = null;
    this.userModalAberto = true;
  }

  abrirEditarUsuario(u: any) {
    this.editandoUserId = u.id;
    this.formNome = u.nome;
    this.formEmail = u.email;
    this.formSenha = '';
    this.formPerfilId = u.perfilId;
    this.userModalAberto = true;
  }

  async salvarUsuario() {
    if (!this.formNome.trim() || !this.formEmail.trim()) return;
    if (!this.editandoUserId && !this.formSenha.trim()) return;

    if (this.editandoUserId) {
      await this.electron.usuarios.update(this.editandoUserId, {
        nome: this.formNome,
        email: this.formEmail,
        senha: this.formSenha || null,
        perfilId: this.formPerfilId,
      });
    } else {
      await this.electron.usuarios.create({
        nome: this.formNome,
        email: this.formEmail,
        senha: this.formSenha,
        perfilId: this.formPerfilId,
      });
    }
    this.userModalAberto = false;
    await this.carregarDados();
  }

  async removerUsuario(u: any) {
    await this.electron.usuarios.delete(u.id);
    await this.carregarDados();
  }

  abrirNovoPerfil() {
    this.editandoPerfilId = null;
    this.formPerfilNome = '';
    this.formPermissoes = [];
    this.perfilModalAberto = true;
  }

  async abrirEditarPerfil(p: any) {
    this.editandoPerfilId = p.id;
    this.formPerfilNome = p.nome;
    const full = await this.electron.perfis.getById(p.id);
    this.formPermissoes = full?.permissoes || [];
    this.perfilModalAberto = true;
  }

  togglePermissao(key: string) {
    const idx = this.formPermissoes.indexOf(key);
    if (idx >= 0) {
      this.formPermissoes.splice(idx, 1);
    } else {
      this.formPermissoes.push(key);
    }
  }

  hasPermissao(key: string): boolean {
    return this.formPermissoes.includes(key);
  }

  async salvarPerfil() {
    if (!this.formPerfilNome.trim()) return;

    if (this.editandoPerfilId) {
      await this.electron.perfis.update(this.editandoPerfilId, {
        nome: this.formPerfilNome,
        permissoes: this.formPermissoes,
      });
    } else {
      await this.electron.perfis.create({
        nome: this.formPerfilNome,
        permissoes: this.formPermissoes,
      });
    }
    this.perfilModalAberto = false;
    await this.carregarDados();
  }

  async removerPerfil(p: any) {
    await this.electron.perfis.delete(p.id);
    await this.carregarDados();
  }
}
