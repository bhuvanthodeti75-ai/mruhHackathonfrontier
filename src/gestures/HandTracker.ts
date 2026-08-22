import { FilesetResolver, HandLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision';

export interface HandTrackingResult {
  hasHand: boolean;
  landmarks: NormalizedLandmark[] | null;
  worldLandmarks: NormalizedLandmark[] | null;
  handedness?: string;
}

export class HandTracker {
  private videoElement: HTMLVideoElement;
  private canvasElement: HTMLCanvasElement;
  private canvasCtx: CanvasRenderingContext2D | null;
  private handLandmarker: HandLandmarker | null = null;
  private isRunning: boolean = false;
  private lastVideoTime: number = -1;

  public onTrackingResult?: (result: HandTrackingResult) => void;
  public onStatusChange?: (status: string, isError: boolean) => void;

  constructor(videoElement: HTMLVideoElement, canvasElement: HTMLCanvasElement) {
    this.videoElement = videoElement;
    this.canvasElement = canvasElement;
    this.canvasCtx = this.canvasElement.getContext('2d');
  }

  public async initialize(): Promise<boolean> {
    try {
      this.updateStatus('INITIALIZING WEBCAM...', false);

      // 1. Request Webcam Permission
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user'
        },
        audio: false
      });

      this.videoElement.srcObject = stream;
      await new Promise<void>((resolve) => {
        this.videoElement.onloadedmetadata = () => {
          this.videoElement.play();
          resolve();
        };
      });

      this.updateStatus('LOADING MEDIAPIPE VISION MODEL...', false);

      // 2. Load MediaPipe Hand Landmarker Vision Tasks
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
      );

      this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.55,
        minTrackingConfidence: 0.55
      });

      this.updateStatus('HAND TRACKING READY', false);
      this.isRunning = true;
      this.startLoop();
      return true;
    } catch (err: unknown) {
      console.error('[HandTracker] Initialization error:', err);
      const errorMsg = err instanceof Error ? err.message : 'CAMERA NOT AVAILABLE';
      this.updateStatus(`CAMERA ERROR: ${errorMsg}`, true);
      return false;
    }
  }

  private updateStatus(msg: string, isError: boolean) {
    if (this.onStatusChange) {
      this.onStatusChange(msg, isError);
    }
  }

  private startLoop() {
    const loop = () => {
      if (!this.isRunning) return;

      if (this.videoElement.currentTime !== this.lastVideoTime && this.handLandmarker) {
        this.lastVideoTime = this.videoElement.currentTime;
        const startTimeMs = performance.now();

        try {
          const results = this.handLandmarker.detectForVideo(this.videoElement, startTimeMs);
          this.renderLandmarks(results.landmarks ? results.landmarks[0] : null);

          if (this.onTrackingResult) {
            if (results.landmarks && results.landmarks.length > 0) {
              this.onTrackingResult({
                hasHand: true,
                landmarks: results.landmarks[0],
                worldLandmarks: results.worldLandmarks ? results.worldLandmarks[0] : null,
                handedness: results.handednesses && results.handednesses[0] ? results.handednesses[0][0].displayName : undefined
              });
            } else {
              this.onTrackingResult({
                hasHand: false,
                landmarks: null,
                worldLandmarks: null
              });
            }
          }
        } catch {
          // Frame drop safe
        }
      }

      requestAnimationFrame(loop);
    };

    requestAnimationFrame(loop);
  }

  private renderLandmarks(landmarks: NormalizedLandmark[] | null) {
    if (!this.canvasCtx) return;

    const w = this.canvasElement.width;
    const h = this.canvasElement.height;
    this.canvasCtx.clearRect(0, 0, w, h);

    if (!landmarks || landmarks.length === 0) return;

    // Connections between 21 hand landmarks
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
      [0, 5], [5, 6], [6, 7], [7, 8],       // Index
      [5, 9], [9, 10], [10, 11], [11, 12],  // Middle
      [9, 13], [13, 14], [14, 15], [15, 16],// Ring
      [13, 17], [17, 18], [18, 19], [19, 20],// Pinky
      [0, 17]                               // Palm base
    ];

    // Draw skeletal lines
    this.canvasCtx.strokeStyle = '#00ffcc';
    this.canvasCtx.lineWidth = 2.5;
    for (const [start, end] of connections) {
      const p1 = landmarks[start];
      const p2 = landmarks[end];
      this.canvasCtx.beginPath();
      this.canvasCtx.moveTo(p1.x * w, p1.y * h);
      this.canvasCtx.lineTo(p2.x * w, p2.y * h);
      this.canvasCtx.stroke();
    }

    // Draw landmark points
    this.canvasCtx.fillStyle = '#ff0055';
    for (let i = 0; i < landmarks.length; i++) {
      const p = landmarks[i];
      this.canvasCtx.beginPath();
      // Highlight fingertips
      const isTip = [4, 8, 12, 16, 20].includes(i);
      this.canvasCtx.fillStyle = isTip ? '#ffffff' : '#00ffcc';
      this.canvasCtx.arc(p.x * w, p.y * h, isTip ? 4 : 2.5, 0, Math.PI * 2);
      this.canvasCtx.fill();
    }
  }

  public stop() {
    this.isRunning = false;
    if (this.videoElement.srcObject) {
      const tracks = (this.videoElement.srcObject as MediaStream).getTracks();
      tracks.forEach(t => t.stop());
    }
  }
}
