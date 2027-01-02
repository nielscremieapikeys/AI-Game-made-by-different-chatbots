/**
 * Adaptive internal render resolution: keep the chosen graphics features,
 * but tune pixel density only when sustained frame pacing needs it.
 */
export class AdaptiveResolutionController {
  constructor({
    minScale = 0.58, maxScale = 1, initialScale = 1, targetFrameMs = 1000 / 60,
    slowFramesToReduce = 45, fastFramesToIncrease = 150, reduceBy = 0.08,
    increaseBy = 0.04, slowFactor = 1.15, fastFactor = 0.86, smoothing = 0.12,
  } = {}) {
    this.minScale = Math.min(1, Math.max(0.35, minScale));
    this.maxScale = Math.min(1, Math.max(this.minScale, maxScale));
    this.initialScale = Math.min(this.maxScale, Math.max(this.minScale, initialScale));
    this.scale = this.initialScale;
    this.targetFrameMs = Math.max(8, targetFrameMs);
    this.slowFramesToReduce = Math.max(1, Math.floor(slowFramesToReduce));
    this.fastFramesToIncrease = Math.max(1, Math.floor(fastFramesToIncrease));
    this.reduceBy = Math.max(0.01, reduceBy);
    this.increaseBy = Math.max(0.005, increaseBy);
    this.slowFactor = Math.max(1.01, slowFactor);
    this.fastFactor = Math.min(0.99, Math.max(0.5, fastFactor));
    this.smoothing = Math.min(1, Math.max(0.01, smoothing));
    this.resetCounters();
  }

  resetCounters() {
    this.averageFrameMs = null;
    this.sampleCount = 0;
    this.slowFrames = 0;
    this.headroomFrames = 0;
    this.adjustments = 0;
  }

  reset() {
    this.scale = this.initialScale;
    this.resetCounters();
  }

  sample(frameMs) {
    // Ignore tab-resume spikes, hidden-tab throttling and invalid measurements.
    if (!Number.isFinite(frameMs) || frameMs <= 0 || frameMs > 250) return false;
    const bounded = Math.min(frameMs, 100);
    this.sampleCount += 1;
    this.averageFrameMs = this.averageFrameMs === null
      ? bounded
      : this.averageFrameMs + (bounded - this.averageFrameMs) * this.smoothing;
    // Let shader compilation and the first few frames settle before tuning.
    if (this.sampleCount < 15) return false;
    if (this.averageFrameMs > this.targetFrameMs * this.slowFactor) {
      this.slowFrames += 1;
      this.headroomFrames = 0;
    } else if (this.averageFrameMs < this.targetFrameMs * this.fastFactor) {
      this.headroomFrames += 1;
      this.slowFrames = 0;
    } else {
      this.slowFrames = 0;
      this.headroomFrames = 0;
    }
    if (this.slowFrames >= this.slowFramesToReduce) {
      const next = Math.max(this.minScale, this.scale - this.reduceBy);
      this.slowFrames = 0;
      if (next < this.scale) {
        this.scale = Number(next.toFixed(3));
        this.adjustments += 1;
        return true;
      }
    }
    if (this.headroomFrames >= this.fastFramesToIncrease) {
      const next = Math.min(this.maxScale, this.scale + this.increaseBy);
      this.headroomFrames = 0;
      if (next > this.scale) {
        this.scale = Number(next.toFixed(3));
        this.adjustments += 1;
        return true;
      }
    }
    return false;
  }

  diagnostics() {
    return {
      scale: this.scale,
      averageFrameMs: this.averageFrameMs === null ? null : Number(this.averageFrameMs.toFixed(2)),
      samples: this.sampleCount,
      adjustments: this.adjustments,
      minimumScale: this.minScale,
      maximumScale: this.maxScale,
      targetFrameMs: Number(this.targetFrameMs.toFixed(2)),
    };
  }
}
