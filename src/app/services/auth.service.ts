import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { ElectronService } from './electron.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  user: any = null;
  permissoes: string[] = [];

  constructor(private electron: ElectronService, private router: Router) {
    const saved = sessionStorage.getItem('arca_desk_user');
    if (saved) {
      const parsed = JSON.parse(saved);
      this.user = parsed;
      this.permissoes = parsed.permissoes || [];
    }
  }

  async login(email: string, senha: string): Promise<boolean> {
    try {
      const user = await this.electron.auth.login(email, senha);
      this.user = user;
      this.permissoes = user.permissoes || [];
      sessionStorage.setItem('arca_desk_user', JSON.stringify(user));
      return true;
    } catch {
      return false;
    }
  }

  logout(): void {
    this.user = null;
    this.permissoes = [];
    sessionStorage.removeItem('arca_desk_user');
    this.router.navigate(['/login']);
  }

  get isLoggedIn(): boolean {
    return !!this.user;
  }

  canAccess(funcionalidade: string): boolean {
    return this.permissoes.includes(funcionalidade);
  }
}
