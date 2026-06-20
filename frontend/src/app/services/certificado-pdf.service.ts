import { Injectable } from '@angular/core';
import { jsPDF } from 'jspdf';
import { Certificado } from '../models/inscricao.model';

@Injectable({ providedIn: 'root' })
export class CertificadoPdfService {
  gerar(certificado: Certificado): void {
    const pdf = this.criarDocumento(certificado);
    const nomeArquivo = `certificado-${certificado.titulo}`
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase();

    pdf.save(`${nomeArquivo}.pdf`);
  }

  criarDocumento(certificado: Certificado): jsPDF {
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    const largura = 297;
    const altura = 210;
    const azul = '#144D79';
    const verde = '#26735F';
    const dourado = '#C89B3C';
    const texto = '#243041';
    const suave = '#6B7888';

    pdf.setFillColor(248, 250, 252);
    pdf.rect(0, 0, largura, altura, 'F');

    pdf.setFillColor(20, 77, 121);
    pdf.triangle(0, 0, 68, 0, 0, 68, 'F');
    pdf.setFillColor(38, 115, 95);
    pdf.triangle(largura, altura, largura - 68, altura, largura, altura - 68, 'F');

    pdf.setDrawColor(dourado);
    pdf.setLineWidth(1.2);
    pdf.roundedRect(10, 10, largura - 20, altura - 20, 3, 3, 'S');
    pdf.setDrawColor(20, 77, 121);
    pdf.setLineWidth(0.35);
    pdf.roundedRect(14, 14, largura - 28, altura - 28, 2, 2, 'S');

    this.desenharLogo(pdf, 31, 28);

    pdf.setTextColor(azul);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(15);
    pdf.text('ConectaPalestras', 50, 27);
    pdf.setTextColor(verde);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.text('CONECTANDO PESSOAS AO CONHECIMENTO', 50, 33);

    pdf.setTextColor(suave);
    pdf.setFontSize(8);
    pdf.text(`CERTIFICADO Nº CP-${certificado.palestra_id}-${certificado.inscricao_id}`, 266, 27, { align: 'right' });
    pdf.text('DOCUMENTO DIGITAL DE PARTICIPAÇÃO', 266, 33, { align: 'right' });

    pdf.setTextColor(azul);
    pdf.setFont('times', 'bold');
    pdf.setFontSize(31);
    pdf.text('CERTIFICADO', largura / 2, 59, { align: 'center' });

    pdf.setDrawColor(dourado);
    pdf.setLineWidth(0.8);
    pdf.line(116, 65, 181, 65);

    pdf.setTextColor(suave);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(11);
    pdf.text('Certificamos que', largura / 2, 78, { align: 'center' });

    pdf.setTextColor(verde);
    pdf.setFont('times', 'bolditalic');
    pdf.setFontSize(this.tamanhoNome(certificado.participante));
    pdf.text(certificado.participante, largura / 2, 94, { align: 'center', maxWidth: 240 });

    pdf.setTextColor(texto);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(11);
    const introducao = 'participou da palestra';
    pdf.text(introducao, largura / 2, 107, { align: 'center' });

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(17);
    const titulo = pdf.splitTextToSize(`“${certificado.titulo}”`, 225);
    pdf.text(titulo, largura / 2, 119, { align: 'center' });

    const yDetalhes = 119 + (titulo.length * 7) + 3;
    const dataEvento = this.formatarData(certificado.data);
    pdf.setTextColor(texto);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    const detalhes = `realizada em ${dataEvento}, no local ${certificado.local}, sob condução de ${certificado.palestrante}.`;
    const linhasDetalhes = pdf.splitTextToSize(detalhes, 225);
    pdf.text(linhasDetalhes, largura / 2, yDetalhes, { align: 'center' });

    const yRodape = 166;
    pdf.setDrawColor(200, 155, 60);
    pdf.setLineWidth(0.45);
    pdf.line(40, yRodape, 112, yRodape);
    pdf.line(185, yRodape, 257, yRodape);

    pdf.setTextColor(azul);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.text(certificado.palestrante, 76, yRodape + 5, { align: 'center' });
    pdf.text('ConectaPalestras', 221, yRodape + 5, { align: 'center' });
    pdf.setTextColor(suave);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.text('Palestrante', 76, yRodape + 10, { align: 'center' });
    pdf.text('Organização do evento', 221, yRodape + 10, { align: 'center' });

    pdf.setFillColor(238, 244, 248);
    pdf.roundedRect(40, 183, 217, 13, 2, 2, 'F');
    pdf.setTextColor(suave);
    pdf.setFontSize(7.2);
    pdf.text(`Participante: ${certificado.email}`, 45, 188);
    pdf.text(`Emitido em: ${this.formatarData(certificado.emitido_em)}`, 45, 192.5);
    pdf.setFont('courier', 'bold');
    pdf.setTextColor(verde);
    pdf.text(`VALIDAÇÃO: ${certificado.codigo_validacao}`, 252, 190.5, { align: 'right' });

    pdf.setProperties({
      title: `Certificado - ${certificado.titulo}`,
      subject: `Certificado de participação de ${certificado.participante}`,
      author: 'ConectaPalestras',
      creator: 'ConectaPalestras'
    });

    return pdf;
  }

  private desenharLogo(pdf: jsPDF, x: number, y: number): void {
    pdf.setFillColor(255, 255, 255);
    pdf.circle(x, y - 4, 3.5, 'F');
    pdf.setDrawColor(255, 255, 255);
    pdf.setLineWidth(2.2);
    pdf.line(x - 4.5, y + 7, x - 2.5, y + 1);
    pdf.line(x - 2.5, y + 1, x + 2.5, y + 1);
    pdf.line(x + 2.5, y + 1, x + 5.5, y + 7);
    pdf.setLineCap('round');
    pdf.setLineWidth(1.2);
    pdf.line(x + 4, y - 6, x + 9, y - 9);
    pdf.line(x + 5, y - 3, x + 12, y - 4);
    pdf.line(x + 3, y - 8, x + 6, y - 13);
    pdf.setFillColor(200, 155, 60);
    pdf.circle(x - 5, y + 9, 1.6, 'F');
    pdf.circle(x, y + 9, 1.6, 'F');
    pdf.circle(x + 5, y + 9, 1.6, 'F');
  }

  private tamanhoNome(nome: string): number {
    if (nome.length > 48) {
      return 20;
    }
    if (nome.length > 34) {
      return 24;
    }
    return 28;
  }

  private formatarData(valor: string): string {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'long',
      timeStyle: 'short'
    }).format(new Date(valor));
  }
}
