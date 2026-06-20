import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Inscricao, InscricoesPalestra, ParticipanteInscricao } from '../models/inscricao.model';
import { Palestra } from '../models/palestra.model';
import { AuthService } from '../services/auth.service';
import { CertificadoPdfService } from '../services/certificado-pdf.service';
import { InscricaoService } from '../services/inscricao.service';
import { PalestraService } from '../services/palestra.service';

type FiltroCertificado = 'todos' | 'pendente' | 'emitido';

@Component({
  selector: 'app-historico',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule],
  templateUrl: './historico.component.html'
})
export class HistoricoComponent implements OnInit, OnDestroy {
  palestras: Palestra[] = [];
  inscricoes: Inscricao[] = [];
  inscricoesPalestra: InscricoesPalestra | null = null;
  inscricaoCertificado: Inscricao | null = null;
  busca = '';
  filtroCertificado: FiltroCertificado = 'todos';
  tokenPresenca = '';
  carregando = false;
  carregandoInscricoes = false;
  emitindoCertificado = false;
  mensagemErro = '';
  mensagemSucesso = '';
  private temporizadorMensagem: ReturnType<typeof setTimeout> | null = null;

  constructor(
    public authService: AuthService,
    private palestraService: PalestraService,
    private inscricaoService: InscricaoService,
    private certificadoPdfService: CertificadoPdfService
  ) {}

  ngOnInit(): void {
    this.carregar();
  }

  ngOnDestroy(): void {
    if (this.temporizadorMensagem) {
      clearTimeout(this.temporizadorMensagem);
    }
  }

  get inscricoesFiltradas(): Inscricao[] {
    const termo = this.busca.trim().toLocaleLowerCase('pt-BR');

    return this.inscricoes.filter((inscricao) => {
      const correspondeBusca = !termo
        || inscricao.titulo.toLocaleLowerCase('pt-BR').includes(termo)
        || inscricao.palestrante.toLocaleLowerCase('pt-BR').includes(termo)
        || inscricao.local.toLocaleLowerCase('pt-BR').includes(termo);
      const emitido = this.certificadoEmitido(inscricao);
      const correspondeStatus = this.filtroCertificado === 'todos'
        || (this.filtroCertificado === 'emitido' && emitido)
        || (this.filtroCertificado === 'pendente' && !emitido);

      return correspondeBusca && correspondeStatus;
    });
  }

  carregar(): void {
    this.carregando = true;
    this.mensagemErro = '';

    if (this.authService.isAdmin()) {
      this.carregarHistoricoAdmin();
      return;
    }

    this.inscricaoService.minhas().subscribe({
      next: (inscricoes) => {
        const agora = Date.now();
        this.inscricoes = inscricoes
          .filter((inscricao) => new Date(inscricao.data).getTime() < agora)
          .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
        this.carregando = false;
      },
      error: () => {
        this.mensagemErro = 'Não foi possível carregar seu histórico.';
        this.carregando = false;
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
        this.mensagemErro = erro.error?.message || 'Não foi possível carregar as inscrições.';
        this.carregandoInscricoes = false;
      }
    });
  }

  fecharInscricoes(): void {
    this.inscricoesPalestra = null;
    this.carregandoInscricoes = false;
  }

  abrirCertificado(inscricao: Inscricao): void {
    if (this.certificadoEmitido(inscricao)) {
      this.baixarSegundaVia(inscricao);
      return;
    }

    this.inscricaoCertificado = inscricao;
    this.tokenPresenca = '';
    this.mensagemErro = '';
  }

  fecharCertificado(): void {
    if (this.emitindoCertificado) {
      return;
    }

    this.inscricaoCertificado = null;
    this.tokenPresenca = '';
  }

  normalizarToken(): void {
    this.tokenPresenca = this.tokenPresenca
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 5);
  }

  emitirCertificado(): void {
    if (!this.inscricaoCertificado || this.tokenPresenca.length !== 5) {
      this.mensagemErro = 'Informe os 5 caracteres do token recebido no evento.';
      return;
    }

    this.emitindoCertificado = true;
    this.mensagemErro = '';
    this.mensagemSucesso = '';
    const inscricao = this.inscricaoCertificado;

    this.inscricaoService.emitirCertificado(inscricao.id, this.tokenPresenca).subscribe({
      next: (resposta) => {
        inscricao.certificado_retirado = true;
        inscricao.certificado_emitido_em = resposta.certificado.emitido_em;
        this.certificadoPdfService.gerar(resposta.certificado);
        if (resposta.primeira_emissao) {
          this.exibirMensagemSucesso(resposta.message);
        }
        this.emitindoCertificado = false;
        this.inscricaoCertificado = null;
        this.tokenPresenca = '';
      },
      error: (erro) => {
        this.mensagemErro = erro.error?.message || 'Não foi possível emitir o certificado.';
        this.emitindoCertificado = false;
      }
    });
  }

  fecharMensagemSucesso(): void {
    this.mensagemSucesso = '';

    if (this.temporizadorMensagem) {
      clearTimeout(this.temporizadorMensagem);
      this.temporizadorMensagem = null;
    }
  }

  certificadoEmitido(item: Inscricao | ParticipanteInscricao): boolean {
    return item.certificado_retirado === true || Number(item.certificado_retirado) === 1;
  }

  valorFormatado(valor: number | string): string {
    const numero = Number(valor || 0);
    return numero <= 0
      ? 'Gratuita'
      : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(numero);
  }

  private carregarHistoricoAdmin(): void {
    this.palestraService.listar().subscribe({
      next: (palestras) => {
        const agora = Date.now();
        this.palestras = palestras
          .filter((palestra) => new Date(palestra.data).getTime() < agora)
          .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
        this.carregando = false;
      },
      error: () => {
        this.mensagemErro = 'Não foi possível carregar o histórico.';
        this.carregando = false;
      }
    });
  }

  private baixarSegundaVia(inscricao: Inscricao): void {
    this.emitindoCertificado = true;
    this.mensagemErro = '';

    this.inscricaoService.emitirCertificado(inscricao.id).subscribe({
      next: (resposta) => {
        this.certificadoPdfService.gerar(resposta.certificado);
        this.emitindoCertificado = false;
      },
      error: (erro) => {
        this.mensagemErro = erro.error?.message || 'Não foi possível baixar a segunda via do certificado.';
        this.emitindoCertificado = false;
      }
    });
  }

  private exibirMensagemSucesso(mensagem: string): void {
    this.fecharMensagemSucesso();
    this.mensagemSucesso = mensagem;
    this.temporizadorMensagem = setTimeout(() => {
      this.mensagemSucesso = '';
      this.temporizadorMensagem = null;
    }, 5000);
  }
}
