import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Palestra, PalestraPayload } from '../models/palestra.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class PalestraService {
  private readonly apiUrl = 'http://localhost:3000/api/palestras';

  constructor(private http: HttpClient, private authService: AuthService) {}

  listar(): Observable<Palestra[]> {
    return this.http.get<Palestra[]>(this.apiUrl);
  }

  buscarPorId(id: number): Observable<Palestra> {
    return this.http.get<Palestra>(`${this.apiUrl}/${id}`);
  }

  criar(palestra: PalestraPayload): Observable<{ message: string; id: number }> {
    return this.http.post<{ message: string; id: number }>(this.apiUrl, palestra, {
      headers: this.authService.authHeaders()
    });
  }

  atualizar(id: number, palestra: PalestraPayload): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.apiUrl}/${id}`, palestra, {
      headers: this.authService.authHeaders()
    });
  }

  remover(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`, {
      headers: this.authService.authHeaders()
    });
  }
}
