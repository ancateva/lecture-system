import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Inscricao } from '../models/inscricao.model';
import { InscricaoService } from '../services/inscricao.service';

@Component({
  selector: 'app-minhas-inscricoes',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink],
  templateUrl: './minhas-inscricoes.component.html'
})
export class MinhasInscricoesComponent implements OnInit {
  inscricoes: Inscricao[] = [];
  carregando = false;
  mensagemErro = '';
  mensagemSucesso = '';

  constructor(private inscricaoService: InscricaoService) {}

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.mensagemErro = '';

    this.inscricaoService.minhas().subscribe({
      next: (inscricoes) => {
        const agora = Date.now();
        this.inscricoes = inscricoes
          .filter((inscricao) => new Date(inscricao.data).getTime() >= agora)
          .sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime());
        this.carregando = false;
      },
      error: () => {
        this.mensagemErro = 'Não foi possível carregar suas inscrições.';
        this.carregando = false;
      }
    });
  }

  cancelar(palestraId: number): void {
    if (!confirm('Deseja cancelar sua inscrição?')) {
      return;
    }

    this.mensagemErro = '';
    this.mensagemSucesso = '';

    this.inscricaoService.cancelar(palestraId).subscribe({
      next: (resposta) => {
        this.mensagemSucesso = resposta.message;
        this.carregar();
      },
      error: (erro) => {
        this.mensagemErro = erro.error?.message || 'Não foi possível cancelar a inscrição.';
      }
    });
  }

  valorFormatado(valor: number | string | null | undefined): string {
    const numero = Number(valor || 0);

    if (numero <= 0) {
      return 'Gratuita';
    }

    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(numero);
  }
}
