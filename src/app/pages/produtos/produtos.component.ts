import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PageHeader } from '../../components/page-header/page-header';
import { CardContainer } from '../../components/card-container/card-container';
import { SearchInput } from '../../components/search-input/search-input';
import { ModalWrapper } from '../../components/modal-wrapper/modal-wrapper';
import { ElectronService } from '../../services/electron.service';

interface Produto {
  id: number;
  nome: string;
  precoCusto: number;
  precoVenda: number;
  estoque: number;
}

@Component({
  selector: 'app-produtos',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeader, CardContainer, SearchInput, ModalWrapper],
  templateUrl: './produtos.component.html',
})
export default class ProdutosComponent implements OnInit {
  private electron = inject(ElectronService);

  produtos: Produto[] = [];
  busca = '';
  nextId = 1;

  formAberto = false;
  editandoId: number | null = null;
  formNome = '';
  formPrecoCusto = 0;
  formPrecoVenda = 0;
  formEstoque = 0;

  ngOnInit() {
    this.carregarDados();
  }

  private carregarDados() {
    if (!this.electron.isElectron) return;
    this.electron.produtos.getAll().then(p => this.produtos = p);
  }

  get filtrados(): Produto[] {
    if (!this.busca.trim()) return this.produtos;
    const s = this.busca.toLowerCase();
    return this.produtos.filter(p => p.nome.toLowerCase().includes(s));
  }

  margem(p: Produto): number {
    if (p.precoCusto === 0) return 0;
    return Math.round(((p.precoVenda - p.precoCusto) / p.precoCusto) * 100);
  }

  abrirNovo() {
    this.editandoId = null;
    this.formNome = '';
    this.formPrecoCusto = 0;
    this.formPrecoVenda = 0;
    this.formEstoque = 0;
    this.formAberto = true;
  }

  abrirEditar(p: Produto) {
    this.editandoId = p.id;
    this.formNome = p.nome;
    this.formPrecoCusto = p.precoCusto;
    this.formPrecoVenda = p.precoVenda;
    this.formEstoque = p.estoque;
    this.formAberto = true;
  }

  salvar() {
    if (!this.formNome.trim()) return;

    if (!this.electron.isElectron) {
      if (this.editandoId) {
        const p = this.produtos.find(x => x.id === this.editandoId);
        if (p) { p.nome = this.formNome; p.precoCusto = this.formPrecoCusto; p.precoVenda = this.formPrecoVenda; p.estoque = this.formEstoque; }
      } else {
        this.produtos.push({ id: this.nextId++, nome: this.formNome, precoCusto: this.formPrecoCusto, precoVenda: this.formPrecoVenda, estoque: this.formEstoque });
      }
      this.formAberto = false;
      return;
    }

    if (this.editandoId) {
      this.electron.produtos.update(this.editandoId, { nome: this.formNome, precoCusto: this.formPrecoCusto, precoVenda: this.formPrecoVenda, estoque: this.formEstoque }).then(() => {
        this.formAberto = false;
        this.carregarDados();
      });
    } else {
      this.electron.produtos.create({ nome: this.formNome, precoCusto: this.formPrecoCusto, precoVenda: this.formPrecoVenda, estoque: this.formEstoque }).then(() => {
        this.formAberto = false;
        this.carregarDados();
      });
    }
  }

  excluir(p: Produto) {
    if (!this.electron.isElectron) {
      this.produtos = this.produtos.filter(x => x.id !== p.id);
      return;
    }
    this.electron.produtos.delete(p.id).then(() => this.carregarDados());
  }

  formatCurrency(v: number): string {
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
}
