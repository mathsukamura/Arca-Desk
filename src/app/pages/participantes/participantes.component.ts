import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PageHeader } from '../../components/page-header/page-header';
import { CardContainer } from '../../components/card-container/card-container';
import { SearchInput } from '../../components/search-input/search-input';
import { ModalWrapper } from '../../components/modal-wrapper/modal-wrapper';
import { Avatar } from '../../components/avatar/avatar';
import { ElectronService } from '../../services/electron.service';

interface Participante {
  id: number;
  nome: string;
  telefone: string;
  saldo: number;
}

@Component({
  selector: 'app-participantes',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeader, CardContainer, SearchInput, ModalWrapper, Avatar],
  templateUrl: './participantes.component.html',
})
export default class ParticipantesComponent implements OnInit {
  private electron = inject(ElectronService);
  private router = inject(Router);

  participantes: Participante[] = [];
  busca = '';
  nextId = 1;

  formAberto = false;
  editandoId: number | null = null;
  formNome = '';
  formTelefone = '';
  formSaldo = 0;

  recargaAberta = false;
  recargaParticipante: Participante | null = null;
  recargaValor = 0;

  ngOnInit() {
    this.carregarDados();
  }

  private carregarDados() {
    if (!this.electron.isElectron) return;
    this.electron.participantes.getAll().then(p => this.participantes = p);
  }

  get filtrados(): Participante[] {
    if (!this.busca.trim()) return this.participantes;
    const s = this.busca.toLowerCase();
    return this.participantes.filter(p => p.nome.toLowerCase().includes(s) || (p.telefone && p.telefone.includes(s)));
  }

  abrirNovo() {
    this.editandoId = null;
    this.formNome = '';
    this.formTelefone = '';
    this.formSaldo = 0;
    this.formAberto = true;
  }

  abrirEditar(p: Participante) {
    this.editandoId = p.id;
    this.formNome = p.nome;
    this.formTelefone = p.telefone;
    this.formSaldo = p.saldo;
    this.formAberto = true;
  }

  salvar() {
    if (!this.formNome.trim()) return;

    if (!this.electron.isElectron) {
      if (this.editandoId) {
        const p = this.participantes.find(x => x.id === this.editandoId);
        if (p) { p.nome = this.formNome; p.telefone = this.formTelefone; p.saldo = this.formSaldo; }
      } else {
        this.participantes.push({ id: this.nextId++, nome: this.formNome, telefone: this.formTelefone, saldo: this.formSaldo });
      }
      this.formAberto = false;
      return;
    }

    if (this.editandoId) {
      this.electron.participantes.update(this.editandoId, { nome: this.formNome, telefone: this.formTelefone }).then(() => {
        this.formAberto = false;
        this.carregarDados();
      });
    } else {
      this.electron.participantes.create({ nome: this.formNome, telefone: this.formTelefone, saldo: this.formSaldo }).then(() => {
        this.formAberto = false;
        this.carregarDados();
      });
    }
  }

  abrirRecarga(p: Participante) {
    this.recargaParticipante = p;
    this.recargaValor = 0;
    this.recargaAberta = true;
  }

  confirmarRecarga() {
    if (!this.recargaParticipante || this.recargaValor <= 0) return;

    if (!this.electron.isElectron) {
      this.recargaParticipante.saldo += this.recargaValor;
      this.recargaAberta = false;
      return;
    }

    this.electron.participantes.recarregar(this.recargaParticipante.id, this.recargaValor).then(() => {
      this.recargaAberta = false;
      this.carregarDados();
    });
  }

  abrirDetalhe(p: Participante) {
    this.router.navigate(['/participantes', p.id]);
  }

  getInitials(nome: string): string {
    return nome.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
  }

  formatCurrency(v: number): string {
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
}
