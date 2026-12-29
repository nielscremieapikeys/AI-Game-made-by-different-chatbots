import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { InputController } from './input/InputController';
import { DrivingWorld } from '../world/DrivingWorld';
import { VehicleSimulation } from '../world/VehicleSimulation';
import { SceneRenderer } from '../render/SceneRenderer';
import { VehicleView } from '../render/VehicleView';
import { Hud } from '../ui/Hud';

type PhysicsWorld = InstanceType<typeof RAPIER.World>;

const FIXED_STEP = 1 / 60;
const MAX_FRAME_DELTA = 0.1;
const MAX_SUBSTEPS = 6;

export class Game {
  private readonly input = new InputController();
  private readonly hud: Hud;
  private readonly renderer: SceneRenderer;
  private readonly physics: PhysicsWorld;
  private readonly world: DrivingWorld;
  private readonly vehicle: VehicleSimulation;
  private readonly vehicleView: VehicleView;
  private animationFrame = 0;
  private previousTime = 0;
  private accumulator = 0;
  private running = false;

  private constructor(
    canvas: HTMLCanvasElement,
    hudRoot: HTMLElement
  ) {
    this.renderer = new SceneRenderer(canvas);
    this.hud = new Hud(hudRoot);

    this.physics = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.physics.timestep = FIXED_STEP;

    this.world = new DrivingWorld(this.renderer.scene, this.physics);
    this.vehicle = new VehicleSimulation(
      this.physics,
      new THREE.Vector3(0, 0.46, 115)
    );
    this.vehicleView = new VehicleView(this.renderer.scene);

    this.hud.setStatus('ZQSD om te rijden · R om te resetten');
  }

  static async create(
    canvas: HTMLCanvasElement,
    hudRoot: HTMLElement
  ): Promise<Game> {
    await RAPIER.init();
    return new Game(canvas, hudRoot);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.previousTime = performance.now();
    this.animationFrame = requestAnimationFrame(this.frame);
  }

  dispose(): void {
    this.running = false;
    cancelAnimationFrame(this.animationFrame);
    this.input.dispose();
    this.renderer.dispose();
    this.physics.free();
  }

  private readonly frame = (time: number): void => {
    if (!this.running) return;

    const rawDelta = (time - this.previousTime) / 1000;
    this.previousTime = time;
    const frameDelta = Math.min(Math.max(rawDelta, 0), MAX_FRAME_DELTA);
    this.accumulator += frameDelta;

    let steps = 0;
    while (this.accumulator >= FIXED_STEP && steps < MAX_SUBSTEPS) {
      const controls = this.input.read();
      this.vehicle.step(controls, FIXED_STEP);
      this.physics.step();
      this.accumulator -= FIXED_STEP;
      steps += 1;
    }

    if (steps === MAX_SUBSTEPS && this.accumulator >= FIXED_STEP) {
      this.accumulator = 0;
    }

    const position = this.vehicle.getPosition();
    const rotation = this.vehicle.getRotation();
    const telemetry = this.vehicle.getTelemetry();
    this.vehicleView.update(
      position,
      rotation,
      telemetry.speedMps,
      telemetry.steering,
      frameDelta
    );
    this.renderer.follow(position, rotation, frameDelta);
    this.hud.update(telemetry, this.world.getDistrictName(position));
    this.renderer.render();

    this.animationFrame = requestAnimationFrame(this.frame);
  };
}