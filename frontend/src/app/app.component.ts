import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html'
})
export class AppComponent {
  constructor(public authService: AuthService, private router: Router) {}

  rotaLogo(): string {
    if (this.authService.isLogado()) {
      return '/eventos';
    }

    if (this.isTelaLogin()) {
      return '/login';
    }

    return '/home';
  }

  isTelaLogin(): boolean {
    return this.router.url.startsWith('/login');
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/home']);
  }
}
