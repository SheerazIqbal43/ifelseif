export interface CExample {
  title: string;
  code: string;
}

export interface CVariable {
  name: string;
  value: number;
}

export interface ConditionalBlock {
  id: number;
  type: 'if' | 'else if' | 'else';
  condition: string | null;
  body: string;
}

export interface ParsedCCode {
  variables: CVariable[];
  structure: ConditionalBlock[];
}

export interface AnimationState {
  evaluatingNodeId: number | null;
  evaluationResult: boolean | null;
  executedNodeId: number | null;
  path: number[];
}

export type AnimationStatus = 'idle' | 'running' | 'finished';

export type AnimationStep =
  | { type: 'EVALUATE_START'; nodeId: number; condition: string; explanation: string }
  | { type: 'EVALUATE_END'; nodeId: number; result: boolean; explanation: string }
  | { type: 'EXECUTE'; nodeId: number; body: string; explanation: string }
  | { type: 'END'; explanation: string };
