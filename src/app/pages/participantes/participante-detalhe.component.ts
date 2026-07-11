import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { PageHeader } from '../../components/page-header/page-header';
import { CardContainer } from '../../components/card-container/card-container';
import { Avatar } from '../../components/avatar/avatar';
import { Icon } from '../../components/icon/icon';
import { ModalWrapper } from '../../components/modal-wrapper/modal-wrapper';
import { ElectronService } from '../../services/electron.service';

@Component({
  selector: 'app-participante-detalhe',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeader, CardContainer, Avatar, Icon, ModalWrapper],
  templateUrl: './participante-detalhe.component.html',
})
export default class ParticipanteDetalheComponent implements OnInit {
  private electron = inject(ElectronService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  participante: any = null;
  vendas: any[] = [];
  recargas: any[] = [];
  extrato: any[] = [];
  loading = true;
  tab: 'extrato' | 'compras' | 'recargas' = 'extrato';

  recargaAberta = false;
  recargaValor = 0;

  vendaDetalheAberta = false;
  vendaSelecionada: any = null;

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) this.carregar(id);
  }

  private async carregar(id: number) {
    this.loading = true;
    if (!this.electron.isElectron) { this.loading = false; return; }
    this.participante = await this.electron.participantes.getById(id);
    this.vendas = await this.electron.participantes.getVendas(id);
    this.recargas = await this.electron.participantes.getRecargas(id);
    this.extrato = await this.electron.participantes.getExtrato(id);
    this.loading = false;
  }

  get totalGasto(): number {
    return this.vendas.reduce((s, v) => s + v.total, 0);
  }

  get totalRecarregado(): number {
    return this.recargas.reduce((s, r) => s + r.valor, 0);
  }

  abrirRecarga() {
    this.recargaValor = 0;
    this.recargaAberta = true;
  }

  async confirmarRecarga() {
    if (!this.participante || this.recargaValor <= 0) return;
    await this.electron.participantes.recarregar(this.participante.id, this.recargaValor);
    this.recargaAberta = false;
    this.carregar(this.participante.id);
  }

  abrirVendaDetalhe(venda: any) {
    this.vendaSelecionada = venda;
    this.vendaDetalheAberta = true;
  }

  voltar() {
    this.router.navigate(['/participantes']);
  }

  getInitials(nome: string): string {
    return (nome || '').split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
  }

  formatCurrency(v: number): string {
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  formatDate(d: string): string {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
}
