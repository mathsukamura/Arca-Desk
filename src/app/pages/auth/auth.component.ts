import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Icon } from '../../components/icon/icon';

@Component({
  selector: 'app-auth',
  imports: [FormsModule, Icon],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.scss'
})
export class AuthComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  senha = '';
  showPassword = false;
  erro = '';
  loading = false;

  async onLogin() {
    if (!this.email.trim() || !this.senha.trim()) {
      this.erro = 'Preencha email e senha';
      return;
    }
    this.erro = '';
    this.loading = true;
    const ok = await this.auth.login(this.email, this.senha);
    this.loading = false;
    if (ok) {
      this.router.navigate(['/pdv']);
    } else {
      this.erro = 'Email ou senha invalidos';
    }
  }
}
