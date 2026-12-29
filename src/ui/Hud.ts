import type { VehicleTelemetry } from '../contracts/vehicle';

export class Hud {
  private readonly districtElement: HTMLElement;
  private readonly speedElement: HTMLElement;
  private readonly gearElement: HTMLElement;
  private readonly statusElement: HTMLElement;

  constructor(root: HTMLElement) {
    const district = root.querySelector<HTMLElement>('#district-name');
    const speed = root.querySelector<HTMLElement>('#speed-value');
    const gear = root.querySelector<HTMLElement>('#gear-value');
    const status = root.querySelector<HTMLElement>('#status-message');

    if (!district || !speed || !gear || !status) {
      throw new Error('HUD markup is incomplete.');
    }

    this.districtElement = district;
    this.speedElement = speed;
    this.gearElement = gear;
    this.statusElement = status;
  }

  update(telemetry: VehicleTelemetry, district: string): void {
    this.districtElement.textContent = district;
    this.speedElement.textContent = String(Math.round(telemetry.speedKph));
    this.gearElement.textContent = telemetry.gear;
  }

  setStatus(message: string): void {
    this.statusElement.textContent = message;
  }
}