import { Component, EventEmitter, Input, Output } from '@angular/core';
import { AcademicOffering, ScheduleEntry } from '../../academic-planner.models';

@Component({
  selector: 'app-group-details-modal',
  templateUrl: './group-details-modal.html',
  styleUrl: './group-details-modal.css',
})
export class GroupDetailsModalComponent {
  @Input({ required: true }) subjectCode = '';
  @Input({ required: true }) subjectName = '';
  @Input({ required: true }) groupLabel = '';
  @Input({ required: true }) offering!: AcademicOffering;
  @Input() conflictMessage = '';

  @Output() readonly closed = new EventEmitter<void>();

  protected close(): void {
    this.closed.emit();
  }

  protected dayLabel(day: string): string {
    const labels: Record<string, string> = {
      LUNES: 'Lunes',
      MARTES: 'Martes',
      MIERCOLES: 'Miércoles',
      JUEVES: 'Jueves',
      VIERNES: 'Viernes',
      SABADO: 'Sábado',
      DOMINGO: 'Domingo',
    };

    return labels[day.toUpperCase()] ?? day;
  }

  protected locationLabel(schedule: ScheduleEntry): string {
    const location = [schedule.sede, schedule.edificio, schedule.salon]
      .filter((value) => value && value !== 'POR ASIGNAR')
      .join(' · ');

    return location || 'Ubicación por asignar';
  }
}
