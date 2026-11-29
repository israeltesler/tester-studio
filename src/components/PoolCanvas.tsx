"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { gameConfig } from "@/config/game";
import type { CueStats } from "@/config/catalog";
import { cueStatsFromSlug } from "@/config/catalog";
import {
  allStopped,
  canPlaceCue,
  createRack,
  createShotLog,
  DeterministicPhysics,
  POCKETS,
  shootCue,
  type Ball,
  type ShotLog,
  type Vec2,
} from "@/game/physics";
import type { ShotReport } from "@/game/rules";

export type PoolCanvasHandle = {
  shoot: (power: number) => void;
  enableBallInHand: (breakPlacement?: boolean) => void;
  getBalls: () => Ball[];
  getShotLogs: () => ShotLog[];
};

type TableTheme = { feltColor: number; railAccent: number };

type Props = {
  tableLabel: string;
  power: number;
  cueStats?: CueStats;
  tableTheme?: TableTheme;
  selectedPocket: number | null;
  locked: boolean;
  onAim: (ready: boolean) => void;
  onShotStart: (balls: Ball[]) => void;
  onShotEnd: (report: ShotReport, balls: Ball[]) => void;
  onCuePlaced: () => void;
};

const colors: Record<number, number> = {
  1: 0xe7bd38, 2: 0x3160b6, 3: 0xb64032, 4: 0x6d3d9f, 5: 0xd56f2e, 6: 0x2d865c, 7: 0x712e32,
  8: 0x161616, 9: 0xe7bd38, 10: 0x3160b6, 11: 0xb64032, 12: 0x6d3d9f, 13: 0xd56f2e, 14: 0x2d865c, 15: 0x712e32,
};

export const PoolCanvas = forwardRef<PoolCanvasHandle, Props>(function PoolCanvas(props, ref) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    balls: Ball[];
    aim: Vec2;
    aimed: boolean;
    placement: boolean;
    breakPlacement: boolean;
    shotLogs: ShotLog[];
    fire: (power: number) => void;
  } | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  useImperativeHandle(ref, () => ({
    shoot: (power) => sceneRef.current?.fire(power),
    enableBallInHand: (breakPlacement = false) => {
      if (!sceneRef.current) return;
      const cue = sceneRef.current.balls.find((ball) => ball.id === 0);
      if (cue) {
        cue.potted = false;
        cue.velocity = { x: 0, y: 0 };
      }
      sceneRef.current.placement = true;
      sceneRef.current.breakPlacement = breakPlacement;
    },
    getBalls: () => sceneRef.current?.balls.map((ball) => ({ ...ball, position: { ...ball.position }, velocity: { ...ball.velocity } })) ?? [],
    getShotLogs: () => sceneRef.current?.shotLogs.map((log) => ({
      ...log,
      direction: { ...log.direction },
      initialBalls: log.initialBalls.map((ball) => ({ ...ball, position: { ...ball.position }, velocity: { ...ball.velocity } })),
    })) ?? [],
  }), []);

  useEffect(() => {
    let game: import("phaser").Game | null = null;
    let cancelled = false;

    void import("phaser").then((PhaserModule) => {
      if (cancelled || !hostRef.current) return;
      const Phaser = PhaserModule.default;
      class PoolScene extends Phaser.Scene {
        balls = createRack();
        physicsEngine = new DeterministicPhysics();
        graphics!: import("phaser").GameObjects.Graphics;
        aim: Vec2 = { x: 1, y: 0 };
        aimed = false;
        placement = true;
        breakPlacement = true;
        shotActive = false;
        shotLogs: ShotLog[] = [];
        report: ShotReport = { firstContact: null, potted: [], pocketByBall: {}, railAfterContact: false, railBallsAfterContact: [], scratch: false };
        elapsed = 0;

        create() {
          this.graphics = this.add.graphics();
          sceneRef.current = this;
          this.input.on("pointermove", (pointer: import("phaser").Input.Pointer) => this.handlePointer(pointer, false));
          this.input.on("pointerdown", (pointer: import("phaser").Input.Pointer) => this.handlePointer(pointer, true));
        }

        handlePointer(pointer: import("phaser").Input.Pointer, pressed: boolean) {
          const x = pointer.x * (gameConfig.table.width / this.scale.width);
          const y = pointer.y * (gameConfig.table.height / this.scale.height);
          const cue = this.balls[0];
          if (this.placement) {
            if (pressed && canPlaceCue(this.balls, { x, y }, this.breakPlacement)) {
              cue.position = { x, y };
              cue.potted = false;
              this.placement = false;
              propsRef.current.onCuePlaced();
            }
            return;
          }
          if (propsRef.current.locked || this.shotActive || (!pressed && !pointer.isDown)) return;
          const dx = x - cue.position.x;
          const dy = y - cue.position.y;
          if (Math.hypot(dx, dy) > 20) {
            this.aim = { x: dx, y: dy };
            this.aimed = true;
            propsRef.current.onAim(true);
          }
        }

        fire(power: number) {
          if (!this.aimed || this.shotActive || this.placement || propsRef.current.locked) return;
          this.report = { firstContact: null, potted: [], pocketByBall: {}, railAfterContact: false, railBallsAfterContact: [], scratch: false };
          this.shotActive = true;
          this.elapsed = 0;
          this.shotLogs.push(createShotLog(this.balls, this.aim, power));
          propsRef.current.onShotStart(this.balls.map((ball) => ({ ...ball, position: { ...ball.position }, velocity: { ...ball.velocity } })));
          const stats = propsRef.current.cueStats ?? cueStatsFromSlug("starter-gild");
          shootCue(this.balls, this.aim, power, stats.powerMaxMultiplier);
          this.aimed = false;
          propsRef.current.onAim(false);
        }

        update(_: number, delta: number) {
          if (this.shotActive) {
            this.elapsed += delta;
            const events = this.physicsEngine.advance(this.balls, delta / 1000);
            for (const [a, b] of events.collisions) {
              if (this.report.firstContact === null && (a === 0 || b === 0)) this.report.firstContact = a === 0 ? b : a;
            }
            if (this.report.firstContact !== null && events.rails.length) {
              this.report.railAfterContact = true;
              this.report.railBallsAfterContact?.push(...events.rails);
            }
            for (const id of events.potted) {
              this.report.potted.push(id);
              if (id === 0) this.report.scratch = true;
              const ball = this.balls.find((candidate) => candidate.id === id);
              if (ball) {
                const pocket = POCKETS.reduce((best, point, index) => {
                  const d = Math.hypot(point.x - ball.position.x, point.y - ball.position.y);
                  return d < best.distance ? { index, distance: d } : best;
                }, { index: 0, distance: Number.POSITIVE_INFINITY }).index;
                this.report.pocketByBall[id] = pocket;
              }
            }
            if (this.elapsed > 150 && allStopped(this.balls)) {
              this.shotActive = false;
              propsRef.current.onShotEnd(this.report, this.balls.map((ball) => ({ ...ball, position: { ...ball.position }, velocity: { ...ball.velocity } })));
            }
          }
          this.draw();
        }

        draw() {
          const g = this.graphics;
          const theme = propsRef.current.tableTheme ?? { feltColor: 0x0b493e, railAccent: 0xcaa94e };
          const aimLength = (propsRef.current.cueStats ?? cueStatsFromSlug("starter-gild")).aimLineLength;
          g.clear();
          g.fillStyle(0x17130d).fillRoundedRect(0, 0, 900, 500, 35);
          g.lineStyle(5, theme.railAccent, 0.75).strokeRoundedRect(12, 12, 876, 476, 29);
          g.fillStyle(0x322314).fillRoundedRect(25, 25, 850, 450, 24);
          g.fillStyle(theme.feltColor).fillRoundedRect(43, 43, 814, 414, 14);
          g.lineStyle(2, theme.feltColor + 0x1a1a1a, 0.35);
          g.lineBetween(225, 44, 225, 456);
          for (const pocket of POCKETS) g.fillStyle(0x050505).fillCircle(pocket.x, pocket.y, 25);
          if (propsRef.current.selectedPocket !== null) {
            const pocket = POCKETS[propsRef.current.selectedPocket];
            g.lineStyle(5, 0xf2d777, 0.95).strokeCircle(pocket.x, pocket.y, 31);
            g.lineStyle(10, 0xf2d777, 0.18).strokeCircle(pocket.x, pocket.y, 37);
          }

          for (const ball of this.balls) {
            if (ball.potted) continue;
            const { x, y } = ball.position;
            if (ball.kind === "cue") {
              g.fillStyle(0xf4efe3).fillCircle(x, y, 12);
            } else if (ball.kind === "stripe") {
              g.fillStyle(0xf4efe3).fillCircle(x, y, 12);
              g.fillStyle(colors[ball.id]).fillRect(x - 11, y - 5, 22, 10);
            } else {
              g.fillStyle(colors[ball.id]).fillCircle(x, y, 12);
            }
            g.lineStyle(1, 0xffffff, 0.35).strokeCircle(x, y, 12);
          }

          if (this.aimed && !this.shotActive && !this.placement && !propsRef.current.locked) {
            const cue = this.balls[0];
            const magnitude = Math.hypot(this.aim.x, this.aim.y) || 1;
            const nx = this.aim.x / magnitude;
            const ny = this.aim.y / magnitude;
            g.lineStyle(2, 0xf2d777, 0.7).lineBetween(
              cue.position.x + nx * 16,
              cue.position.y + ny * 16,
              cue.position.x + nx * aimLength,
              cue.position.y + ny * aimLength,
            );
            const pull = 24 + propsRef.current.power * 42;
            g.lineStyle(7, 0xc89b48, 1).lineBetween(cue.position.x - nx * pull, cue.position.y - ny * pull, cue.position.x - nx * (pull + 156), cue.position.y - ny * (pull + 156));
          }
        }
      }

      game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: hostRef.current,
        width: gameConfig.table.width,
        height: gameConfig.table.height,
        transparent: true,
        render: { antialias: true },
        fps: { target: 60, forceSetTimeOut: false },
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
        scene: PoolScene,
        audio: { noAudio: true },
      });
    });

    return () => {
      cancelled = true;
      game?.destroy(true);
      sceneRef.current = null;
    };
  }, []);

  return <div ref={hostRef} className="pool-canvas" aria-label={props.tableLabel} />;
});
