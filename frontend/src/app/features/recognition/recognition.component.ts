import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideCamera as Camera, LucideCameraOff as CameraOff, LucideCheck as Check, LucideCopy as Copy, LucideDelete as Delete, LucideEye as Eye, LucideEyeOff as EyeOff, LucideDynamicIcon, LucideRotateCcw as RotateCcw, LucideShield as Shield, LucideSpace as Space, LucideSparkles as Sparkles, LucideTrash2 as Trash2, LucideVolume2 as Volume2, LucideX as X } from '@lucide/angular';
import { RecognitionEngineService } from '../../core/services/recognition-engine.service';
import { SpeechSynthesisService } from '../../core/services/speech-synthesis.service';
import { AssistantApiService } from '../../core/services/assistant-api.service';
import { AssistantRefineResponse } from '../../core/models/ai.models';

@Component({
  selector: 'expresa-recognition',
  standalone: true,
  imports: [CommonModule, LucideDynamicIcon],
  templateUrl: './recognition.component.html'
})
export class RecognitionComponent implements AfterViewInit, OnDestroy {
  @ViewChild('cameraCanvas') cameraCanvasRef?: ElementRef<HTMLCanvasElement>;

  readonly engine = inject(RecognitionEngineService);
  readonly tts = inject(SpeechSynthesisService);
  readonly assistant = inject(AssistantApiService);

  readonly review = signal<string | null>(null);
  readonly copied = signal<boolean>(false);
  readonly suggestion = signal<AssistantRefineResponse | null>(null);

  readonly accumulatedText = computed(() => this.engine.getAccumulatedText());

  readonly stateLabel = computed(() => {
    const map: Record<string, string> = {
      'model-loading': 'Modelo cargando',
      'camera-off': 'Cámara desactivada',
      'permission-denied': 'Permiso denegado',
      'camera-unavailable': 'Cámara no disponible',
      'waiting-hands': 'Esperando manos',
      analyzing: 'Analizando secuencia',
      'candidate-sign': 'Seña candidata',
      'confirmed-sign': 'Seña confirmada',
      'insufficient-prediction': 'Predicción insuficiente',
      'recoverable-error': 'Error recuperable'
    };
    return map[this.engine.visualState()] ?? 'Listo';
  });

  readonly icons = {
    camera: Camera,
    cameraOff: CameraOff,
    eye: Eye,
    eyeOff: EyeOff,
    copy: Copy,
    check: Check,
    delete: Delete,
    trash: Trash2,
    space: Space,
    volume: Volume2,
    sparkles: Sparkles,
    shield: Shield,
    repeat: RotateCcw,
    close: X
  };

  ngAfterViewInit(): void {
    this.engine.attachCanvas(this.cameraCanvasRef?.nativeElement ?? null);
  }

  ngOnDestroy(): void {
    this.engine.stop();
    this.engine.attachCanvas(null);
    this.tts.stop();
  }

  async onStartCamera(): Promise<void> {
    await this.engine.start();
  }

  onStopCamera(): void {
    this.engine.stop();
  }

  async onCameraChange(event: Event): Promise<void> {
    const target = event.target as HTMLSelectElement;
    await this.engine.switchCamera(target.value);
  }

  async onCopyText(): Promise<void> {
    const text = this.accumulatedText();
    if (!text || typeof navigator === 'undefined' || !navigator.clipboard) return;
    await navigator.clipboard.writeText(text);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1800);
  }

  onSpeakText(): void {
    const text = this.accumulatedText();
    if (text) {
      this.tts.speak(text);
    }
  }

  async onRequestRefinement(): Promise<void> {
    const text = this.review();
    if (!text) return;
    this.review.set(null);
    const res = await this.assistant.refineText(text);
    this.suggestion.set(res);
  }

  onAcceptSuggestion(): void {
    const current = this.suggestion();
    if (current && current.originalText === this.accumulatedText()) {
      this.engine.replaceAccumulatedText(current.suggestedText);
    }
    this.suggestion.set(null);
  }

  onDiscardSuggestion(): void {
    this.suggestion.set(null);
  }
}
