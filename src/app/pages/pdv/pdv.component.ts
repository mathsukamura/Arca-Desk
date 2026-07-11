import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PageHeader } from '../../components/page-header/page-header';
import { CardContainer } from '../../components/card-container/card-container';
import { ElectronService } from '../../services/electron.service';

interface CarrinhoItem {
  produtoId: number;
  nome: string;
  preco: number;
  quantidade: number;
  subtotal: number;
}

@Component({
  selector: 'app-pdv',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeader, CardContainer],
  templateUrl: './pdv.component.html',
})
export default class PdvComponent implements OnInit {
  private electron = inject(ElectronService);

  participantes: { id: number; nome: string; saldo: number }[] = [];
  produtos: { id: number; nome: string; precoVenda: number; estoque: number }[] = [];

  buscaParticipante = '';
  participantesFiltrados: { id: number; nome: string; saldo: number }[] = [];
  participanteSelecionado: { id: number; nome: string; saldo: number } | null = null;

  buscaProduto = '';
  produtosFiltrados: { id: number; nome: string; precoVenda: number; estoque: number }[] = [];

  carrinho: CarrinhoItem[] = [];
  total = 0;
  processando = false;
  vendaConcluida = false;
  erro = '';

  ngOnInit() {
    this.carregarDados();
  }

  private carregarDados() {
    if (!this.electron.isElectron) return;
    this.electron.participantes.getAll().then(p => this.participantes = p);
    this.electron.produtos.getAll().then(p => this.produtos = p);
  }

  filtrarParticipantes() {
    if (!this.buscaParticipante.trim()) { this.participantesFiltrados = []; return; }
    const s = this.buscaParticipante.toLowerCase();
    this.participantesFiltrados = this.participantes.filter(p => p.nome.toLowerCase().includes(s)).slice(0, 8);
  }

  selecionarParticipante(p: { id: number; nome: string; saldo: number }) {
    this.participanteSelecionado = p;
    this.buscaParticipante = '';
    this.participantesFiltrados = [];
  }

  limparParticipante() {
    this.participanteSelecionado = null;
    this.carrinho = [];
    this.total = 0;
  }

  filtrarProdutos() {
    if (!this.buscaProduto.trim()) { this.produtosFiltrados = []; return; }
    const s = this.buscaProduto.toLowerCase();
    this.produtosFiltrados = this.produtos.filter(p => p.nome.toLowerCase().includes(s) && p.estoque > 0).slice(0, 8);
  }

  adicionarProduto(p: { id: number; nome: string; precoVenda: number; estoque: number }) {
    this.buscaProduto = '';
    this.produtosFiltrados = [];
    const existente = this.carrinho.find(i => i.produtoId === p.id);
    if (existente) {
      existente.quantidade++;
      existente.subtotal = existente.quantidade * existente.preco;
    } else {
      this.carrinho.unshift({ produtoId: p.id, nome: p.nome, preco: p.precoVenda, quantidade: 1, subtotal: p.precoVenda });
    }
    this.calcularTotal();
  }

  alterarQuantidade(item: CarrinhoItem, delta: number) {
    item.quantidade += delta;
    if (item.quantidade <= 0) {
      this.carrinho = this.carrinho.filter(i => i !== item);
    }
    item.subtotal = item.quantidade * item.preco;
    this.calcularTotal();
  }

  removerItem(item: CarrinhoItem) {
    this.carrinho = this.carrinho.filter(i => i !== item);
    this.calcularTotal();
  }

  calcularTotal() {
    this.total = this.carrinho.reduce((s, i) => s + i.subtotal, 0);
  }

  get saldoSuficiente(): boolean {
    return !!this.participanteSelecionado && this.participanteSelecionado.saldo >= this.total;
  }

  get saldoRestante(): number {
    return (this.participanteSelecionado?.saldo ?? 0) - this.total;
  }

  finalizar() {
    if (!this.participanteSelecionado || this.carrinho.length === 0 || this.processando) return;
    if (!this.saldoSuficiente) { this.erro = 'Saldo insuficiente'; return; }
    this.processando = true;
    this.erro = '';

    if (!this.electron.isElectron) {
      this.participanteSelecionado!.saldo -= this.total;
      this.vendaConcluida = true;
      this.processando = false;
      return;
    }

    const dados = {
      participanteId: this.participanteSelecionado.id,
      total: this.total,
      itens: this.carrinho.map(i => ({
        produtoId: i.produtoId,
        quantidade: i.quantidade,
        precoUnitario: i.preco,
        subtotal: i.subtotal,
      })),
    };

    this.electron.vendas.registrar(dados).then(() => {
      this.vendaConcluida = true;
      this.processando = false;
      this.carregarDados();
    }).catch((err: any) => {
      this.erro = err.message || 'Erro ao registrar venda';
      this.processando = false;
    });
  }

  novaVenda() {
    this.vendaConcluida = false;
    this.participanteSelecionado = null;
    this.carrinho = [];
    this.total = 0;
    this.carregarDados();
  }

  getInitials(nome: string): string {
    return nome.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
  }

  formatCurrency(v: number): string {
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
}
