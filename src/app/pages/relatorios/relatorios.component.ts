import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PageHeader } from '../../components/page-header/page-header';
import { CardContainer } from '../../components/card-container/card-container';
import { ElectronService } from '../../services/electron.service';

@Component({
  selector: 'app-relatorios',
  standalone: true,
  imports: [CommonModule, PageHeader, CardContainer],
  templateUrl: './relatorios.component.html',
})
export default class RelatoriosComponent implements OnInit {
  private electron = inject(ElectronService);

  abaAtiva: 'participante' | 'produto' = 'participante';

  totalVendas = 0;
  totalReceita = 0;
  totalLucro = 0;
  participantesAtivos = 0;

  porParticipante: any[] = [];
  porProduto: any[] = [];

  ngOnInit() {
    this.carregarDados();
  }

  private carregarDados() {
    if (!this.electron.isElectron) return;
    this.electron.relatorios.resumo().then(r => {
      this.totalVendas = r.totalVendas;
      this.totalReceita = r.totalReceita;
      this.totalLucro = r.totalLucro;
      this.participantesAtivos = r.participantesAtivos;
    });
    this.electron.relatorios.porParticipante().then(p => this.porParticipante = p);
    this.electron.relatorios.porProduto().then(p => this.porProduto = p);
  }

  formatCurrency(v: number): string {
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
}
