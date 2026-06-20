import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-cadastro',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './cadastro.component.html'
})
export class CadastroComponent {
  carregando = false;
  mensagemErro = '';
  mensagemSucesso = '';
  mostrarSenha = false;
  mostrarConfirmarSenha = false;

  form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    senha: ['', [
      Validators.required,
      Validators.minLength(8),
      Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)
    ]],
    confirmarSenha: ['', [Validators.required]]
  });

  constructor(private fb: FormBuilder, private authService: AuthService, private router: Router) {}

  senhasDiferentes(): boolean {
    return this.form.value.senha !== this.form.value.confirmarSenha;
  }

  alternarSenha(): void {
    this.mostrarSenha = !this.mostrarSenha;
  }

  alternarConfirmarSenha(): void {
    this.mostrarConfirmarSenha = !this.mostrarConfirmarSenha;
  }

  cadastrar(): void {
    this.mensagemErro = '';
    this.mensagemSucesso = '';
    this.form.markAllAsTouched();

    if (this.form.invalid || this.senhasDiferentes()) {
      this.mensagemErro = 'Confira os campos destacados.';
      return;
    }

    this.carregando = true;
    const { nome, email, senha } = this.form.getRawValue();

    this.authService.cadastro({ nome, email, senha }).subscribe({
      next: () => {
        this.mensagemSucesso = 'Cadastro realizado com sucesso. Redirecionando para login...';
        setTimeout(() => this.router.navigate(['/login']), 900);
      },
      error: (erro) => {
        this.mensagemErro = erro.error?.message || 'Não foi possível cadastrar o usuário.';
        this.carregando = false;
      }
    });
  }
}
