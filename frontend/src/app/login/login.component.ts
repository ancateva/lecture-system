import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html'
})
export class LoginComponent {
  carregando = false;
  mensagemErro = '';
  mostrarSenha = false;

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', [Validators.required]]
  });

  constructor(private fb: FormBuilder, private authService: AuthService, private router: Router) {}

  alternarSenha(): void {
    this.mostrarSenha = !this.mostrarSenha;
  }

  entrar(): void {
    this.mensagemErro = '';
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      this.mensagemErro = 'Confira os campos destacados.';
      return;
    }

    this.carregando = true;
    const { email, senha } = this.form.getRawValue();

    this.authService.login(email, senha).subscribe({
      next: () => this.router.navigate(['/eventos']),
      error: (erro) => {
        this.mensagemErro = erro.error?.message || 'Não foi possível realizar login.';
        this.carregando = false;
      }
    });
  }
}
