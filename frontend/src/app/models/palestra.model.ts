export interface Palestra {
  id: number;
  titulo: string;
  descricao: string;
  local: string;
  data: string;
  palestrante: string;
  valor: number | string;
  capacidade: number | string;
  total_inscritos: number;
}

export interface PalestraPayload {
  titulo: string;
  descricao: string;
  local: string;
  data: string;
  palestrante: string;
  valor: number;
  capacidade: number;
}
