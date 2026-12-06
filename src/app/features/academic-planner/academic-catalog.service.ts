import { Injectable } from '@angular/core';
import { AcademicCatalog } from './academic-planner.models';

@Injectable({ providedIn: 'root' })
export class AcademicCatalogService {
  async loadCatalog(sourceUrl: string): Promise<AcademicCatalog> {
    const response = await fetch(sourceUrl);

    if (!response.ok) {
      throw new Error(`No se pudo cargar el catálogo (${response.status}).`);
    }

    const data: unknown = await response.json();

    if (!this.isAcademicCatalog(data)) {
      throw new Error('El catálogo académico tiene un formato inválido.');
    }

    return data;
  }

  private isAcademicCatalog(data: unknown): data is AcademicCatalog {
    if (typeof data !== 'object' || data === null) {
      return false;
    }

    const catalog = data as Record<string, unknown>;
    return (
      typeof catalog['proyecto_curricular'] === 'string' &&
      typeof catalog['facultad'] === 'string' &&
      Array.isArray(catalog['calendario'])
    );
  }
}
