import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EmissaoCertificadoResponse, Inscricao, InscricoesPalestra } from '../models/inscricao.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class InscricaoService {
  private readonly apiUrl = 'http://localhost:3000/api/inscricoes';

  constructor(private http: HttpClient, private authService: AuthService) {}

  inscrever(palestraId: number): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      this.apiUrl,
      { palestra_id: palestraId },
      { headers: this.authService.authHeaders() }
    );
  }

  minhas(): Observable<Inscricao[]> {
    return this.http.get<Inscricao[]>(`${this.apiUrl}/minhas`, {
      headers: this.authService.authHeaders()
    });
  }

  listarPorPalestra(palestraId: number): Observable<InscricoesPalestra> {
    return this.http.get<InscricoesPalestra>(`${this.apiUrl}/palestra/${palestraId}`, {
      headers: this.authService.authHeaders()
    });
  }

  emitirCertificado(palestraId: number, token?: string): Observable<EmissaoCertificadoResponse> {
    return this.http.post<EmissaoCertificadoResponse>(
      `${this.apiUrl}/${palestraId}/certificado`,
      token ? { token } : {},
      { headers: this.authService.authHeaders() }
    );
  }

  cancelar(palestraId: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${palestraId}`, {
      headers: this.authService.authHeaders()
    });
  }
}
