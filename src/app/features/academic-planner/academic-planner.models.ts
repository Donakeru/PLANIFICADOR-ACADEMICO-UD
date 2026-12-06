export interface AcademicCatalog {
  proyecto_curricular: string;
  facultad: string;
  calendario: AcademicOffering[];
}

export interface AcademicOffering {
  codigo: string;
  nombre_espacio_academico: string;
  GRP: string | null;
  horario: ScheduleEntry[];
}

export interface ScheduleEntry {
  dia: string;
  hora: string;
  sede: string;
  edificio: string;
  salon: string;
  docente: string | null;
}
