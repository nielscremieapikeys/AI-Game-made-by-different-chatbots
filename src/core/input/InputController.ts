import type { VehicleInput } from '../../contracts/vehicle';

export class InputController {
  private readonly pressed = new Set<string>();

  constructor() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clear);
  }

  read(): VehicleInput {
    const forward = this.pressed.has('KeyW');
    const reverse = this.pressed.has('KeyS');
    const left = this.pressed.has('KeyA');
    const right = this.pressed.has('KeyD');

    return {
      throttle: forward ? 1 : 0,
      brake: reverse ? 1 : 0,
      steering: Number(right) - Number(left),
      handbrake: this.pressed.has('Space'),
      reset: this.pressed.has('KeyR')
    };
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.clear);
    this.clear();
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyR'].includes(event.code)) {
      event.preventDefault();
      this.pressed.add(event.code);
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.pressed.delete(event.code);
  };

  private readonly clear = (): void => {
    this.pressed.clear();
  };
}