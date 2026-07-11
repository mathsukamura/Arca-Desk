import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PageHeader } from '../../components/page-header/page-header';
import { CardContainer } from '../../components/card-container/card-container';
import { ElectronService } from '../../services/electron.service';

@Component({
  selector: 'app-config',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeader, CardContainer],
  templateUrl: './config.component.html',
})
export default class ConfigComponent implements OnInit {
  private electron = inject(ElectronService);

  nomeEvento = '';
  dataInicio = '';
  dataFim = '';

  ngOnInit() {
    this.carregarDados();
  }

  private carregarDados() {
    if (!this.electron.isElectron) return;
    this.electron.evento.get().then(e => {
      if (e) {
        this.nomeEvento = e.nome;
        this.dataInicio = e.dataInicio || '';
        this.dataFim = e.dataFim || '';
      }
    });
  }

  salvarEvento() {
    if (!this.electron.isElectron) return;
    this.electron.evento.save({ nome: this.nomeEvento, dataInicio: this.dataInicio, dataFim: this.dataFim });
  }
}
