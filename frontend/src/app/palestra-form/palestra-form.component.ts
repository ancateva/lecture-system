import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { PalestraService } from '../services/palestra.service';

@Component({
  selector: 'app-palestra-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './palestra-form.component.html'
})
export class PalestraFormComponent implements OnInit {
  palestraId?: number;
  carregando = false;
  salvando = false;
  mensagemErro = '';

  form = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.minLength(3)]],
    descricao: ['', [Validators.required, Validators.minLength(10)]],
    local: ['', [Validators.required]],
    data: ['', [Validators.required]],
    palestrante: ['', [Validators.required, Validators.minLength(3)]],
    valor: [0, [Validators.min(0)]],
    capacidade: [30, [Validators.required, Validators.min(1)]]
  });

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private palestraService: PalestraService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (id) {
      this.palestraId = Number(id);
      this.carregarPalestra(this.palestraId);
    }
  }

  carregarPalestra(id: number): void {
    this.carregando = true;
    this.palestraService.buscarPorId(id).subscribe({
      next: (palestra) => {
        this.form.patchValue({
          titulo: palestra.titulo,
          descricao: palestra.descricao,
          local: palestra.local,
          data: palestra.data.slice(0, 16),
          palestrante: palestra.palestrante,
          valor: Number(palestra.valor || 0),
          capacidade: Number(palestra.capacidade || 30)
        });
        this.carregando = false;
      },
      error: () => {
        this.mensagemErro = 'Palestra não encontrada.';
        this.carregando = false;
      }
    });
  }

  salvar(): void {
    this.mensagemErro = '';
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      this.mensagemErro = 'Confira os campos obrigatórios.';
      return;
    }

    this.salvando = true;
    const dados = this.form.getRawValue();
    const requisicao = this.palestraId
      ? this.palestraService.atualizar(this.palestraId, dados)
      : this.palestraService.criar(dados);

    requisicao.subscribe({
      next: () => this.router.navigate(['/eventos']),
      error: (erro) => {
        this.mensagemErro = erro.error?.message || 'Não foi possível salvar a palestra.';
        this.salvando = false;
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/eventos']);
  }
}
