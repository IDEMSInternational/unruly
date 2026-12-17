import { TestBed } from '@angular/core/testing';
import { EMPTY } from '../games/unruly/description';
import { App } from './app';

/**
 * Unruly in the shared app. The shared screens' own tests are in
 * games-common-core, beside the code in src/container, and run with these.
 */
describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    history.replaceState(null, ''); // the home page
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('renders an Unruly board inside the puzzle shell', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toContain('Unruly');
    expect(element.querySelector('unruly-board svg')).toBeTruthy();
    expect(element.querySelectorAll('unruly-board .square.given').length).toBeGreaterThan(0);
    expect(element.querySelector('puzzle-splash img')?.getAttribute('src')).toBe(
      'studio/idems-games-logo.jpg',
    );
  });

  it('has a Thinking switch whose smaller squares can be kept or discarded', async () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance as unknown as {
      screens: {
        endTutorial(): void;
        openFreePlay(): void;
        play(): {
          move(m: unknown): void;
          state(): { w: number; givens: Int8Array; tentative: Uint8Array };
        };
      };
    };
    app.screens.endTutorial();
    app.screens.openFreePlay();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const buttons = () =>
      Array.from(element.querySelectorAll('.thinking button')).map((b) => b.textContent?.trim());

    expect(buttons()).toEqual([]); // Keep and Discard appear only while thinking
    (element.querySelector('.thinking input[role="switch"]') as HTMLInputElement).click();
    await fixture.whenStable();
    expect(buttons()).toEqual(['Keep', 'Discard']);

    const state = app.screens.play()!.state();
    const free = state.givens.indexOf(EMPTY);
    const at = { x: free % state.w, y: Math.floor(free / state.w) };
    app.screens.play()!.move({ kind: 'set', at, value: 1, tentative: true });
    await fixture.whenStable();
    expect(element.querySelector('unruly-board .square.black.tentative')).toBeTruthy();

    (element.querySelectorAll('.thinking button')[1] as HTMLButtonElement).click(); // Discard
    await fixture.whenStable();
    expect(element.querySelector('unruly-board .square.tentative')).toBeNull();
  });

  it('has a palette under the board, black or white, remembered on the device', async () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance as unknown as {
      screens: { endTutorial(): void; openFreePlay(): void };
    };
    app.screens.endTutorial();
    app.screens.openFreePlay();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const choices = () =>
      Array.from(element.querySelectorAll('unruly-board .board-palette .choice'));

    expect(choices().map((c) => c.getAttribute('aria-label'))).toEqual([
      'Black (or swipe up)',
      'White (or swipe down)',
    ]);
    expect(choices().map((c) => c.getAttribute('aria-checked'))).toEqual(['true', 'false']);

    choices()[1].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await fixture.whenStable();
    expect(choices().map((c) => c.getAttribute('aria-checked'))).toEqual(['false', 'true']);
    expect(localStorage.getItem('unruly.colour')).toBe('2');
  });

  it('has a Tap to cycle switch, remembered, which hides the palette but keeps its space', async () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance as unknown as {
      screens: { endTutorial(): void; openFreePlay(): void };
    };
    app.screens.endTutorial();
    app.screens.openFreePlay();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(
      Array.from(element.querySelectorAll('puzzle-switch'), (s) => s.textContent?.trim()),
    ).toEqual(['Thinking', 'Tap to cycle', 'Show mistakes']);
    expect(element.querySelector('unruly-board .board-palette')).toBeTruthy();
    const viewBox = () => element.querySelector('unruly-board svg')?.getAttribute('viewBox');
    const before = viewBox();

    (element.querySelector('puzzle-switch.tap-to-cycle input') as HTMLInputElement).click();
    await fixture.whenStable();
    expect(element.querySelector('unruly-board .board-palette')).toBeNull();
    expect(viewBox()).toBe(before); // the palette's space stays: the board doesn't move
    expect(localStorage.getItem('unruly.tapToCycle')).toBe('1');
  });
});
