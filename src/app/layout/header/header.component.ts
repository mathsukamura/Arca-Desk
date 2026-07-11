import { Component, inject, output } from '@angular/core';
import { ThemeService } from '../../services/theme.service';
import { AuthService } from '../../services/auth.service';
import { Icon } from '../../components/icon/icon';

@Component({
  selector: 'app-header',
  imports: [Icon],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent {
  theme = inject(ThemeService);
  auth = inject(AuthService);
  menuToggle = output<void>();

  get userInitials(): string {
    if (!this.auth.user?.nome) return '??';
    const parts = this.auth.user.nome.split(' ');
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return parts[0].substring(0, 2).toUpperCase();
  }
}
