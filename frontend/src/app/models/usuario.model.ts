export interface Usuario {
  id: number;
  nome: string;
  email: string;
  perfil: 'admin' | 'usuario';
}

export interface LoginResponse {
  message: string;
  token: string;
  usuario: Usuario;
}
