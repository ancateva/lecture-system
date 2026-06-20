import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { InscricoesPalestra } from '../models/inscricao.model';
import { Palestra } from '../models/palestra.model';
import { AuthService } from '../services/auth.service';
import { InscricaoService } from '../services/inscricao.service';
import { PalestraService } from '../services/palestra.service';

type TipoNotificacao = 'sucesso' | 'erro';

@Component({
  selector: 'app-eventos',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink, DatePipe],
  templateUrl: './eventos.component.html'
})
export class EventosComponent implements OnInit, OnDestroy {
  palestras: Palestra[] = [];
  inscritas = new Set<number>();
  carregando = false;
  filtro = '';
  somenteComVagas = false;
  inscricoesPalestra: InscricoesPalestra | null = null;
  carregandoInscricoes = false;
  modalNovaPalestraAberto = false;
  salvandoPalestra = false;
  erroNovaPalestra = '';
  notificacao: { tipo: TipoNotificacao; mensagem: string } | null = null;
  private notificacaoTimer?: ReturnType<typeof setTimeout>;

  formNovaPalestra = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.minLength(3)]],
    descricao: ['', [Validators.required, Validators.minLength(10)]],
    local: ['', Validators.required],
    data: ['', Validators.required],
    palestrante: ['', [Validators.required, Validators.minLength(3)]],
    valor: [0, [Validators.min(0)]],
    capacidade: [30, [Validators.required, Validators.min(1)]]
  });

  constructor(
    private fb: FormBuilder,
    public authService: AuthService,
    private palestraService: PalestraService,
    private inscricaoService: InscricaoService
  ) {}

  ngOnInit(): void {
    this.carregar();
  }

  ngOnDestroy(): void {
    this.limparTimerNotificacao();
  }

  get palestrasFiltradas(): Palestra[] {
    const termo = this.normalizarTexto(this.filtro);

    return this.palestras.filter((palestra) => {
      if (new Date(palestra.data).getTime() < Date.now()) {
        return false;
      }

      const temVaga = !this.capacidadeEsgotada(palestra);
      if (this.somenteComVagas && !temVaga) {
        return false;
      }

      if (!termo) {
        return true;
      }

      const data = new Date(palestra.data);
      const dataFormatada = Number.isNaN(data.getTime())
        ? ''
        : data.toLocaleDateString('pt-BR') + ' ' + data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      const texto = this.normalizarTexto([
        palestra.titulo,
        palestra.palestrante,
        palestra.local,
        dataFormatada
      ].join(' '));

      return texto.includes(termo);
    });
  }

  carregar(): void {
    this.carregando = true;

    this.palestraService.listar().subscribe({
      next: (palestras) => {
        this.palestras = palestras;
        this.carregando = false;
        if (this.authService.isLogado() && !this.authService.isAdmin()) {
          this.carregarMinhasInscricoes();
        }
      },
      error: () => {
        this.exibirNotificacao('erro', 'Não foi possível carregar as palestras.');
        this.carregando = false;
      }
    });
  }

  carregarMinhasInscricoes(): void {
    this.inscricaoService.minhas().subscribe({
      next: (inscricoes) => this.inscritas = new Set(inscricoes.map((item) => item.id))
    });
  }

  limparFiltro(): void {
    this.filtro = '';
    this.somenteComVagas = false;
  }

  abrirNovaPalestra(): void {
    this.erroNovaPalestra = '';
    this.formNovaPalestra.reset({
      titulo: '',
      descricao: '',
      local: '',
      data: '',
      palestrante: '',
      valor: 0,
      capacidade: 30
    });
    this.modalNovaPalestraAberto = true;
  }

  fecharNovaPalestra(): void {
    if (this.salvandoPalestra) {
      return;
    }

    this.modalNovaPalestraAberto = false;
    this.erroNovaPalestra = '';
  }

  salvarNovaPalestra(): void {
    this.erroNovaPalestra = '';
    this.formNovaPalestra.markAllAsTouched();

    if (this.formNovaPalestra.invalid) {
      this.erroNovaPalestra = 'Confira os campos obrigatórios.';
      return;
    }

    this.salvandoPalestra = true;
    this.palestraService.criar(this.formNovaPalestra.getRawValue()).subscribe({
      next: (resposta) => {
        this.salvandoPalestra = false;
        this.modalNovaPalestraAberto = false;
        this.exibirNotificacao('sucesso', resposta.message);
        this.carregar();
      },
      error: (erro) => {
        this.salvandoPalestra = false;
        this.erroNovaPalestra = erro.error?.message || 'Não foi possível cadastrar a palestra.';
      }
    });
  }

  abrirInscricoes(palestraId: number): void {
    this.carregandoInscricoes = true;
    this.inscricoesPalestra = null;

    this.inscricaoService.listarPorPalestra(palestraId).subscribe({
      next: (resultado) => {
        this.inscricoesPalestra = resultado;
        this.carregandoInscricoes = false;
      },
      error: (erro) => {
        this.carregandoInscricoes = false;
        this.exibirNotificacao('erro', erro.error?.message || 'Não foi possível carregar as inscrições.');
      }
    });
  }

  fecharInscricoes(): void {
    this.inscricoesPalestra = null;
    this.carregandoInscricoes = false;
  }

  imprimirTokens(): void {
    window.print();
  }

  inscrever(palestraId: number): void {
    this.inscricaoService.inscrever(palestraId).subscribe({
      next: (resposta) => {
        this.exibirNotificacao('sucesso', resposta.message);
        this.carregar();
      },
      error: (erro) => {
        this.exibirNotificacao('erro', erro.error?.message || 'Não foi possível realizar a inscrição.');
      }
    });
  }

  cancelarInscricao(palestraId: number): void {
    this.inscricaoService.cancelar(palestraId).subscribe({
      next: (resposta) => {
        this.exibirNotificacao('sucesso', resposta.message);
        this.carregar();
      },
      error: (erro) => {
        this.exibirNotificacao('erro', erro.error?.message || 'Não foi possível cancelar a inscrição.');
      }
    });
  }

  excluir(palestraId: number): void {
    if (!confirm('Deseja excluir esta palestra?')) {
      return;
    }

    this.palestraService.remover(palestraId).subscribe({
      next: (resposta) => {
        this.exibirNotificacao('sucesso', resposta.message);
        this.carregar();
      },
      error: (erro) => {
        this.exibirNotificacao('erro', erro.error?.message || 'Não foi possível excluir a palestra.');
      }
    });
  }

  fecharNotificacao(): void {
    this.notificacao = null;
    this.limparTimerNotificacao();
  }

  exibirNotificacao(tipo: TipoNotificacao, mensagem: string): void {
    this.limparTimerNotificacao();
    this.notificacao = { tipo, mensagem };
    this.notificacaoTimer = setTimeout(() => this.fecharNotificacao(), 5000);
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

  capacidadeEsgotada(palestra: Palestra): boolean {
    return Number(palestra.total_inscritos || 0) >= Number(palestra.capacidade || 0);
  }

  private normalizarTexto(texto: string): string {
    return texto
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  private limparTimerNotificacao(): void {
    if (this.notificacaoTimer) {
      clearTimeout(this.notificacaoTimer);
      this.notificacaoTimer = undefined;
    }
  }
}
