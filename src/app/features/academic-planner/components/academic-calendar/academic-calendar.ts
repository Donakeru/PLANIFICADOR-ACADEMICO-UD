import { Component, Input } from '@angular/core';

export interface CalendarBlockView {
  subjectName: string;
  group: string;
  day: string;
  gridColumn: string;
  gridRow: string;
  location: string;
  teacher: string;
  range: string;
  colorIndex: number;
}

@Component({
  selector: 'app-academic-calendar',
  templateUrl: './academic-calendar.html',
  styleUrl: './academic-calendar.css',
})
export class AcademicCalendarComponent {
  @Input() blocks: readonly CalendarBlockView[] = [];

  protected readonly days = [
    { key: 'LUNES', label: 'Lunes', shortLabel: 'Lun', index: 0 },
    { key: 'MARTES', label: 'Martes', shortLabel: 'Mar', index: 1 },
    { key: 'MIERCOLES', label: 'Miércoles', shortLabel: 'Mié', index: 2 },
    { key: 'JUEVES', label: 'Jueves', shortLabel: 'Jue', index: 3 },
    { key: 'VIERNES', label: 'Viernes', shortLabel: 'Vie', index: 4 },
    { key: 'SABADO', label: 'Sábado', shortLabel: 'Sáb', index: 5 },
    { key: 'DOMINGO', label: 'Domingo', shortLabel: 'Dom', index: 6 },
  ] as const;
  protected readonly timeSlots = Array.from({ length: 8 }, (_, index) => {
    const start = 6 + index * 2;
    return {
      start,
      label: `${this.formatHour(start)} - ${this.formatHour(start + 2)}`,
      gridRow: index + 2,
    };
  });

  private formatHour(hour: number): string {
    return `${String(hour).padStart(2, '0')}:00`;
  }
}
