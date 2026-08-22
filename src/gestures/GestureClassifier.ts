import { NormalizedLandmark } from '@mediapipe/tasks-vision';

export type GestureType = 'NONE' | 'FIST' | 'OPEN_PALM' | 'FIREBALL';

export interface GestureClassification {
  gesture: GestureType;
  confidence: number;
  isStable: boolean;
  holdDurationMs: number;
  fingerStates: {
    thumb: boolean;
    index: boolean;
    middle: boolean;
    ring: boolean;
    pinky: boolean;
  };
}

export class GestureClassifier {
  private history: GestureType[] = [];
  private historySize: number = 5;
  private currentStableGesture: GestureType = 'NONE';
  private gestureStartTime: number = 0;
  private minHoldTimeMs: number = 100; // Require 100ms stability to prevent accidental frames

  public classify(landmarks: NormalizedLandmark[] | null): GestureClassification {
    if (!landmarks || landmarks.length < 21) {
      this.history.push('NONE');
      if (this.history.length > this.historySize) this.history.shift();
      return {
        gesture: 'NONE',
        confidence: 0,
        isStable: false,
        holdDurationMs: 0,
        fingerStates: { thumb: false, index: false, middle: false, ring: false, pinky: false }
      };
    }

    const wrist = landmarks[0];

    // Helper: Euclidean distance in 2D/3D
    const dist = (p1: NormalizedLandmark, p2: NormalizedLandmark) => {
      const dx = p1.x - p2.x;
      const dy = p1.y - p2.y;
      const dz = (p1.z || 0) - (p2.z || 0);
      return Math.sqrt(dx * dx + dy * dy + dz * dz);
    };

    // Finger Extension Checks
    // Index: 8 (tip), 6 (pip), 5 (mcp)
    const indexDistTip = dist(landmarks[8], wrist);
    const indexDistPip = dist(landmarks[6], wrist);
    const isIndexExtended = indexDistTip > indexDistPip * 1.15;

    // Middle: 12 (tip), 10 (pip), 9 (mcp)
    const middleDistTip = dist(landmarks[12], wrist);
    const middleDistPip = dist(landmarks[10], wrist);
    const isMiddleExtended = middleDistTip > middleDistPip * 1.15;

    // Ring: 16 (tip), 14 (pip), 13 (mcp)
    const ringDistTip = dist(landmarks[16], wrist);
    const ringDistPip = dist(landmarks[14], wrist);
    const isRingExtended = ringDistTip > ringDistPip * 1.15;

    // Pinky: 20 (tip), 18 (pip), 17 (mcp)
    const pinkyDistTip = dist(landmarks[20], wrist);
    const pinkyDistPip = dist(landmarks[18], wrist);
    const isPinkyExtended = pinkyDistTip > pinkyDistPip * 1.15;

    // Thumb: 4 (tip), 2 (mcp), 17 (pinky mcp)
    const thumbDistTip = dist(landmarks[4], landmarks[17]);
    const thumbDistMcp = dist(landmarks[2], landmarks[17]);
    const isThumbExtended = thumbDistTip > thumbDistMcp * 1.15;

    const fingerStates = {
      thumb: isThumbExtended,
      index: isIndexExtended,
      middle: isMiddleExtended,
      ring: isRingExtended,
      pinky: isPinkyExtended
    };

    let rawGesture: GestureType = 'NONE';
    let rawConfidence = 0;

    // 1. FIST: All 4 main fingers curled tightly into palm
    if (!isIndexExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
      rawGesture = 'FIST';
      // Calculate tightness confidence
      const avgCurl = ((indexDistPip - indexDistTip) + (middleDistPip - middleDistTip)) / 2;
      rawConfidence = Math.min(0.98, Math.max(0.85, 0.85 + avgCurl * 2));
    }
    // 2. OPEN PALM: All fingers extended outward
    else if (isIndexExtended && isMiddleExtended && isRingExtended && isPinkyExtended && isThumbExtended) {
      rawGesture = 'OPEN_PALM';
      rawConfidence = 0.95;
    }
    // 3. FIREBALL: Finger Gun / Point (Index extended, Middle/Ring/Pinky curled)
    else if (isIndexExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
      rawGesture = 'FIREBALL';
      rawConfidence = 0.94;
    }
    // Variant: Index + Middle extended (Plasma V-blast), Ring + Pinky curled
    else if (isIndexExtended && isMiddleExtended && !isRingExtended && !isPinkyExtended) {
      rawGesture = 'FIREBALL';
      rawConfidence = 0.91;
    }
    else {
      rawGesture = 'NONE';
      rawConfidence = 0.3;
    }

    // Temporal Smoothing
    this.history.push(rawGesture);
    if (this.history.length > this.historySize) {
      this.history.shift();
    }

    // Determine majority gesture in recent window
    const counts: Record<GestureType, number> = { NONE: 0, FIST: 0, OPEN_PALM: 0, FIREBALL: 0 };
    for (const g of this.history) {
      counts[g]++;
    }

    let dominantGesture: GestureType = 'NONE';
    let maxCount = 0;
    for (const [g, count] of Object.entries(counts)) {
      if (count > maxCount) {
        maxCount = count;
        dominantGesture = g as GestureType;
      }
    }

    const now = performance.now();
    if (dominantGesture !== this.currentStableGesture) {
      this.currentStableGesture = dominantGesture;
      this.gestureStartTime = now;
    }

    const holdDurationMs = now - this.gestureStartTime;
    const isStable = maxCount >= 3 && holdDurationMs >= this.minHoldTimeMs && dominantGesture !== 'NONE';

    return {
      gesture: dominantGesture,
      confidence: Math.round((rawConfidence * (maxCount / this.history.length)) * 100),
      isStable,
      holdDurationMs,
      fingerStates
    };
  }
}
