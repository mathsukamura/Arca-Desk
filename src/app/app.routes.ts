import { Routes } from '@angular/router';
import { MainLayoutComponent } from './layout/main-layout/main-layout.component';
import { authGuard, permissaoGuard } from './services/auth.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/auth/auth.component').then(m => m.AuthComponent) },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'pdv', pathMatch: 'full' },
      { path: 'pdv', canActivate: [permissaoGuard('pdv')], loadComponent: () => import('./pages/pdv/pdv.component') },
      { path: 'participantes', canActivate: [permissaoGuard('participantes')], loadComponent: () => import('./pages/participantes/participantes.component') },
      { path: 'participantes/:id', canActivate: [permissaoGuard('participantes')], loadComponent: () => import('./pages/participantes/participante-detalhe.component') },
      { path: 'produtos', canActivate: [permissaoGuard('produtos')], loadComponent: () => import('./pages/produtos/produtos.component') },
      { path: 'relatorios', canActivate: [permissaoGuard('relatorios')], loadComponent: () => import('./pages/relatorios/relatorios.component') },
      { path: 'config', canActivate: [permissaoGuard('config')], loadComponent: () => import('./pages/config/config.component') },
      { path: 'usuarios', canActivate: [permissaoGuard('usuarios')], loadComponent: () => import('./pages/usuarios/usuarios.component') },
    ]
  }
];
