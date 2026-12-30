import { HEX } from '../core/content.js';
import { w } from '../core/state.js';
import { float1 } from './effects.js';
import { R3 } from './scene.js';

const SHORE = 24; // points around a stream

// Pools, vortexes and warnings for strikes about to land
export function drawZones(dt, now) {
  const { T, sc, M } = R3,
    use = { stream: 0, foam: 0, disc: 0, rim: 0, met: 0, swirl: 0 },
    inview = z => {
      const { x0 = z.x, z0 = z.z } = z,
        half = [Math.abs(z.x - x0) / 2, Math.abs(z.z - z0) / 2];
      return Math.abs((z.x + x0) / 2 - R3.cx) < R3.wide + z.r + half[0] && Math.abs((z.z + z0) / 2 - R3.cz) < R3.deep + z.r + half[1];
    };
  const get = (k, mk) => {
    let o = R3.zp[k][use[k]];
    if (!o) {
      o = mk();
      sc.add(o);
      R3.zp[k].push(o);
    }
    use[k]++;
    o.visible = true;
    return o;
  };
  const disc = (x, z, r, hex, op, y = 0.06) => {
    const o = get(
      'disc',
      () => new T.Mesh(R3.G.unit, new T.MeshBasicMaterial({ transparent: true, depthWrite: false })),
    );
    o.position.set(x, y + use.disc * 0.0006, z);
    o.scale.set(r, 1, r);
    o.material.color.setHex(hex);
    o.material.opacity = op;
  };
  const rim = (x, z, r, hex, op) => {
    const o = get('rim', () => new T.Mesh(R3.G.rim, new T.MeshBasicMaterial({ transparent: true, depthWrite: false })));
    o.position.set(x, 0.13, z);
    o.scale.set(r, 1, r);
    o.material.color.setHex(hex);
    o.material.opacity = op;
  };
  // A strip of water with round ends. Its points are moved to fit, so nothing overlaps and it looks like one stream
  const stream = (z, f) => {
    const o = get('stream', () => {
        const g = new T.BufferGeometry(),
          edge = [],
          water = [];
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(SHORE * 6), 3));
        for (let i = 0; i < SHORE; i++) {
          const j = (i + 1) % SHORE;
          edge.push(SHORE + i, i, j, SHORE + i, j, SHORE + j);
          if (i > 0 && i < SHORE - 1) water.push(SHORE, SHORE + i + 1, SHORE + i);
        }
        g.setIndex([...edge, ...water]);
        g.addGroup(0, edge.length, 0);
        g.addGroup(edge.length, water.length, 1);
        const paint = color => new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: T.DoubleSide });
        const mesh = new T.Mesh(g, [paint(0xffffff), paint(0x7fd8ff)]);
        mesh.frustumCulled = false;
        return mesh;
      }),
      at = o.geometry.attributes.position,
      a = Math.atan2(z.z - z.z0, z.x - z.x0);
    for (let i = 0; i < SHORE; i++) {
      const head = i < SHORE / 2,
        b = a - Math.PI / 2 + ((head ? i : i - 1) * Math.PI) / (SHORE / 2 - 1),
        [x, y] = head ? [z.x, z.z] : [z.x0, z.z0],
        c = Math.cos(b),
        s = Math.sin(b);
      at.setXYZ(i, x + c * z.r, 0.07, y + s * z.r);
      at.setXYZ(SHORE + i, x + c * (z.r - 0.14), 0.07, y + s * (z.r - 0.14));
    }
    at.needsUpdate = true;
    o.material[0].opacity = 0.75 * f;
    o.material[1].opacity = 0.5 * f;
    // Foam that runs with the current
    const long = Math.hypot(z.x - z.x0, z.z - z.z0),
      n = Math.ceil(long / 1.6);
    for (let i = 0; i < n; i++) {
      const at = ((i / n + (now * 5) / Math.max(long, 1)) % 1) * long,
        side = Math.sin(i * 2.4 + 1) * z.r * 0.6,
        foam = get('foam', () => new T.Mesh(R3.G.unit, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })));
      foam.position.set(z.x0 + Math.cos(a) * at - Math.sin(a) * side, 0.1, z.z0 + Math.sin(a) * at + Math.cos(a) * side);
      foam.rotation.y = -a;
      foam.scale.set(0.55, 1, 0.07);
      foam.material.opacity = 0.7 * f * Math.min(1, at, long - at);
    }
  };
  for (const z of w.zones) {
    if (!inview(z)) continue;
    if (z.t === 's') {
      const k = 1 - z.d / z.d0,
        hex = HEX[z.el] || 0xffffff;
      if (z.d0 > 0.3) {
        rim(z.x, z.z, z.r, hex, 0.9);
        if (z.k === 'nova' && z.r > 2.9 && z.r < 5.5) rim(z.x, z.z, z.r * 0.6, 0xffffff, 0.9);
        disc(z.x, z.z, z.r * k, hex, 0.32);
      }
      if (z.k === 'meteor') {
        const o = get('met', () => {
            const g = new T.Group(),
              b = new T.Mesh(R3.G.E, M.E);
            g.b = b;
            g.add(b);
            const s = new T.Sprite(R3.glow(0xff6a20));
            s.scale.setScalar(5);
            g.add(s);
            return g;
          }),
          y = 26 * (1 - k);
        o.position.set(z.x - y * 0.35, y + 1, z.z - y * 0.3);
        o.scale.setScalar(z.r * 0.42);
        o.b.rotation.set(now * 5, 0, now * 4);
        for (let i = 0; i < 2; i++)
          float1(
            o.position.x + Math.random() - 0.5,
            y + 2,
            o.position.z + Math.random() - 0.5,
            2,
            [0xff5a36, 0xffa24a, 0x4a3a3b][(Math.random() * 3) | 0],
            0.5,
            0.5,
          );
      }
    } else if (z.t === 'p') {
      const f = Math.min(1, z.l * 2);
      if (z.el === 'F') {
        disc(z.x, z.z, z.r, 0x7a2412, 0.55 * f);
        disc(z.x, z.z, z.r * (0.72 + 0.06 * Math.sin(now * 9 + z.x)), 0xff6a26, 0.5 * f);
        for (let k = dt * z.r * 11 + Math.random(); k > 1; k--) {
          const a = Math.random() * 6.28,
            q = Math.sqrt(Math.random()) * z.r;
          float1(
            z.x + Math.cos(a) * q,
            0.2,
            z.z + Math.sin(a) * q,
            2.4 + Math.random() * 2,
            [0xff5a36, 0xffa24a, 0xffe08a][(Math.random() * 3) | 0],
            0.26 + Math.random() * 0.2,
            0.55,
          );
        }
      } else if (z.x0 !== undefined) stream(z, f);
      else {
        // Ice is white with a bright edge, a pool is blue like a stream
        const ice = z.k === 'nova';
        disc(z.x, z.z, z.r, ice ? 0xe6fbff : 0x7fd8ff, (ice ? 0.75 : 0.5) * f);
        rim(z.x, z.z, z.r, 0xffffff, (ice ? 1 : 0.6) * f);
        if (Math.random() < dt * 5)
          float1(z.x + (Math.random() - 0.5) * z.r, 0.2, z.z + (Math.random() - 0.5) * z.r, 1, 0xffffff, 0.13, 0.7);
      }
    } else {
      const f = Math.min(1, z.l * 2) * Math.min(1, (z.l0 - z.l) * 5);
      disc(z.x, z.z, z.r, 0x12507f, 0.5 * f);
      for (let i = 0; i < 3; i++) {
        const o = get(
          'swirl',
          () =>
            new T.Mesh(
              R3.G.swirl,
              new T.MeshBasicMaterial({ color: 0x9fe4ff, transparent: true, depthWrite: false, side: T.DoubleSide }),
            ),
        );
        o.position.set(z.x, 0.2 + i * 0.22, z.z);
        o.rotation.y = now * (5 + i * 2.5) + i * 2;
        const q = z.r * (1 - i * 0.27);
        o.scale.set(q, 1, q);
        o.material.opacity = 0.75 * f;
      }
      for (let k = dt * 34 + Math.random(); k > 1; k--) {
        const a = now * 6 + Math.random() * 6.28,
          q = z.r * (0.5 + Math.random() * 0.5),
          c = R3.parts[(R3.pi = (R3.pi + 1) % R3.parts.length)];
        Object.assign(c, {
          x: z.x + Math.cos(a) * q,
          y: 0.4 + Math.random(),
          z: z.z + Math.sin(a) * q,
          vx: -Math.cos(a) * q * 1.6 + Math.sin(a) * -5,
          vz: -Math.sin(a) * q * 1.6 + Math.cos(a) * 5,
          vy: 1,
          g: 0,
          l: 0.5,
          m: 0.5,
          s: 0.22,
          new: [0x49c6ff, 0xc9f1ff][(Math.random() * 2) | 0],
        });
      }
    }
  }
  for (const k in use) for (let i = use[k]; i < R3.zp[k].length; i++) R3.zp[k][i].visible = false;
}
