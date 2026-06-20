import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { LoginResponse, Usuario } from '../models/usuario.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = 'http://localhost:3000/api/auth';
  private readonly tokenKey = 'ConectaPalestras.token';
  private readonly usuarioKey = 'ConectaPalestras.usuario';

  constructor(private http: HttpClient) {}

  cadastro(dados: { nome: string; email: string; senha: string }): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/cadastro`, dados);
  }

  login(email: string, senha: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, { email, senha }).pipe(
      tap((resposta) => {
        localStorage.setItem(this.tokenKey, resposta.token);
        localStorage.setItem(this.usuarioKey, JSON.stringify(resposta.usuario));
      })
    );
  }

  me(): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.apiUrl}/me`, { headers: this.authHeaders() });
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.usuarioKey);
  }

  token(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  usuarioAtual(): Usuario | null {
    if (!this.tokenValido()) {
      return null;
    }

    const usuario = localStorage.getItem(this.usuarioKey);

    try {
      return usuario ? JSON.parse(usuario) as Usuario : null;
    } catch {
      this.logout();
      return null;
    }
  }

  isLogado(): boolean {
    const valido = this.tokenValido() && !!localStorage.getItem(this.usuarioKey);

    if (!valido) {
      this.logout();
    }

    return valido;
  }

  isAdmin(): boolean {
    return this.isLogado() && this.usuarioAtual()?.perfil === 'admin';
  }

  authHeaders(): { Authorization: string } {
    return { Authorization: `Bearer ${this.token()}` };
  }

  private tokenValido(): boolean {
    const token = this.token();

    if (!token) {
      return false;
    }

    try {
      const payloadBase64 = token.split('.')[1]
        .replace(/-/g, '+')
        .replace(/_/g, '/');
      const payloadComPadding = payloadBase64.padEnd(
        payloadBase64.length + (4 - payloadBase64.length % 4) % 4,
        '='
      );
      const payload = JSON.parse(atob(payloadComPadding)) as { exp?: number };

      return !!payload.exp && payload.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }
}
