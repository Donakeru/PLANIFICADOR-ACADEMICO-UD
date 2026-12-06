import { Component, ElementRef, EventEmitter, HostListener, Input, Output, inject, signal } from '@angular/core';

@Component({
  selector: 'app-autocomplete',
  templateUrl: './autocomplete.html',
  styleUrl: './autocomplete.css',
})
export class AutocompleteComponent {
  private readonly hostElement = inject(ElementRef<HTMLElement>);

  @Input({ required: true }) options: readonly string[] = [];
  @Input() id = 'autocomplete-input';
  @Input() label = 'Buscar';
  @Input() placeholder = 'Escribe para buscar';
  @Input() value = '';

  @Output() readonly valueChange = new EventEmitter<string>();
  @Output() readonly optionSelected = new EventEmitter<string>();

  protected readonly isOpen = signal(false);
  protected readonly filteredOptions = signal<readonly string[]>([]);
  protected readonly highlightedIndex = signal(-1);

  protected onInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.value = input.value;
    this.valueChange.emit(this.value);
    this.openOptions();
  }

  protected openOptions(): void {
    this.filteredOptions.set(this.getMatchingOptions(this.value));
    this.highlightedIndex.set(-1);
    this.isOpen.set(true);
  }

  protected selectOption(option: string): void {
    this.value = option;
    this.valueChange.emit(option);
    this.optionSelected.emit(option);
    this.isOpen.set(false);
    this.highlightedIndex.set(-1);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const options = this.filteredOptions();

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!this.isOpen()) {
        this.openOptions();
        return;
      }
      if (options.length > 0) {
        this.highlightedIndex.update((index) => (index + 1) % options.length);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!this.isOpen()) {
        this.openOptions();
        return;
      }
      if (options.length > 0) {
        this.highlightedIndex.update((index) => (index <= 0 ? options.length - 1 : index - 1));
      }
    } else if (event.key === 'Enter' && this.isOpen() && this.highlightedIndex() >= 0) {
      event.preventDefault();
      const selectedOption = options[this.highlightedIndex()];
      if (selectedOption) {
        this.selectOption(selectedOption);
      }
    } else if (event.key === 'Escape') {
      this.isOpen.set(false);
      this.highlightedIndex.set(-1);
    }
  }

  protected optionId(index: number): string {
    return `${this.id}-option-${index}`;
  }

  @HostListener('document:click', ['$event'])
  private closeOnOutsideClick(event: MouseEvent): void {
    if (!this.hostElement.nativeElement.contains(event.target as Node)) {
      this.isOpen.set(false);
      this.highlightedIndex.set(-1);
    }
  }

  private getMatchingOptions(value: string): readonly string[] {
    const query = this.normalize(value);

    return this.options
      .filter((option) => this.normalize(option).includes(query))
      .slice(0, 8);
  }

  private normalize(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLocaleLowerCase();
  }
}
