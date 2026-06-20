import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const usuarioGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLogado() && !authService.isAdmin()) {
    return true;
  }

  router.navigate([authService.isLogado() ? '/eventos' : '/login']);
  return false;
};
