import { Palestra } from './palestra.model';

export interface Inscricao extends Palestra {
  inscricao_id: number;
  inscrito_em: string;
  certificado_retirado: boolean | number;
  certificado_emitido_em: string | null;
}

export interface ParticipanteInscricao {
  id: number;
  nome: string;
  email: string;
  inscrito_em: string;
  token: string;
  certificado_retirado: boolean | number;
}

export interface InscricoesPalestra {
  palestra: {
    id: number;
    titulo: string;
  };
  total: number;
  participantes: ParticipanteInscricao[];
}

export interface Certificado {
  inscricao_id: number;
  participante: string;
  email: string;
  palestra_id: number;
  titulo: string;
  descricao: string;
  local: string;
  data: string;
  palestrante: string;
  emitido_em: string;
  codigo_validacao: string;
}

export interface EmissaoCertificadoResponse {
  message: string;
  primeira_emissao: boolean;
  certificado: Certificado;
}
