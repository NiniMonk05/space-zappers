import { useEffect, useRef } from 'react';
import type { GameState } from '@/lib/gameEngine';
import { getAlienColors } from '@/lib/gameEngine';

const WIDTH = 800;
const HEIGHT = 600;

interface GameCanvasProps {
  gameState: GameState;
  playerFlashing?: boolean;
  /** Device pixels per game pixel (on-screen scale x devicePixelRatio), so the canvas is drawn sharp at its real size. */
  resolution?: number;
}

/**
 * Draws in game coordinates (800x600) onto a canvas `res` times larger. Every rectangle is
 * snapped to whole device pixels: at a fractional scale, unsnapped neighbours would leave
 * faint seams between the pixels of the pixel art.
 */
interface Painter {
  ctx: CanvasRenderingContext2D;
  res: number;
  rect(x: number, y: number, w: number, h: number): void;
}

function painterFor(ctx: CanvasRenderingContext2D, res: number): Painter {
  return {
    ctx,
    res,
    rect(x, y, w, h) {
      const x0 = Math.round(x * res);
      const y0 = Math.round(y * res);
      ctx.fillRect(x0, y0, Math.round((x + w) * res) - x0, Math.round((y + h) * res) - y0);
    },
  };
}

export function GameCanvas({ gameState, playerFlashing = false, resolution = 1 }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const res = Math.max(1, resolution);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const p = painterFor(ctx, res);

    // Clear canvas
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Get colors for current level
    const colors = getAlienColors(gameState.level);

    // Draw shields (flat bottom, solid, symmetrical)
    for (const shield of gameState.shields) {
      if (shield.isAlive) {
        drawShield(p, shield.x, shield.y, shield.width, shield.height, shield.damageMap);
      }
    }

    // Draw UFO if present
    if (gameState.bonusUFO) {
      drawUFO(p, gameState.bonusUFO.x, gameState.bonusUFO.y, gameState.bonusUFO.points, gameState.bonusUFO.color);
    }

    // Draw invaders with level-based colors
    for (const invader of gameState.invaders) {
      if (invader.isAlive) {
        drawInvader(p, invader, gameState.animationFrame, colors);
      }
    }

    // Draw player (Bitcoin orange tank, flashing red when hit)
    if (gameState.player.isAlive) {
      drawPlayer(p, gameState.player.x, gameState.player.y, playerFlashing);
    }

    // Draw bullets
    for (const bullet of gameState.bullets) {
      if (bullet.direction === 'up') {
        // Player bullet - lightning zap shape
        drawZapBullet(p, bullet.x, bullet.y, bullet.height);
      } else {
        // Enemy bomb
        ctx.fillStyle = '#ff00ff';
        p.rect(bullet.x, bullet.y, bullet.width, bullet.height);
      }
    }
  }, [gameState, playerFlashing, res]);

  return (
    <canvas
      ref={canvasRef}
      width={Math.round(WIDTH * res)}
      height={Math.round(HEIGHT * res)}
      className="border-4 border-green-500 rounded-lg shadow-[0_0_30px_rgba(0,255,0,0.3)]"
      style={{ width: WIDTH, height: HEIGHT, imageRendering: 'pixelated', boxSizing: 'content-box' }}
    />
  );
}

// Draw player tank - Bitcoin orange color, solid fill (flashes red when hit)
function drawPlayer(p: Painter, x: number, y: number, flashing: boolean = false) {
  // Alternate between red and white when flashing
  p.ctx.fillStyle = flashing ? (Date.now() % 200 < 100 ? '#ff0000' : '#ffffff') : '#f7931a';

  // Draw solid tank shape - cannon on top, wide base
  // Cannon barrel
  p.rect(x + 20, y, 8, 8);
  // Cannon body
  p.rect(x + 8, y + 8, 32, 8);
  // Tank base
  p.rect(x, y + 16, 48, 8);
}

// Draw tank shape for lives display
export function drawTankIcon(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number = 1) {
  const p = painterFor(ctx, 1);
  ctx.fillStyle = '#f7931a'; // Bitcoin orange

  const pixels = [
    '    ██    ',
    '    ██    ',
    '  ██████  ',
    '██████████',
    '██████████',
  ];

  drawPixelArt(p, x, y, pixels, scale);
}

function drawInvader(
  p: Painter,
  invader: { x: number; y: number; type: string },
  frame: number,
  colors: { squid: string; crab: string; octopus: string }
) {
  let pixels: string[];
  const color = invader.type === 'squid' ? colors.squid :
                invader.type === 'crab' ? colors.crab :
                colors.octopus;

  p.ctx.fillStyle = color;

  if (invader.type === 'squid') {
    // Top row invader (squid)
    if (frame === 0) {
      pixels = [
        '    ████████    ',
        '  ████████████  ',
        '████████████████',
        '████  ████  ████',
        '████████████████',
        '  ██  ████  ██  ',
        '██  ██    ██  ██',
      ];
    } else {
      pixels = [
        '    ████████    ',
        '  ████████████  ',
        '████████████████',
        '████  ████  ████',
        '████████████████',
        '    ██    ██    ',
        '  ██        ██  ',
      ];
    }
  } else if (invader.type === 'crab') {
    // Middle rows invader (crab)
    if (frame === 0) {
      pixels = [
        '  ██      ██  ',
        '    ██  ██    ',
        '  ██████████  ',
        '████  ██  ████',
        '██████████████',
        '██  ██████  ██',
        '██          ██',
      ];
    } else {
      pixels = [
        '  ██      ██  ',
        '██  ██  ██  ██',
        '██████████████',
        '████  ██  ████',
        '  ██████████  ',
        '    ██  ██    ',
        '  ██      ██  ',
      ];
    }
  } else {
    // Bottom rows invader (octopus)
    if (frame === 0) {
      pixels = [
        '    ████████    ',
        '  ████████████  ',
        '████████████████',
        '████  ████  ████',
        '████████████████',
        '    ██    ██    ',
        '  ██  ████  ██  ',
      ];
    } else {
      pixels = [
        '    ████████    ',
        '  ████████████  ',
        '████████████████',
        '████  ████  ████',
        '████████████████',
        '  ██  ████  ██  ',
        '██          ██  ',
      ];
    }
  }

  drawPixelArt(p, invader.x, invader.y, pixels, 2);
}

// Draw UFO with different shapes based on point value
function drawUFO(p: Painter, x: number, y: number, points: number, color: string) {
  const { ctx } = p;
  ctx.fillStyle = color;

  // Different symmetrical shapes for each UFO type
  let pixels: string[];

  switch (points) {
    case 50:
      // Cyan - Classic saucer
      pixels = [
        '      ████████      ',
        '    ████████████    ',
        '  ██████████████████',
        '████████████████████',
        '██  ██  ██  ██  ██  ',
        '    ██      ██      ',
      ];
      break;
    case 100:
      // Magenta - Tall dome saucer
      pixels = [
        '        ████        ',
        '      ████████      ',
        '      ████████      ',
        '  ██████████████████',
        '████████████████████',
        '  ██  ██████  ██  ',
      ];
      break;
    case 150:
      // Yellow - Wide flat saucer
      pixels = [
        '    ████████████    ',
        '████████████████████',
        '██████████████████████',
        '████████████████████',
        '  ██    ████    ██  ',
      ];
      break;
    case 300:
      // Red - Double-decker saucer
      pixels = [
        '      ████████      ',
        '    ████████████    ',
        '████████████████████',
        '    ████████████    ',
        '████████████████████',
        '  ██  ██  ██  ██  ',
      ];
      break;
    case 500:
    default:
      // White - Large mothership (end of level)
      pixels = [
        '      ██████████      ',
        '    ██████████████    ',
        '  ██████████████████  ',
        '██████████████████████',
        '████████████████████████',
        '██████████████████████',
        '  ██  ██    ██  ██  ',
      ];
      break;
  }

  drawPixelArt(p, x, y, pixels, 2.4);

  // Draw points indicator - color matches UFO
  ctx.fillStyle = color;
  ctx.font = `bold ${18 * p.res}px monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(`${points}`, (x + 24) * p.res, (y - 10) * p.res);
}

// Draw shield - flat bottom, solid, symmetrical (pixel damage only)
function drawShield(
  p: Painter,
  x: number,
  y: number,
  width: number,
  height: number,
  damageMap: boolean[][]
) {
  p.ctx.fillStyle = '#00ff00'; // Solid green, no fading

  // Classic shield shape - flat bottom, solid, symmetrical with cutout for tank
  const shieldShape = [
    '    ████████████    ',
    '  ████████████████  ',
    '████████████████████',
    '████████████████████',
    '████████████████████',
    '████████████████████',
    '████████████████████',
    '████████████████████',
    '████████████████████',
    '████████████████████',
    '████████████████████',
    '██████        ██████',
    '████            ████',
    '████            ████',
    '████            ████',
  ];

  const pixelWidth = width / 20;
  const pixelHeight = height / 15;

  for (let row = 0; row < shieldShape.length; row++) {
    const line = shieldShape[row];
    for (let col = 0; col < line.length; col += 2) {
      const char = line.substring(col, col + 2);
      if (char === '██') {
        // Check if this pixel is damaged
        const mapX = Math.floor(col / 2);
        const mapY = row;
        if (damageMap[mapY] && damageMap[mapY][mapX]) {
          continue; // Skip damaged pixels
        }
        p.rect(x + (col / 2) * pixelWidth, y + row * pixelHeight, pixelWidth, pixelHeight);
      }
    }
  }
}

// Draw lightning zap bullet - similar size to enemy bombs
function drawZapBullet(p: Painter, x: number, y: number, height: number) {
  p.ctx.fillStyle = '#ffff00'; // Yellow zap

  // Draw a thick lightning bolt using pixel art style
  const w = 6;
  const h = height;

  // Top segment
  p.rect(x + w * 0.5, y, w * 0.5, h * 0.2);
  // Upper diagonal (going left)
  p.rect(x + w * 0.2, y + h * 0.2, w * 0.5, h * 0.2);
  // Middle bar
  p.rect(x, y + h * 0.4, w, h * 0.15);
  // Lower diagonal (going right)
  p.rect(x + w * 0.3, y + h * 0.55, w * 0.5, h * 0.2);
  // Bottom point
  p.rect(x + w * 0.4, y + h * 0.75, w * 0.3, h * 0.25);
}

function drawPixelArt(p: Painter, x: number, y: number, pixels: string[], scale: number = 1) {
  const pixelSize = 2 * scale;

  for (let row = 0; row < pixels.length; row++) {
    const line = pixels[row];
    for (let col = 0; col < line.length; col += 2) {
      const char = line.substring(col, col + 2);
      if (char === '██') {
        p.rect(x + (col / 2) * pixelSize, y + row * pixelSize, pixelSize, pixelSize);
      }
    }
  }
}
