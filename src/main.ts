import { GameApp } from './engine/game-app';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
const uiRoot = document.getElementById('ui-root') as HTMLElement | null;

if (!canvas || !uiRoot) {
  throw new Error('Willow & Whisk (PocketForge): missing #game-canvas or #ui-root element.');
}

const app = new GameApp(canvas, uiRoot);
app.start();

(window as unknown as Record<string, unknown>).__teaShop = app;
