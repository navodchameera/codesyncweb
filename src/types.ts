export interface User {
  uid: string;
  name: string;
  nick: string;
  color: string;
  cursorPos?: { line: number; ch: number } | null;
  isTyping?: boolean;
}

export interface Point {
  x: number;
  y: number;
}

export interface Stroke {
  pts: Point[];
  color: string;
}

export type Tool = 'text' | 'draw' | 'erase' | 'laser';
