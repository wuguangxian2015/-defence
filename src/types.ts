export enum GameState {
  START = 'START',
  PLAYING = 'PLAYING',
  WON = 'WON',
  LOST = 'LOST'
}

export interface Point {
  x: number;
  y: number;
}

export interface Missile {
  id: string;
  start: Point;
  current: Point;
  target: Point;
  speed: number;
  progress: number; // 0 to 1
}

export interface Rocket {
  id: string;
  start: Point;
  current: Point;
  target: Point;
  speed: number;
  progress: number;
}

export interface Explosion {
  id: string;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  growthRate: number;
  isShrinking: boolean;
}

export interface City {
  id: string;
  x: number;
  isDestroyed: boolean;
}

export interface Battery {
  id: string;
  x: number;
  missiles: number;
  maxMissiles: number;
  isDestroyed: boolean;
}

export type Language = 'en' | 'zh';
