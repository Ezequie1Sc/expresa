export type HandednessLabel = 'Left' | 'Right';

export interface HandLandmarkPoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface DetectedHand {
  readonly handedness: HandednessLabel;
  readonly landmarks: readonly HandLandmarkPoint[];
  readonly score: number;
}

export interface ModelMetadata {
  readonly name: string;
  readonly language: string;
  readonly architecture: string;
  readonly sequenceLength: number;
  readonly featuresPerFrame: number;
  readonly classes: readonly string[];
  readonly confidenceThreshold: number;
  readonly marginThreshold: number;
  readonly minimumHandFrames: number;
  readonly predictionInterval: number;
  readonly historySize: number;
  readonly minimumVotes: number;
  readonly epsilon: number;
}

export interface NormalizationData {
  readonly mean: readonly (readonly number[])[];
  readonly std: readonly (readonly number[])[];
}

export interface ValidationData {
  readonly inputs: readonly (readonly (readonly number[])[])[];
  readonly outputs: readonly (readonly number[])[];
}

export interface ValidationSampleResult {
  readonly sampleIndex: number;
  readonly expectedArgmax: number;
  readonly predictedArgmax: number;
  readonly maxAbsError: number;
  readonly passed: boolean;
}

export interface ModelValidationReport {
  readonly passed: boolean;
  readonly threshold: number;
  readonly overallMaxAbsError: number;
  readonly backend: TfBackendName;
  readonly samples: readonly ValidationSampleResult[];
  readonly executedAt: string;
}

export type TfBackendName = 'webgl' | 'wasm' | 'cpu' | 'unknown';

export type ModelStatus = 'idle' | 'loading' | 'ready' | 'error';

export type RecognitionVisualState =
  | 'model-loading'
  | 'camera-off'
  | 'permission-denied'
  | 'camera-unavailable'
  | 'waiting-hands'
  | 'analyzing'
  | 'candidate-sign'
  | 'confirmed-sign'
  | 'insufficient-prediction'
  | 'recoverable-error';

export interface PredictionCandidate {
  readonly label: string;
  readonly classIndex: number;
  readonly confidence: number;
  readonly secondConfidence: number;
  readonly margin: number;
  readonly probabilities: readonly number[];
  readonly accepted: boolean;
}

export interface ConfirmedSignEvent {
  readonly id: string;
  readonly label: string;
  readonly distance: number;
  readonly timestamp: number;
}

export interface CameraDeviceInfo {
  readonly deviceId: string;
  readonly label: string;
}

export type InputModality = 'sign' | 'voice' | 'text';
export type ParticipantRole = 'deaf' | 'hearing';

export interface ConversationMessage {
  readonly id: string;
  readonly participant: ParticipantRole;
  readonly modality: InputModality;
  readonly text: string;
  readonly timestamp: number;
}

export type DictionaryCategory = 'letter' | 'word';

export interface DictionaryEntry {
  readonly id: string;
  readonly label: string;
  readonly category: DictionaryCategory;
  readonly language: 'LSA';
  readonly availableInModel: boolean;
  readonly modelClassIndex: number;
  readonly description: string;
  readonly visualReferenceStatus: 'pending' | 'verified';
}

export type ThemePreference = 'light' | 'dark' | 'system';

export interface UserPreferences {
  readonly theme: ThemePreference;
  readonly privacyModeDefault: boolean;
  readonly reducedMotionOverride: boolean;
  readonly speechRate: number;
  readonly speechVolume: number;
  readonly preferredVoiceUri: string;
  readonly preferredCameraId: string;
}

export interface BackendCapabilities {
  readonly status: 'ok' | 'degraded';
  readonly geminiAvailable: boolean;
  readonly modelConfigured: boolean;
  readonly maxTextLength: number;
  readonly message: string;
}

export interface AssistantRefineResponse {
  readonly originalText: string;
  readonly suggestedText: string;
  readonly changed: boolean;
  readonly note: string;
  readonly providerAvailable: boolean;
}
