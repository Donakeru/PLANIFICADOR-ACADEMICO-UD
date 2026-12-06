import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { AutocompleteComponent } from '../../../../shared/components/autocomplete/autocomplete';
import { AcademicCatalogService } from '../../academic-catalog.service';
import {
  AcademicCatalog,
  AcademicOffering,
  ScheduleEntry,
} from '../../academic-planner.models';
import { AcademicCalendarComponent } from '../../components/academic-calendar/academic-calendar';
import { GroupDetailsModalComponent } from '../../components/group-details-modal/group-details-modal';

interface SubjectOption {
  key: string;
  label: string;
  code: string;
  name: string;
}

interface SubjectGroup extends SubjectOption {
  groups: readonly GroupOption[];
  selectedGroup: string | null;
}

interface ActiveDetails {
  subject: SubjectOption;
  group: GroupOption;
}

interface ScheduleRange {
  start: number;
  end: number;
}

interface ScheduleConflict {
  subjectName: string;
  group: string;
  day: string;
  range: string;
}

interface GroupOption {
  key: string;
  label: string;
  offering: AcademicOffering;
  conflicts: ScheduleConflict[];
  isDisabled: boolean;
  isSelected: boolean;
  disabledReason: string;
}

interface PlannedOffering extends AcademicOffering {
  subjectKey: string;
  colorIndex: number;
}

interface CalendarBlock {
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
  selector: 'app-academic-planner-page',
  imports: [AcademicCalendarComponent, AutocompleteComponent, GroupDetailsModalComponent],
  templateUrl: './academic-planner-page.html',
  styleUrl: './academic-planner-page.css',
})
export class AcademicPlannerPage {
  private readonly catalogService = inject(AcademicCatalogService);
  private readonly catalogSources: Readonly<Record<string, string>> = {
    'Ingeniería de Sistemas': '/ingenieria_de_sistemas.json',
    'Ingeniería Eléctrica': '/ingenieria_electrica.json'
  };

  protected readonly curricularProjects: readonly string[] = [
    'Ingeniería de Sistemas',
    'Ingeniería Eléctrica',
    'Ingeniería Electrónica',
    'Ingeniería Industrial',
    'Administración Deportiva',
    'Matemáticas',
    'Licenciatura en Física',
  ];
  protected readonly days = [
    { key: 'LUNES', label: 'Lunes', shortLabel: 'Lun', index: 0 },
    { key: 'MARTES', label: 'Martes', shortLabel: 'Mar', index: 1 },
    { key: 'MIERCOLES', label: 'Miércoles', shortLabel: 'Mié', index: 2 },
    { key: 'JUEVES', label: 'Jueves', shortLabel: 'Jue', index: 3 },
    { key: 'VIERNES', label: 'Viernes', shortLabel: 'Vie', index: 4 },
    { key: 'SABADO', label: 'Sábado', shortLabel: 'Sáb', index: 5 },
    { key: 'DOMINGO', label: 'Domingo', shortLabel: 'Dom', index: 6 },
  ] as const;

  protected readonly selectedProject = signal('');
  protected readonly catalog = signal<AcademicCatalog | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly subjectQuery = signal('');
  protected readonly selectedSubjectKeys = signal<readonly string[]>([]);
  protected readonly selectedOfferings = signal<readonly PlannedOffering[]>([]);
  protected readonly activeDetails = signal<ActiveDetails | null>(null);

  protected readonly hasValidProject = computed(() =>
    this.curricularProjects.includes(this.selectedProject()),
  );
  protected readonly isPlannerReady = computed(() => this.catalog() !== null);
  protected readonly subjectOptions = computed<readonly string[]>(() =>
    this.getSubjectOptions().map((subject) => subject.label),
  );
  protected readonly subjectGroups = computed<readonly SubjectGroup[]>(() => {
    const subjectsByKey = new Map(
      this.getSubjectOptions().map((subject) => [subject.key, subject]),
    );

    return this.selectedSubjectKeys()
      .map((subjectKey) => subjectsByKey.get(subjectKey))
      .filter((subject): subject is SubjectOption => subject !== undefined)
      .map((subject) => {
        const groups = this.buildGroupOptions(subject);
        const selectedGroup = groups.find((group) => group.isSelected)?.label ?? null;

        return { ...subject, groups, selectedGroup };
      });
  });
  protected readonly calendarBlocks = computed<readonly CalendarBlock[]>(() => {
    const blocks: CalendarBlock[] = [];

    for (const offering of this.selectedOfferings()) {
      for (const schedule of offering.horario) {
        const range = this.parseRange(schedule.hora);
        const dayIndex = this.getDayIndex(schedule.dia);
        const rowStart = range ? this.getTimeSlotRow(range.start) : null;

        if (!range || dayIndex < 0 || rowStart === null || range.end > 22) {
          continue;
        }

        blocks.push({
          subjectName: offering.nombre_espacio_academico,
          group: this.groupLabel(offering.GRP),
          day: this.days[dayIndex].shortLabel,
          gridColumn: String(dayIndex + 2),
          gridRow: `${rowStart} / span ${Math.max(1, (range.end - range.start) / 2)}`,
          location: this.locationLabel(schedule),
          teacher: schedule.docente ?? 'Docente no asignado',
          range: `${this.formatHour(range.start)} - ${this.formatHour(range.end)}`,
          colorIndex: offering.colorIndex,
        });
      }
    }

    return blocks;
  });

  protected updateProject(value: string): void {
    this.selectedProject.set(value);
    this.catalog.set(null);
    this.subjectQuery.set('');
    this.selectedSubjectKeys.set([]);
    this.selectedOfferings.set([]);
    this.activeDetails.set(null);
    this.errorMessage.set('');
  }

  protected async continueToPlanner(event: SubmitEvent): Promise<void> {
    event.preventDefault();

    if (!this.hasValidProject()) {
      return;
    }

    const sourceUrl = this.catalogSources[this.selectedProject()];
    if (!sourceUrl) {
      this.errorMessage.set('Por ahora solo está disponible el catálogo de Ingeniería de Sistemas.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    try {
      this.catalog.set(await this.catalogService.loadCatalog(sourceUrl));
    } catch {
      this.errorMessage.set('No fue posible cargar las materias. Intenta nuevamente.');
    } finally {
      this.isLoading.set(false);
    }
  }

  protected updateSubject(value: string): void {
    this.subjectQuery.set(value);
  }

  protected addSubject(label: string): void {
    const subject = this.getSubjectOptions().find((option) => option.label === label);
    if (!subject) {
      return;
    }

    this.selectedSubjectKeys.update((subjectKeys) =>
      subjectKeys.includes(subject.key) ? subjectKeys : [...subjectKeys, subject.key],
    );
    this.subjectQuery.set('');
  }

  protected openGroupDetails(subject: SubjectGroup, group: GroupOption): void {
    this.activeDetails.set({ subject, group });
  }

  protected closeGroupDetails(): void {
    this.activeDetails.set(null);
  }

  @HostListener('document:keydown.escape')
  protected closeGroupDetailsOnEscape(): void {
    if (this.activeDetails()) {
      this.closeGroupDetails();
    }
  }

  protected formatCompactSchedule(offering: AcademicOffering): string {
    return offering.horario
      .map((schedule) => `${this.shortDayLabel(schedule.dia)} ${schedule.hora}`)
      .join(' · ');
  }

  protected selectGroup(subjectKey: string, group: GroupOption): void {
    if (group.isDisabled) {
      return;
    }

    this.selectedOfferings.update((offerings) => {
      const currentOffering = offerings.find((offering) => offering.subjectKey === subjectKey);
      const remainingOfferings = offerings.filter((offering) => offering.subjectKey !== subjectKey);

      return [
        ...remainingOfferings,
        {
          ...group.offering,
          subjectKey,
          colorIndex: currentOffering?.colorIndex ?? remainingOfferings.length % 5,
        },
      ];
    });
  }

  protected removeSubject(subjectKey: string): void {
    this.selectedSubjectKeys.update((subjectKeys) =>
      subjectKeys.filter((key) => key !== subjectKey),
    );
    this.selectedOfferings.update((offerings) =>
      offerings.filter((offering) => offering.subjectKey !== subjectKey),
    );
    this.activeDetails.set(null);
  }

  protected formatGroup(offering: AcademicOffering): string {
    return this.groupLabel(offering.GRP);
  }

  protected formatSchedule(offering: AcademicOffering): string {
    return offering.horario
      .map((schedule) => `${this.dayLabel(schedule.dia)} ${schedule.hora}`)
      .join(' · ');
  }

  protected resetPlanner(): void {
    this.catalog.set(null);
    this.subjectQuery.set('');
    this.selectedSubjectKeys.set([]);
    this.selectedOfferings.set([]);
    this.activeDetails.set(null);
    this.errorMessage.set('');
  }

  private getSubjectOptions(): SubjectOption[] {
    const subjects = new Map<string, SubjectOption>();

    for (const offering of this.catalog()?.calendario ?? []) {
      const key = this.subjectKey(offering.codigo, offering.nombre_espacio_academico);
      subjects.set(key, {
        key,
        code: offering.codigo,
        name: offering.nombre_espacio_academico,
        label: `${offering.codigo} · ${offering.nombre_espacio_academico}`,
      });
    }

    return [...subjects.values()].sort((first, second) =>
      first.label.localeCompare(second.label),
    );
  }

  private buildGroupOptions(subject: SubjectOption): readonly GroupOption[] {
    const catalog = this.catalog();
    if (!catalog) {
      return [];
    }

    const currentOffering = this.selectedOfferings().find(
      (offering) => offering.subjectKey === subject.key,
    );
    const otherPlannedOfferings = this.selectedOfferings().filter(
      (offering) => offering.subjectKey !== subject.key,
    );

    return catalog.calendario
      .filter(
        (offering) =>
          this.subjectKey(offering.codigo, offering.nombre_espacio_academico) === subject.key,
      )
      .map((offering, index) => {
        const isSelected = currentOffering?.GRP === offering.GRP;
        const conflicts = isSelected ? [] : this.findConflicts(offering, otherPlannedOfferings);
        const groupLabel = this.groupLabel(offering.GRP);

        return {
          key: `${subject.key}-${groupLabel}-${index}`,
          label: groupLabel,
          offering,
          conflicts,
          isDisabled: isSelected || conflicts.length > 0,
          isSelected,
          disabledReason: isSelected
            ? 'Grupo seleccionado'
            : conflicts.length > 0
              ? this.describeConflict(conflicts[0])
              : '',
        };
      });
  }

  private findConflicts(
    candidate: AcademicOffering,
    plannedOfferings: readonly PlannedOffering[],
  ): ScheduleConflict[] {
    const conflicts: ScheduleConflict[] = [];

    for (const planned of plannedOfferings) {
      for (const candidateSchedule of candidate.horario) {
        const candidateRange = this.parseRange(candidateSchedule.hora);
        const candidateDayIndex = this.getDayIndex(candidateSchedule.dia);
        if (!candidateRange || candidateDayIndex < 0) {
          continue;
        }

        for (const plannedSchedule of planned.horario) {
          const plannedRange = this.parseRange(plannedSchedule.hora);
          const plannedDayIndex = this.getDayIndex(plannedSchedule.dia);
          if (
            plannedRange &&
            candidateDayIndex === plannedDayIndex &&
            this.rangesOverlap(candidateRange, plannedRange)
          ) {
            conflicts.push({
              subjectName: planned.nombre_espacio_academico,
              group: this.groupLabel(planned.GRP),
              day: this.dayLabel(candidateSchedule.dia),
              range: `${candidateSchedule.hora} / ${plannedSchedule.hora}`,
            });
          }
        }
      }
    }

    return conflicts;
  }

  private rangesOverlap(first: ScheduleRange, second: ScheduleRange): boolean {
    return first.start < second.end && second.start < first.end;
  }

  private parseRange(value: string): ScheduleRange | null {
    const [startValue, endValue] = value.split('-').map(Number);
    if (!Number.isFinite(startValue) || !Number.isFinite(endValue) || endValue <= startValue) {
      return null;
    }

    return { start: startValue, end: endValue };
  }

  private getTimeSlotRow(start: number): number | null {
    if (start < 6 || start >= 22 || (start - 6) % 2 !== 0) {
      return null;
    }

    return 2 + (start - 6) / 2;
  }

  private getDayIndex(day: string): number {
    const normalizedDay = this.normalize(day);
    return this.days.findIndex((item) => this.normalize(item.key) === normalizedDay);
  }

  private dayLabel(day: string): string {
    const dayIndex = this.getDayIndex(day);
    return dayIndex >= 0 ? this.days[dayIndex].label : day;
  }

  private shortDayLabel(day: string): string {
    const dayIndex = this.getDayIndex(day);
    return dayIndex >= 0 ? this.days[dayIndex].shortLabel : day;
  }

  private locationLabel(schedule: ScheduleEntry): string {
    const location = [schedule.sede, schedule.edificio, schedule.salon]
      .filter((value) => value && value !== 'POR ASIGNAR')
      .join(' · ');

    return location || 'Ubicación por asignar';
  }

  private groupLabel(group: string | null): string {
    return group ?? 'Sin grupo publicado';
  }

  private describeConflict(conflict: ScheduleConflict): string {
    return `Cruza con ${conflict.subjectName} (${conflict.group}) el ${conflict.day} ${conflict.range}.`;
  }

  private subjectKey(code: string, name: string): string {
    return `${code}::${name}`;
  }

  private normalize(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLocaleLowerCase();
  }

  private formatHour(hour: number): string {
    return `${String(hour).padStart(2, '0')}:00`;
  }
}
