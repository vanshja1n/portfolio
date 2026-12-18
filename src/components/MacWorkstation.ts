import * as THREE from 'three';

export interface MacWorkstationOptions {
  paperColor?: number;
  inkColor?: number;
  fov?: number;
  sfx?: boolean;
}

type WorkstationMode = 'idle' | 'playing';
type GameStatus = 'ready' | 'running' | 'gameover' | 'won';
type KeycapId = 'left' | 'right' | 'a' | 'd' | 'space';
type SfxName = 'boot' | 'exit' | 'paddle' | 'wall' | 'brick' | 'miss' | 'win' | 'click';

interface OrbitState {
  theta: number;
  phi: number;
  radius: number;
}

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  row: number;
  alive: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

interface GameState {
  status: GameStatus;
  score: number;
  lives: number;
  paddleX: number;
  paddleW: number;
  paddleH: number;
  paddleY: number;
  ballX: number;
  ballY: number;
  ballVX: number;
  ballVY: number;
  ballR: number;
  bricks: Brick[];
  particles: Particle[];
  keys: {
    left: boolean;
    right: boolean;
  };
}

interface AddPartOptions {
  edgeAngle?: number;
  hull?: boolean;
  fineHull?: boolean;
}

/**
 * Interactive 3D 1984 Macintosh 128K workstation widget with pen-and-ink
 * stipple shading, orbit controls, retro Web Audio synth, and playable
 * 1-bit MacBreakout on the CRT.
 */
export class MacWorkstation {
  private readonly root: HTMLElement;
  private readonly mountEl: HTMLElement | null;
  private readonly statusEl: HTMLElement | null;
  private readonly playBtn: HTMLButtonElement | null;
  private readonly playLabelEl: HTMLElement | null;
  private readonly resetBtn: HTMLButtonElement | null;
  private readonly sfxBtn: HTMLButtonElement | null;

  private readonly options: Required<MacWorkstationOptions>;

  // Lifecycle & Runtime State
  private rafId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private audioCtx: AudioContext | null = null;
  private sfxEnabled: boolean;
  private mode: WorkstationMode = 'idle';
  private isDragging = false;
  private isHovered = false;
  private dragDistance = 0;
  private lastPointer = { x: 0, y: 0 };
  private screenHovered = false;
  private hoverUV = { x: 0.58, y: 0.44 };
  private elapsed = 0;
  private lastFrameTime = 0;
  private mounted = false;

  // Classic 3/4 Editorial Angle (azimuth ~32deg, elevation ~22deg)
  private baseRadius = 8.4;
  private readonly defaultOrbit: OrbitState;
  private readonly playOrbit: OrbitState;
  private targetOrbit: OrbitState;
  private currentOrbit: OrbitState;
  private readonly targetLookAt = new THREE.Vector3(0, 0, 0);
  private readonly currentLookAt = new THREE.Vector3(0, 0, 0);
  private readonly screenWorldCenter = new THREE.Vector3(0, 0.3, 0.5);

  // Three.js Scene References
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private workstationGroup: THREE.Group | null = null;
  private floatingRoot: THREE.Group | null = null;
  private crtScreenMesh: THREE.Mesh | null = null;
  private crtTexture: THREE.CanvasTexture | null = null;
  private shadowTexture: THREE.CanvasTexture | null = null;
  private boundingRadius = 1.65;
  private readonly keycapMap: Record<KeycapId, THREE.Mesh | null> = {
    left: null,
    right: null,
    a: null,
    d: null,
    space: null,
  };

  // Raycasting
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNDC = new THREE.Vector2();

  // 1-Bit CRT Canvas (512x384 Classic 4:3)
  private readonly crtWidth = 512;
  private readonly crtHeight = 384;
  private readonly crtCanvas: HTMLCanvasElement;
  private readonly crtCtx: CanvasRenderingContext2D | null;

  // Playable 1-Bit MacBreakout State
  private readonly game: GameState;

  constructor(rootElement: HTMLElement, options: MacWorkstationOptions = {}) {
    this.root = rootElement;
    this.mountEl = rootElement.querySelector<HTMLElement>('.js-mac-mount');
    this.statusEl = rootElement.querySelector<HTMLElement>('.js-mac-status');
    this.playBtn = rootElement.querySelector<HTMLButtonElement>('.js-mac-play');
    this.playLabelEl = rootElement.querySelector<HTMLElement>('.js-mac-play-label');
    this.resetBtn = rootElement.querySelector<HTMLButtonElement>('.js-mac-reset');
    this.sfxBtn = rootElement.querySelector<HTMLButtonElement>('.js-mac-sfx');

    this.options = {
      paperColor: options.paperColor ?? 0xF7F4EC,
      inkColor: options.inkColor ?? 0x181816,
      fov: options.fov ?? 24,
      sfx: options.sfx ?? true,
    };

    this.sfxEnabled = this.options.sfx;

    this.defaultOrbit = {
      theta: THREE.MathUtils.degToRad(32),
      phi: THREE.MathUtils.degToRad(68),
      radius: this.baseRadius,
    };
    this.playOrbit = {
      theta: 0.0,
      phi: Math.PI / 2 - 0.03,
      radius: 2.9,
    };
    this.targetOrbit = { ...this.defaultOrbit };
    this.currentOrbit = { ...this.defaultOrbit };

    this.crtCanvas = document.createElement('canvas');
    this.crtCanvas.width = this.crtWidth;
    this.crtCanvas.height = this.crtHeight;
    this.crtCtx = this.crtCanvas.getContext('2d');
    if (this.crtCtx) {
      this.crtCtx.imageSmoothingEnabled = false;
    }

    this.game = {
      status: 'ready',
      score: 0,
      lives: 3,
      paddleX: 256,
      paddleW: 86,
      paddleH: 10,
      paddleY: 348,
      ballX: 256,
      ballY: 334,
      ballVX: 3.2,
      ballVY: -3.6,
      ballR: 6,
      bricks: [],
      particles: [],
      keys: { left: false, right: false },
    };
  }

  /* ------------------------------------------------------------------------
     PUBLIC LIFECYCLE METHODS
     ------------------------------------------------------------------------ */
  public mount(): void {
    if (this.mounted || !this.mountEl) return;
    this.mounted = true;

    this._initScene();
    this._buildWorkstation();
    this._bindEvents();
    this._handleResize();
    if (this.playLabelEl) {
      this.playLabelEl.textContent = this._idlePlayLabel();
    }

    this.lastFrameTime = performance.now();
    this._renderCRT(0);
    if (this.crtTexture) {
      this.crtTexture.needsUpdate = true;
    }
    this.rafId = requestAnimationFrame(this._animate);
  }

  public destroy(): void {
    if (!this.mounted) return;
    this.mounted = false;

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    if (this.mountEl) {
      this.mountEl.removeEventListener('pointerdown', this._onPointerDown);
      this.mountEl.removeEventListener('pointermove', this._onPointerMove);
      this.mountEl.removeEventListener('pointerup', this._onPointerUp);
      this.mountEl.removeEventListener('pointerenter', this._onPointerEnter);
      this.mountEl.removeEventListener('pointerleave', this._onPointerLeave);
    }
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);

    if (this.playBtn) this.playBtn.removeEventListener('click', this._onPlayClick);
    if (this.resetBtn) this.resetBtn.removeEventListener('click', this._onResetClick);
    if (this.sfxBtn) this.sfxBtn.removeEventListener('click', this._onSfxClick);

    if (this.scene) {
      this.scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else if (obj.material) {
            obj.material.dispose();
          }
        }
      });
    }

    if (this.crtTexture) {
      this.crtTexture.dispose();
      this.crtTexture = null;
    }
    if (this.shadowTexture) {
      this.shadowTexture.dispose();
      this.shadowTexture = null;
    }

    if (this.renderer) {
      this.renderer.dispose();
      if (this.mountEl && this.renderer.domElement.parentNode === this.mountEl) {
        this.mountEl.removeChild(this.renderer.domElement);
      }
      this.renderer = null;
    }

    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }

    this.scene = null;
    this.camera = null;
    this.workstationGroup = null;
    this.floatingRoot = null;
    this.crtScreenMesh = null;
  }

  public resetView(): void {
    if (this.mode === 'playing') {
      this.exitGameMode();
      return;
    }
    this.targetOrbit = { ...this.defaultOrbit, radius: this.baseRadius };
    this.targetLookAt.set(0, 0, 0);
    this._playSfx('click');
    this._updateResetVisibility();
  }

  public enterGameMode(): void {
    if (this.mode === 'playing') return;
    this.mode = 'playing';
    this._startNewGame();
    this._playSfx('boot');
    this.targetOrbit = { ...this.playOrbit };
    this.targetLookAt.copy(this.screenWorldCenter);
    this.root.classList.add('mac-workstation--playing');
    this.root.classList.remove('mac-workstation--hover-screen');
    if (this.playLabelEl) this.playLabelEl.textContent = 'EXIT GAME';
    if (this.statusEl) this.statusEl.textContent = 'ARROWS / MOUSE';
    if (this.resetBtn) this.resetBtn.classList.remove('mac-workstation__ctrl-btn--hidden');
  }

  private _idlePlayLabel(): string {
    return window.matchMedia('(max-width: 768px)').matches
      ? 'TAP SCREEN TO PLAY'
      : 'CLICK SCREEN TO PLAY';
  }

  public exitGameMode(): void {
    if (this.mode !== 'playing') return;
    this.mode = 'idle';
    this._playSfx('exit');
    this.targetOrbit = { ...this.defaultOrbit, radius: this.baseRadius };
    this.targetLookAt.set(0, 0, 0);
    this.root.classList.remove('mac-workstation--playing');
    if (this.playLabelEl) this.playLabelEl.textContent = this._idlePlayLabel();
    if (this.statusEl) this.statusEl.textContent = 'DRAG TO ORBIT';
    this._updateResetVisibility();
  }

  public toggleSfx(): void {
    this.sfxEnabled = !this.sfxEnabled;
    if (this.sfxBtn) {
      this.sfxBtn.textContent = this.sfxEnabled ? '[ SFX: ON ]' : '[ SFX: OFF ]';
    }
    if (this.sfxEnabled) this._playSfx('click');
  }

  /* ------------------------------------------------------------------------
     THREE.JS SCENE & PEN-AND-INK STIPPLE SHADER
     ------------------------------------------------------------------------ */
  private _initScene(): void {
    if (!this.mountEl) return;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.options.paperColor);

    this.camera = new THREE.PerspectiveCamera(this.options.fov, 1, 0.1, 100);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.mountEl.appendChild(this.renderer.domElement);
  }

  private _createPenInkMaterial(bias = 0.0): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      uniforms: {
        uLightDir: { value: new THREE.Vector3(-0.6, 1.0, 0.75).normalize() },
        uPaper: { value: new THREE.Color(0xF7F4EC) },
        uMidPaper: { value: new THREE.Color(0xF2EEE4) },
        uShadePaper: { value: new THREE.Color(0xE5E0D3) },
        uInk: { value: new THREE.Color(0x1C1B19) },
        uDeepInk: { value: new THREE.Color(0x2B2926) },
        uBias: { value: bias },
      },
      vertexShader: `
        varying vec3 vNormalW;
        void main() {
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uLightDir;
        uniform vec3 uPaper;
        uniform vec3 uMidPaper;
        uniform vec3 uShadePaper;
        uniform vec3 uInk;
        uniform vec3 uDeepInk;
        uniform float uBias;
        varying vec3 vNormalW;

        float bayer4x4(vec2 p) {
          int x = int(mod(p.x, 4.0));
          int y = int(mod(p.y, 4.0));
          int i = x + y * 4;
          if (i == 0) return 0.0 / 16.0;
          if (i == 1) return 8.0 / 16.0;
          if (i == 2) return 2.0 / 16.0;
          if (i == 3) return 10.0 / 16.0;
          if (i == 4) return 12.0 / 16.0;
          if (i == 5) return 4.0 / 16.0;
          if (i == 6) return 14.0 / 16.0;
          if (i == 7) return 6.0 / 16.0;
          if (i == 8) return 3.0 / 16.0;
          if (i == 9) return 11.0 / 16.0;
          if (i == 10) return 1.0 / 16.0;
          if (i == 11) return 9.0 / 16.0;
          if (i == 12) return 15.0 / 16.0;
          if (i == 13) return 7.0 / 16.0;
          if (i == 14) return 13.0 / 16.0;
          return 5.0 / 16.0;
        }

        void main() {
          vec3 n = normalize(vNormalW);
          float ndl = dot(n, normalize(uLightDir)) - uBias;
          vec2 sc = floor(gl_FragCoord.xy * 0.9);
          float d = bayer4x4(sc);

          vec3 col;
          if (ndl > 0.62) {
            col = uPaper;
          } else if (ndl > 0.35) {
            float dotMask = step(0.86, d);
            col = mix(uMidPaper, uInk, dotMask * 0.42);
          } else if (ndl > 0.12) {
            float dotMask = step(0.62, d);
            col = mix(uShadePaper, uInk, dotMask * 0.68);
          } else {
            float crossMask = step(0.32, d);
            col = mix(uDeepInk, uShadePaper, crossMask * 0.25);
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }

  private _createHullOutlineMaterial(thickness = 0.011): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uThickness: { value: thickness },
        uColor: { value: new THREE.Color(this.options.inkColor) },
      },
      vertexShader: `
        uniform float uThickness;
        void main() {
          vec3 displaced = position + normal * uThickness;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        void main() {
          gl_FragColor = vec4(uColor, 1.0);
        }
      `,
    });
  }

  private _createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
    const s = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  private _createStippleShadowTexture(): THREE.CanvasTexture {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, size, size);

      const drawStippleBlob = (
        cx: number,
        cy: number,
        rx: number,
        ry: number,
        density: number
      ): void => {
        for (let y = 0; y < size; y += 3) {
          for (let x = 0; x < size; x += 3) {
            const dx = (x - cx) / rx;
            const dy = (y - cy) / ry;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 1.0) {
              const falloff = Math.pow(1.0 - dist, 1.5);
              const hash = ((x * 73856093) ^ (y * 19349663)) & 255;
              if (hash / 255 < falloff * density) {
                ctx.fillStyle = `rgba(24, 24, 22, ${(0.22 + falloff * 0.28).toFixed(2)})`;
                ctx.fillRect(x, y, 1.5, 1.5);
              }
            }
          }
        }
      };

      drawStippleBlob(124, 96, 68, 62, 0.72);
      drawStippleBlob(112, 184, 72, 30, 0.58);
      drawStippleBlob(196, 184, 24, 28, 0.55);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    this.shadowTexture = tex;
    return tex;
  }

  /* ------------------------------------------------------------------------
     DETAILED 3D 1984 MACINTOSH 128K + M0110 KEYBOARD + M0100 MOUSE
     ------------------------------------------------------------------------ */
  private _buildWorkstation(): void {
    if (!this.scene) return;

    const bodyMat = this._createPenInkMaterial(0.0);
    const recessMat = this._createPenInkMaterial(0.18);
    const keycapMat = this._createPenInkMaterial(-0.04);
    const hullMat = this._createHullOutlineMaterial(0.011);
    const fineHullMat = this._createHullOutlineMaterial(0.006);
    const darkInkMat = new THREE.MeshBasicMaterial({ color: this.options.inkColor });
    const edgeMat = new THREE.LineBasicMaterial({ color: this.options.inkColor });

    const addPart = (
      parent: THREE.Object3D,
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      pos: [number, number, number] = [0, 0, 0],
      rot: [number, number, number] = [0, 0, 0],
      opts: AddPartOptions = {}
    ): THREE.Mesh => {
      const { edgeAngle = 22, hull = false, fineHull = false } = opts;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.rotation.set(rot[0], rot[1], rot[2]);

      if (edgeAngle > 0) {
        const edges = new THREE.EdgesGeometry(geo, edgeAngle);
        mesh.add(new THREE.LineSegments(edges, edgeMat));
      }
      if (hull || fineHull) {
        const outline = new THREE.Mesh(geo, fineHull ? fineHullMat : hullMat);
        mesh.add(outline);
      }

      parent.add(mesh);
      return mesh;
    };

    this.floatingRoot = new THREE.Group();
    this.scene.add(this.floatingRoot);

    this.workstationGroup = new THREE.Group();
    this.floatingRoot.add(this.workstationGroup);

    // --- A. 1984 MACINTOSH 128K CHASSIS ---
    const mac = new THREE.Group();
    mac.position.set(-0.08, 0, -0.52);
    this.workstationGroup.add(mac);

    const plinthGeo = new THREE.ExtrudeGeometry(this._createRoundedRectShape(1.58, 1.48, 0.04), {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    plinthGeo.rotateX(Math.PI / 2);
    plinthGeo.center();
    addPart(mac, plinthGeo, recessMat, [0, 0.10, 0.0], [0, 0, 0], { edgeAngle: 24, hull: true });

    const footCoords: Array<[number, number]> = [
      [-0.65, -0.58],
      [0.65, -0.58],
      [-0.65, 0.58],
      [0.65, 0.58],
    ];
    footCoords.forEach(([fx, fz]) => {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.14), darkInkMat);
      foot.position.set(fx, 0.015, fz);
      mac.add(foot);
    });

    const chassisGeo = new THREE.ExtrudeGeometry(this._createRoundedRectShape(1.66, 1.98, 0.06), {
      depth: 1.54,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 3,
    });
    chassisGeo.center();
    addPart(mac, chassisGeo, bodyMat, [0, 1.20, 0], [0, 0, 0], { edgeAngle: 22, hull: true });

    const frontFaceGeo = new THREE.ExtrudeGeometry(this._createRoundedRectShape(1.60, 1.90, 0.045), {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    frontFaceGeo.center();
    addPart(mac, frontFaceGeo, bodyMat, [0, 1.19, 0.80], [-0.032, 0, 0], { edgeAngle: 24 });

    // Recessed CRT Bezel Surround
    addPart(mac, new THREE.BoxGeometry(1.28, 0.10, 0.11), recessMat, [0, 1.95, 0.81], [-0.032, 0, 0], { edgeAngle: 20 });
    addPart(mac, new THREE.BoxGeometry(1.28, 0.10, 0.11), recessMat, [0, 1.03, 0.84], [-0.032, 0, 0], { edgeAngle: 20 });
    addPart(mac, new THREE.BoxGeometry(0.10, 1.02, 0.11), recessMat, [-0.59, 1.49, 0.825], [-0.032, 0, 0], { edgeAngle: 20 });
    addPart(mac, new THREE.BoxGeometry(0.10, 1.02, 0.11), recessMat, [0.59, 1.49, 0.825], [-0.032, 0, 0], { edgeAngle: 20 });

    const innerLip = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.86), darkInkMat);
    innerLip.position.set(0, 1.49, 0.855);
    innerLip.rotation.x = -0.032;
    mac.add(innerLip);

    // Interactive 1-Bit 4:3 CRT Screen
    this.crtTexture = new THREE.CanvasTexture(this.crtCanvas);
    this.crtTexture.magFilter = THREE.NearestFilter;
    this.crtTexture.minFilter = THREE.LinearFilter;
    const crtMat = new THREE.MeshBasicMaterial({ map: this.crtTexture });
    this.crtScreenMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.80), crtMat);
    this.crtScreenMesh.position.set(0, 1.49, 0.862);
    this.crtScreenMesh.rotation.x = -0.032;
    mac.add(this.crtScreenMesh);

    // 3.5" Floppy Disk Drive Slot + eject notch
    addPart(mac, new THREE.BoxGeometry(0.62, 0.11, 0.035), recessMat, [0.29, 0.58, 0.852], [-0.032, 0, 0], { edgeAngle: 20 });
    const floppySlit = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.024, 0.02), darkInkMat);
    floppySlit.position.set(0.28, 0.58, 0.872);
    mac.add(floppySlit);
    const ejectNotch = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.02), darkInkMat);
    ejectNotch.position.set(0.54, 0.58, 0.872);
    mac.add(ejectNotch);

    // Vintage Square Badge Recess
    addPart(mac, new THREE.BoxGeometry(0.13, 0.13, 0.022), recessMat, [-0.56, 0.39, 0.858], [-0.032, 0, 0], { edgeAngle: 20 });
    const badgeDot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.015), darkInkMat);
    badgeDot.position.set(-0.56, 0.39, 0.872);
    mac.add(badgeDot);

    // Front-lower Keyboard Jack
    const kbJack = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.065, 0.02), darkInkMat);
    kbJack.position.set(-0.22, 0.19, 0.845);
    mac.add(kbJack);

    // Cooling Vent Louvers
    for (let i = 0; i < 7; i++) {
      const zPos = -0.45 + i * 0.13;
      const lVent = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.032), darkInkMat);
      lVent.position.set(-0.862, 1.92, zPos);
      mac.add(lVent);

      const rVent = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.032), darkInkMat);
      rVent.position.set(0.862, 1.92, zPos);
      mac.add(rVent);

      const tVentL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.018, 0.03), darkInkMat);
      tVentL.position.set(-0.56, 2.228, zPos);
      mac.add(tVentL);

      const tVentR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.018, 0.03), darkInkMat);
      tVentR.position.set(0.56, 2.228, zPos);
      mac.add(tVentR);
    }

    // Rear Carrying-Handle Cutout + Rear Port Panel
    addPart(mac, new THREE.BoxGeometry(0.76, 0.18, 0.08), recessMat, [0, 2.04, -0.78], [0, 0, 0], { edgeAngle: 20 });
    addPart(mac, new THREE.BoxGeometry(1.24, 0.32, 0.04), recessMat, [0, 0.42, -0.80], [0, 0, 0], { edgeAngle: 20 });
    for (let i = -3; i <= 3; i++) {
      const port = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.02), darkInkMat);
      port.position.set(i * 0.16, 0.42, -0.825);
      mac.add(port);
    }

    // --- B. COMPACT VINTAGE M0110 KEYBOARD ---
    const kb = new THREE.Group();
    kb.position.set(-0.22, 0.0, 0.88);
    kb.rotation.y = 0.03;
    this.workstationGroup.add(kb);

    const kbGeo = new THREE.ExtrudeGeometry(this._createRoundedRectShape(1.74, 0.64, 0.035), {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 2,
    });
    kbGeo.rotateX(Math.PI / 2);
    kbGeo.center();
    addPart(kb, kbGeo, bodyMat, [0, 0.09, 0], [0.11, 0, 0], { edgeAngle: 24, fineHull: true });

    const addKey = (
      x: number,
      z: number,
      w = 0.105,
      d = 0.095,
      id: KeycapId | null = null
    ): void => {
      const y = 0.19 - z * 0.11;
      const key = addPart(
        kb,
        new THREE.BoxGeometry(w, 0.055, d),
        keycapMat,
        [x, y, z],
        [0.11, 0, 0],
        { edgeAngle: 20 }
      );
      key.userData.restY = y;
      if (id) this.keycapMap[id] = key;
    };

    for (let i = 0; i < 13; i++) addKey(-0.74 + i * 0.123, -0.22);
    for (let i = 0; i < 12; i++) addKey(-0.68 + i * 0.123, -0.105);
    for (let i = 0; i < 11; i++) {
      const id: KeycapId | null = i === 0 ? 'a' : i === 2 ? 'd' : null;
      addKey(-0.64 + i * 0.123, 0.01, 0.105, 0.095, id);
    }
    addKey(0.73, 0.01, 0.16, 0.095);
    addKey(-0.72, 0.125, 0.19, 0.095);
    for (let i = 0; i < 10; i++) addKey(-0.54 + i * 0.123, 0.125);
    addKey(0.71, 0.125, 0.19, 0.095);
    addKey(-0.08, 0.235, 0.78, 0.095, 'space');
    addKey(0.46, 0.235, 0.115, 0.095, 'left');
    addKey(0.60, 0.235, 0.115, 0.095, 'right');

    const kbCableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.30, 0.06, 0.56),
      new THREE.Vector3(-0.32, 0.04, 0.44),
      new THREE.Vector3(-0.30, 0.17, 0.31),
    ]);
    const kbCable = new THREE.Mesh(
      new THREE.TubeGeometry(kbCableCurve, 16, 0.012, 6, false),
      darkInkMat
    );
    this.workstationGroup.add(kbCable);

    // --- C. VINTAGE M0100 MOUSE ---
    const mouse = new THREE.Group();
    mouse.position.set(0.96, 0.0, 0.88);
    mouse.rotation.y = -0.06;
    this.workstationGroup.add(mouse);

    const mouseGeo = new THREE.ExtrudeGeometry(this._createRoundedRectShape(0.36, 0.54, 0.04), {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 3,
    });
    mouseGeo.rotateX(Math.PI / 2);
    mouseGeo.center();
    addPart(mouse, mouseGeo, bodyMat, [0, 0.095, 0], [0, 0, 0], { edgeAngle: 24, fineHull: true });
    addPart(mouse, new THREE.BoxGeometry(0.24, 0.03, 0.19), keycapMat, [0, 0.185, -0.12], [0, 0, 0], { edgeAngle: 20 });

    const mouseCableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.94, 0.05, 0.60),
      new THREE.Vector3(0.98, 0.025, 0.12),
      new THREE.Vector3(0.92, 0.025, -0.68),
      new THREE.Vector3(0.45, 0.36, -1.32),
    ]);
    const mouseCable = new THREE.Mesh(
      new THREE.TubeGeometry(mouseCableCurve, 28, 0.012, 6, false),
      darkInkMat
    );
    this.workstationGroup.add(mouseCable);

    // --- D. MATHEMATICAL DEAD-CENTERING VIA THREE.Box3 ---
    const box = new THREE.Box3().setFromObject(this.workstationGroup);
    const center = box.getCenter(new THREE.Vector3());
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    this.boundingRadius = sphere.radius;

    this.workstationGroup.position.sub(center);

    // Soft Stippled Contact Shadow Plane
    const groundY = box.min.y - center.y + 0.003;
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this._createStippleShadowTexture(),
      transparent: true,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, groundY, 0);
    this.workstationGroup.add(shadowPlane);

    this.floatingRoot.updateMatrixWorld(true);
    this.crtScreenMesh.getWorldPosition(this.screenWorldCenter);

    const vFovRad = THREE.MathUtils.degToRad(this.options.fov);
    this.baseRadius = this.boundingRadius / Math.sin(vFovRad / 2) / 0.75;
    this.defaultOrbit.radius = this.baseRadius;
    this.targetOrbit.radius = this.baseRadius;
    this.currentOrbit.radius = this.baseRadius;
  }

  /* ------------------------------------------------------------------------
     RETRO WEB AUDIO SYNTHESIZER
     ------------------------------------------------------------------------ */
  private _ensureAudio(): AudioContext | null {
    if (!this.sfxEnabled) return null;
    if (!this.audioCtx) {
      const win = window as unknown as {
        AudioContext?: typeof AudioContext;
        webkitAudioContext?: typeof AudioContext;
      };
      const Ctx = win.AudioContext || win.webkitAudioContext;
      if (Ctx) this.audioCtx = new Ctx();
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  private _tone(
    freq: number,
    dur: number,
    type: OscillatorType = 'square',
    vol = 0.04,
    delay = 0
  ): void {
    const ctx = this._ensureAudio();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  private _playSfx(name: SfxName, arg = 0): void {
    if (name === 'boot') {
      this._tone(349.23, 0.34, 'triangle', 0.045, 0.0);
      this._tone(440.0, 0.34, 'triangle', 0.038, 0.03);
      this._tone(523.25, 0.38, 'triangle', 0.038, 0.06);
      this._tone(698.46, 0.45, 'sine', 0.035, 0.09);
    } else if (name === 'exit') {
      this._tone(523.25, 0.08, 'square', 0.03, 0);
      this._tone(349.23, 0.14, 'square', 0.03, 0.06);
    } else if (name === 'paddle') {
      this._tone(440, 0.05, 'square', 0.035);
    } else if (name === 'wall') {
      this._tone(277, 0.038, 'square', 0.025);
    } else if (name === 'brick') {
      const notes = [698.46, 587.33, 523.25, 440.0];
      this._tone(notes[arg % notes.length], 0.07, 'square', 0.038);
    } else if (name === 'miss') {
      this._tone(220, 0.11, 'sawtooth', 0.04, 0);
      this._tone(164, 0.22, 'sawtooth', 0.04, 0.1);
    } else if (name === 'win') {
      [349.23, 440.0, 523.25, 698.46].forEach((f, i) =>
        this._tone(f, 0.14, 'square', 0.04, i * 0.09)
      );
    } else if (name === 'click') {
      this._tone(880, 0.015, 'triangle', 0.016);
    }
  }

  /* ------------------------------------------------------------------------
     PLAYABLE 1-BIT MACBREAKOUT ENGINE
     ------------------------------------------------------------------------ */
  private _startNewGame(): void {
    const g = this.game;
    g.score = 0;
    g.lives = 3;
    g.paddleX = this.crtWidth / 2;
    g.particles = [];
    g.bricks = [];

    const rows = 4;
    const cols = 8;
    const padX = 26;
    const topY = 66;
    const gap = 7;
    const brickW = Math.floor((this.crtWidth - padX * 2 - gap * (cols - 1)) / cols);
    const brickH = 18;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        g.bricks.push({
          x: padX + c * (brickW + gap),
          y: topY + r * (brickH + gap),
          w: brickW,
          h: brickH,
          row: r,
          alive: true,
        });
      }
    }
    this._resetBall();
  }

  private _resetBall(): void {
    const g = this.game;
    g.ballX = g.paddleX;
    g.ballY = g.paddleY - 12;
    g.ballVX = (Math.random() > 0.5 ? 1 : -1) * 3.1;
    g.ballVY = -3.7;
    g.status = 'ready';
  }

  private _updateGame(): void {
    if (this.mode !== 'playing') return;
    const g = this.game;

    if (g.keys.left) g.paddleX -= 7.4;
    if (g.keys.right) g.paddleX += 7.4;
    const halfP = g.paddleW / 2;
    g.paddleX = Math.max(18 + halfP, Math.min(this.crtWidth - 18 - halfP, g.paddleX));

    for (let i = g.particles.length - 1; i >= 0; i--) {
      const p = g.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      if (p.life <= 0) g.particles.splice(i, 1);
    }

    if (g.status === 'ready') {
      g.ballX = g.paddleX;
      g.ballY = g.paddleY - 12;
      return;
    }
    if (g.status !== 'running') return;

    g.ballX += g.ballVX;
    g.ballY += g.ballVY;

    if (g.ballX - g.ballR < 12) {
      g.ballX = 12 + g.ballR;
      g.ballVX = Math.abs(g.ballVX);
      this._playSfx('wall');
    } else if (g.ballX + g.ballR > this.crtWidth - 12) {
      g.ballX = this.crtWidth - 12 - g.ballR;
      g.ballVX = -Math.abs(g.ballVX);
      this._playSfx('wall');
    }

    if (g.ballY - g.ballR < 42) {
      g.ballY = 42 + g.ballR;
      g.ballVY = Math.abs(g.ballVY);
      this._playSfx('wall');
    }

    if (
      g.ballVY > 0 &&
      g.ballY + g.ballR >= g.paddleY &&
      g.ballY - g.ballR <= g.paddleY + g.paddleH &&
      g.ballX >= g.paddleX - halfP - 4 &&
      g.ballX <= g.paddleX + halfP + 4
    ) {
      const offset = (g.ballX - g.paddleX) / halfP;
      g.ballVX = offset * 4.8;
      g.ballVY = -Math.min(5.6, Math.abs(g.ballVY) * 1.02 + 0.08);
      g.ballY = g.paddleY - g.ballR;
      this._playSfx('paddle');
    }

    let remaining = 0;
    for (let i = 0; i < g.bricks.length; i++) {
      const b = g.bricks[i];
      if (!b.alive) continue;
      remaining++;
      if (
        g.ballX + g.ballR > b.x &&
        g.ballX - g.ballR < b.x + b.w &&
        g.ballY + g.ballR > b.y &&
        g.ballY - g.ballR < b.y + b.h
      ) {
        b.alive = false;
        remaining--;
        g.score += (4 - b.row) * 10;
        this._playSfx('brick', b.row);
        for (let k = 0; k < 7; k++) {
          const a = Math.random() * Math.PI * 2;
          const s = 1.2 + Math.random() * 2.5;
          g.particles.push({
            x: b.x + b.w / 2,
            y: b.y + b.h / 2,
            vx: Math.cos(a) * s,
            vy: Math.sin(a) * s,
            life: 16,
          });
        }
        const oL = g.ballX + g.ballR - b.x;
        const oR = b.x + b.w - (g.ballX - g.ballR);
        const oT = g.ballY + g.ballR - b.y;
        const oB = b.y + b.h - (g.ballY - g.ballR);
        if (Math.min(oL, oR) < Math.min(oT, oB)) g.ballVX = -g.ballVX;
        else g.ballVY = -g.ballVY;
        break;
      }
    }

    if (remaining === 0) {
      g.status = 'won';
      this._playSfx('win');
    }

    if (g.ballY - g.ballR > this.crtHeight) {
      g.lives--;
      this._playSfx('miss');
      if (g.lives <= 0) g.status = 'gameover';
      else this._resetBall();
    }
  }

  /* ------------------------------------------------------------------------
     1-BIT CRT SCREEN RENDERER
     ------------------------------------------------------------------------ */
  private _drawPixelArrow(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const sprite = [
      '10000000',
      '11000000',
      '12100000',
      '12210000',
      '12221000',
      '12222100',
      '12222210',
      '12221111',
      '12121000',
      '11012100',
      '00001210',
      '00000110',
    ];
    const s = 2;
    for (let r = 0; r < sprite.length; r++) {
      for (let c = 0; c < sprite[r].length; c++) {
        const ch = sprite[r][c];
        if (ch === '1') {
          ctx.fillStyle = '#141413';
          ctx.fillRect(x + c * s, y + r * s, s, s);
        } else if (ch === '2') {
          ctx.fillStyle = '#F7F4EC';
          ctx.fillRect(x + c * s, y + r * s, s, s);
        }
      }
    }
  }

  private _renderCRT(time: number): void {
    const ctx = this.crtCtx;
    if (!ctx) return;

    const W = this.crtWidth;
    const H = this.crtHeight;
    const PAPER = '#F7F4EC';
    const INK = '#141413';

    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);

    if (this.mode === 'idle') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.strokeRect(20, 20, W - 40, H - 40);

      const cx = W / 2;
      const cy = H / 2 - 6;
      const isWinking = time % 4.0 > 3.78;

      ctx.lineWidth = 6;
      ctx.fillStyle = PAPER;
      ctx.fillRect(cx - 54, cy - 66, 108, 132);
      ctx.strokeRect(cx - 54, cy - 66, 108, 132);
      ctx.lineWidth = 5;
      ctx.strokeRect(cx - 38, cy - 50, 76, 60);

      ctx.fillStyle = INK;
      ctx.fillRect(cx - 20, cy - 32, 8, 12);
      if (isWinking) {
        ctx.fillRect(cx + 10, cy - 26, 12, 4);
      } else {
        ctx.fillRect(cx + 12, cy - 32, 8, 12);
      }
      ctx.fillRect(cx - 2, cy - 30, 6, 16);
      ctx.fillRect(cx - 6, cy - 16, 10, 4);
      ctx.fillRect(cx - 20, cy - 8, 6, 5);
      ctx.fillRect(cx - 14, cy - 4, 28, 5);
      ctx.fillRect(cx + 14, cy - 8, 6, 5);
      ctx.fillRect(cx + 10, cy + 32, 26, 5);
      ctx.fillRect(cx - 36, cy + 32, 8, 6);

      if (this.screenHovered) {
        ctx.fillStyle = INK;
        ctx.fillRect(cx - 110, H - 64, 220, 28);
        ctx.fillStyle = PAPER;
        ctx.font = 'bold 15px "Space Mono", "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('CLICK TO PLAY', cx, H - 44);
      }

      const driftX = this.screenHovered ? this.hoverUV.x : 0.64 + Math.sin(time * 0.75) * 0.05;
      const driftY = this.screenHovered ? this.hoverUV.y : 0.42 + Math.cos(time * 0.55) * 0.04;
      this._drawPixelArrow(
        ctx,
        Math.floor(driftX * (W - 44) + 22),
        Math.floor((1 - driftY) * (H - 44) + 22)
      );
    } else {
      const g = this.game;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 8, W - 16, H - 16);

      ctx.fillStyle = PAPER;
      ctx.fillRect(10, 10, W - 20, 28);
      ctx.fillStyle = INK;
      for (let py = 14; py <= 32; py += 4) ctx.fillRect(14, py, W - 28, 2);
      ctx.fillRect(8, 38, W - 16, 3);

      // Clickable Top-Left Close Box
      ctx.fillStyle = PAPER;
      ctx.fillRect(18, 14, 19, 19);
      ctx.strokeRect(20, 16, 15, 15);

      ctx.fillStyle = PAPER;
      ctx.fillRect(W / 2 - 74, 12, 148, 24);
      ctx.fillStyle = INK;
      ctx.font = 'bold 13px "Space Mono", "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('MACBREAKOUT', W / 2, 29);

      ctx.fillStyle = PAPER;
      ctx.fillRect(W - 144, 12, 128, 24);
      ctx.fillStyle = INK;
      ctx.font = 'bold 13px "Space Mono", "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(
        `${String(g.score).padStart(3, '0')}  ${'♥'.repeat(Math.max(0, g.lives))}`,
        W - 20,
        29
      );

      for (let i = 0; i < g.bricks.length; i++) {
        const b = g.bricks[i];
        if (!b.alive) continue;
        ctx.fillStyle = INK;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = PAPER;
        if (b.row === 0) {
          ctx.fillRect(b.x + 3, b.y + 3, b.w - 6, 3);
        } else if (b.row === 1) {
          for (let px = b.x + 3; px < b.x + b.w - 3; px += 6) {
            ctx.fillRect(px, b.y + 4, 3, b.h - 8);
          }
        } else if (b.row === 2) {
          for (let py = b.y + 3; py < b.y + b.h - 3; py += 4) {
            for (let px = b.x + 3; px < b.x + b.w - 3; px += 6) {
              ctx.fillRect(px + (py % 8 === 0 ? 0 : 3), py, 2, 2);
            }
          }
        } else {
          ctx.fillRect(b.x + 3, b.y + 3, b.w - 6, b.h - 6);
          ctx.fillStyle = INK;
          ctx.fillRect(b.x + 8, b.y + 7, b.w - 16, 4);
        }
      }

      ctx.fillStyle = INK;
      for (let i = 0; i < g.particles.length; i++) {
        const p = g.particles[i];
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 4, 4);
      }

      ctx.fillRect(Math.round(g.paddleX - g.paddleW / 2), g.paddleY, g.paddleW, g.paddleH);
      ctx.fillStyle = PAPER;
      ctx.fillRect(Math.round(g.paddleX - g.paddleW / 2) + 4, g.paddleY + 3, g.paddleW - 8, 2);
      ctx.fillStyle = INK;
      ctx.fillRect(
        Math.round(g.ballX - g.ballR),
        Math.round(g.ballY - g.ballR),
        g.ballR * 2,
        g.ballR * 2
      );

      if (g.status === 'ready') {
        ctx.fillStyle = PAPER;
        ctx.fillRect(W / 2 - 156, H / 2 + 24, 312, 36);
        ctx.strokeRect(W / 2 - 156, H / 2 + 24, 312, 36);
        ctx.fillStyle = INK;
        ctx.textAlign = 'center';
        ctx.font = 'bold 13px "Space Mono", "JetBrains Mono", monospace';
        ctx.fillText('CLICK OR SPACE TO LAUNCH', W / 2, H / 2 + 47);
      } else if (g.status === 'gameover' || g.status === 'won') {
        ctx.fillStyle = PAPER;
        ctx.fillRect(W / 2 - 154, H / 2 - 34, 308, 92);
        ctx.strokeRect(W / 2 - 154, H / 2 - 34, 308, 92);
        ctx.fillStyle = INK;
        ctx.textAlign = 'center';
        ctx.font = 'bold 20px "Space Mono", "JetBrains Mono", monospace';
        ctx.fillText(g.status === 'won' ? 'SYSTEM CLEARED!' : 'GAME OVER', W / 2, H / 2 + 4);
        ctx.font = 'bold 12px "Space Mono", "JetBrains Mono", monospace';
        ctx.fillText('CLICK OR SPACE TO REPLAY', W / 2, H / 2 + 36);
      }
    }

    ctx.fillStyle = 'rgba(20, 20, 19, 0.035)';
    for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
  }

  /* ------------------------------------------------------------------------
     EVENTS, ORBIT & RESIZE
     ------------------------------------------------------------------------ */
  private _updateResetVisibility(): void {
    if (!this.resetBtn) return;
    const moved =
      Math.abs(this.targetOrbit.theta - this.defaultOrbit.theta) > 0.06 ||
      Math.abs(this.targetOrbit.phi - this.defaultOrbit.phi) > 0.06 ||
      this.mode === 'playing';
    this.resetBtn.classList.toggle('mac-workstation__ctrl-btn--hidden', !moved);
  }

  private _updateNDC(clientX: number, clientY: number): DOMRect | null {
    if (!this.renderer) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return rect;
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    return rect;
  }

  private _hitScreen(): THREE.Intersection | null {
    if (!this.camera || !this.crtScreenMesh) return null;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObject(this.crtScreenMesh, false);
    return hits.length > 0 ? hits[0] : null;
  }

  private _bindEvents(): void {
    if (!this.mountEl) return;
    this.mountEl.addEventListener('pointerdown', this._onPointerDown);
    this.mountEl.addEventListener('pointermove', this._onPointerMove);
    this.mountEl.addEventListener('pointerup', this._onPointerUp);
    this.mountEl.addEventListener('pointerenter', this._onPointerEnter);
    this.mountEl.addEventListener('pointerleave', this._onPointerLeave);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);

    if (this.playBtn) this.playBtn.addEventListener('click', this._onPlayClick);
    if (this.resetBtn) this.resetBtn.addEventListener('click', this._onResetClick);
    if (this.sfxBtn) this.sfxBtn.addEventListener('click', this._onSfxClick);

    this.resizeObserver = new ResizeObserver(() => this._handleResize());
    this.resizeObserver.observe(this.mountEl);
  }

  private _handleResize(): void {
    if (!this.mountEl || !this.camera || !this.renderer) return;
    const w = this.mountEl.clientWidth;
    const h = this.mountEl.clientHeight;
    if (!w || !h) return;

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);

    const vFovRad = THREE.MathUtils.degToRad(this.options.fov);
    const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * this.camera.aspect);
    const limitingFov = Math.min(vFovRad, hFovRad);
    this.baseRadius = this.boundingRadius / Math.sin(limitingFov / 2) / 0.75;
    this.defaultOrbit.radius = this.baseRadius;
    if (this.mode === 'idle') {
      this.targetOrbit.radius = this.baseRadius;
    }
  }

  private _onPointerEnter = (): void => {
    this.isHovered = true;
  };

  private _onPointerDown = (e: PointerEvent): void => {
    if (!this.mountEl) return;
    this.isDragging = true;
    this.dragDistance = 0;
    this.lastPointer.x = e.clientX;
    this.lastPointer.y = e.clientY;
    this.mountEl.setPointerCapture(e.pointerId);
  };

  private _onPointerMove = (e: PointerEvent): void => {
    const rect = this._updateNDC(e.clientX, e.clientY);

    if (this.mode === 'playing' && rect && rect.width) {
      const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      this.game.paddleX = 24 + normX * (this.crtWidth - 48);
      this.targetOrbit.theta = this.playOrbit.theta + (normX - 0.5) * 0.1;
      return;
    }

    if (this.isDragging) {
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      this.dragDistance += Math.hypot(dx, dy);
      this.lastPointer.x = e.clientX;
      this.lastPointer.y = e.clientY;

      this.targetOrbit.theta -= dx * 0.0085;
      this.targetOrbit.phi = Math.max(0.35, Math.min(1.52, this.targetOrbit.phi - dy * 0.007));
      this._updateResetVisibility();
    } else {
      const hit = this._hitScreen();
      if (hit && hit.uv) {
        this.screenHovered = true;
        this.hoverUV.x = hit.uv.x;
        this.hoverUV.y = hit.uv.y;
        this.root.classList.add('mac-workstation--hover-screen');
      } else {
        this.screenHovered = false;
        this.root.classList.remove('mac-workstation--hover-screen');
      }
    }
  };

  private _onPointerUp = (e: PointerEvent): void => {
    if (!this.isDragging) return;
    this.isDragging = false;
    if (this.mountEl) {
      try {
        this.mountEl.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture was already released
      }
    }

    if (this.dragDistance < 6) {
      this._updateNDC(e.clientX, e.clientY);
      const hit = this._hitScreen();
      if (this.mode === 'idle') {
        if (hit) this.enterGameMode();
      } else {
        if (hit && hit.uv && hit.uv.x < 0.12 && hit.uv.y > 0.86) {
          this.exitGameMode();
        } else if (this.game.status === 'ready') {
          this.game.status = 'running';
          this._playSfx('paddle');
        } else if (this.game.status === 'gameover' || this.game.status === 'won') {
          this._startNewGame();
          this.game.status = 'running';
          this._playSfx('paddle');
        }
      }
    }
  };

  private _onPointerLeave = (): void => {
    this.isHovered = false;
    this.screenHovered = false;
    this.root.classList.remove('mac-workstation--hover-screen');
  };

  private _onKeyDown = (e: KeyboardEvent): void => {
    if (this.mode !== 'playing') return;
    if (e.key === 'Escape') {
      this.exitGameMode();
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      this.game.keys.left = true;
      this._playSfx('click');
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      this.game.keys.right = true;
      this._playSfx('click');
    }
    if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault();
      if (this.game.status === 'ready') {
        this.game.status = 'running';
        this._playSfx('paddle');
      } else if (this.game.status === 'gameover' || this.game.status === 'won') {
        this._startNewGame();
        this.game.status = 'running';
        this._playSfx('paddle');
      }
    }
  };

  private _onKeyUp = (e: KeyboardEvent): void => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.game.keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.game.keys.right = false;
  };

  private _onPlayClick = (): void => {
    if (this.mode === 'playing') this.exitGameMode();
    else this.enterGameMode();
  };

  private _onResetClick = (): void => {
    this.resetView();
  };

  private _onSfxClick = (): void => {
    this.toggleSfx();
  };

  /* ------------------------------------------------------------------------
     60FPS ANIMATION LOOP
     ------------------------------------------------------------------------ */
  private _animate = (now: number): void => {
    this.rafId = requestAnimationFrame(this._animate);
    if (!this.floatingRoot || !this.camera || !this.renderer || !this.scene) return;

    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    this.elapsed += dt;

    const targetFloatY =
      this.mode === 'idle' && !this.isDragging && !this.isHovered
        ? Math.sin(this.elapsed * 1.4) * 0.025
        : 0;
    this.floatingRoot.position.y += (targetFloatY - this.floatingRoot.position.y) * 0.08;

    const depress = (mesh: THREE.Mesh | null, active: boolean): void => {
      if (!mesh) return;
      const restY = typeof mesh.userData.restY === 'number' ? mesh.userData.restY : mesh.position.y;
      const targetY = restY - (active ? 0.028 : 0);
      mesh.position.y += (targetY - mesh.position.y) * 0.35;
    };
    depress(this.keycapMap.left, this.game.keys.left);
    depress(this.keycapMap.a, this.game.keys.left);
    depress(this.keycapMap.right, this.game.keys.right);
    depress(this.keycapMap.d, this.game.keys.right);

    const lerp = 0.095;
    this.currentOrbit.theta += (this.targetOrbit.theta - this.currentOrbit.theta) * lerp;
    this.currentOrbit.phi += (this.targetOrbit.phi - this.currentOrbit.phi) * lerp;
    this.currentOrbit.radius += (this.targetOrbit.radius - this.currentOrbit.radius) * lerp;
    this.currentLookAt.lerp(this.targetLookAt, lerp);

    const r = this.currentOrbit.radius;
    const p = this.currentOrbit.phi;
    const t = this.currentOrbit.theta;

    this.camera.position.set(
      this.currentLookAt.x + r * Math.sin(p) * Math.sin(t),
      this.currentLookAt.y + r * Math.cos(p),
      this.currentLookAt.z + r * Math.sin(p) * Math.cos(t)
    );
    this.camera.lookAt(this.currentLookAt);

    this._updateGame();
    this._renderCRT(this.elapsed);
    if (this.crtTexture) {
      this.crtTexture.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
  };
}
