import { Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';
import { CadastroComponent } from './cadastro/cadastro.component';
import { LoginComponent } from './login/login.component';
import { EventosComponent } from './eventos/eventos.component';
import { PalestraFormComponent } from './palestra-form/palestra-form.component';
import { MinhasInscricoesComponent } from './minhas-inscricoes/minhas-inscricoes.component';
import { HistoricoComponent } from './historico/historico.component';
import { adminGuard } from './guards/admin.guard';
import { homeGuard } from './guards/home.guard';
import { usuarioGuard } from './guards/usuario.guard';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'home', component: HomeComponent, canActivate: [homeGuard] },
  { path: 'cadastro', component: CadastroComponent },
  { path: 'login', component: LoginComponent },
  { path: 'eventos', component: EventosComponent },
  { path: 'palestras/nova', redirectTo: 'eventos' },
  { path: 'palestras/editar/:id', component: PalestraFormComponent, canActivate: [adminGuard] },
  { path: 'historico', component: HistoricoComponent, canActivate: [authGuard] },
  { path: 'minhas-inscricoes', component: MinhasInscricoesComponent, canActivate: [usuarioGuard] },
  { path: '**', redirectTo: 'home' }
];
