import { Component, inject, output, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icon, IconName } from '../../components/icon/icon';
import { AuthService } from '../../services/auth.service';

interface MenuItem {
  icon: IconName;
  label: string;
  route?: string;
  funcionalidade?: string;
  children?: { label: string; route: string }[];
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, Icon],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent implements OnInit {
  private auth = inject(AuthService);

  expanded = false;
  mobileOpen = false;
  expandedChange = output<boolean>();
  openDropdown: string | null = null;

  private allSections: MenuSection[] = [
    {
      title: 'PDV',
      items: [
        { icon: 'dashboard', label: 'Vender', route: '/pdv', funcionalidade: 'pdv' },
        { icon: 'contacts', label: 'Participantes', route: '/participantes', funcionalidade: 'participantes' },
      ]
    },
    {
      title: 'Gestao',
      items: [
        { icon: 'products', label: 'Produtos', route: '/produtos', funcionalidade: 'produtos' },
        { icon: 'charts', label: 'Relatorios', route: '/relatorios', funcionalidade: 'relatorios' },
        { icon: 'settings', label: 'Configuracoes', route: '/config', funcionalidade: 'config' },
        { icon: 'contacts', label: 'Usuarios', route: '/usuarios', funcionalidade: 'usuarios' },
      ]
    },
  ];

  sections: MenuSection[] = [];

  ngOnInit() {
    this.sections = this.allSections
      .map(s => ({
        ...s,
        items: s.items.filter(i => !i.funcionalidade || this.auth.canAccess(i.funcionalidade))
      }))
      .filter(s => s.items.length > 0);
  }

  logout() {
    this.auth.logout();
  }

  toggle() {
    this.expanded = !this.expanded;
    if (!this.expanded) this.openDropdown = null;
    this.expandedChange.emit(this.expanded);
  }

  toggleMobile() {
    this.mobileOpen = !this.mobileOpen;
    if (this.mobileOpen) {
      this.expanded = true;
      this.expandedChange.emit(true);
    }
  }

  closeMobile() {
    this.mobileOpen = false;
  }

  onNavClick() {
    this.mobileOpen = false;
  }

  toggleDropdown(label: string) {
    if (!this.expanded) {
      this.expanded = true;
      this.expandedChange.emit(true);
    }
    this.openDropdown = this.openDropdown === label ? null : label;
  }

  isDropdownOpen(label: string): boolean {
    return this.openDropdown === label;
  }
}
