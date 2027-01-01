// The sprites of https://github.com/amit-ksh/rest-in-promises (lib/pixels.ts), as plain JavaScript.
const INK = 0x1000000;
export class Px {
    w;
    h;
    px;
    constructor(w, h){
        this.w = w;
        this.h = h;
        this.px = new Uint32Array(w * h);
    }
    set(x, y, c) {
        x = Math.round(x);
        y = Math.round(y);
        if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c | INK;
        return this;
    }
    get(x, y) {
        return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.px[y * this.w + x] : 0;
    }
    rect(x, y, w, h, c) {
        for(let j = 0; j < h; j++)for(let i = 0; i < w; i++)this.set(x + i, y + j, c);
        return this;
    }
    line(x0, y0, x1, y1, c, wide = 1) {
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
        for(let i = 0; i <= n; i++){
            const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
            for(let k = 0; k < wide; k++)this.set(x - (wide - 1) / 2 + k, y, c);
        }
        return this;
    }
    oval(cx, cy, rx, ry, c) {
        for(let y = Math.floor(cy - ry); y <= cy + ry; y++)for(let x = Math.floor(cx - rx); x <= cx + rx; x++){
            const dx = (x - cx) / rx, dy = (y - cy) / ry;
            if (dx * dx + dy * dy <= 1) {
                const v = typeof c === 'number' ? c : c(dx, dy);
                if (v >= 0) this.set(x, y, v);
            }
        }
        return this;
    }
    stamp(s, x, y, flip = false) {
        for(let j = 0; j < s.h; j++)for(let i = 0; i < s.w; i++){
            const c = s.px[j * s.w + (flip ? s.w - 1 - i : i)];
            if (c) this.set(x + i, y + j, c);
        }
        return this;
    }
    edge(c) {
        const was = this.px.slice(), at = (x, y)=>x >= 0 && y >= 0 && x < this.w && y < this.h && was[y * this.w + x];
        for(let y = 0; y < this.h; y++)for(let x = 0; x < this.w; x++){
            if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) this.set(x, y, c);
        }
        return this;
    }
}
export function toRGBA(s) {
    const out = new Uint8ClampedArray(s.w * s.h * 4);
    s.px.forEach((c, i)=>{
        if (c) {
            out[i * 4] = c >> 16 & 255;
            out[i * 4 + 1] = c >> 8 & 255;
            out[i * 4 + 2] = c & 255;
            out[i * 4 + 3] = 255;
        }
    });
    return out;
}
export const hash = (s)=>[
        ...s
    ].reduce((n, c)=>n * 31 + c.charCodeAt(0) >>> 0, 7);
export function dice(seed) {
    let a = seed >>> 0;
    return ()=>{
        a = a + 0x6d2b79f5 >>> 0;
        let t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}
export function grain(x, y, k = 0) {
    let n = Math.imul(Math.floor(x), 374761393) + Math.imul(Math.floor(y), 668265263) + Math.imul(k, 2147483647);
    n = Math.imul(n ^ n >>> 13, 1274126177);
    return ((n ^ n >>> 16) >>> 0) / 4294967296;
}
export function blobs(x, y, size, k = 0) {
    const fx = x / size, fy = y / size, ix = Math.floor(fx), iy = Math.floor(fy), s = (t)=>t * t * (3 - 2 * t), u = s(fx - ix), v = s(fy - iy);
    const a = grain(ix, iy, k), b = grain(ix + 1, iy, k), c = grain(ix, iy + 1, k), d = grain(ix + 1, iy + 1, k);
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}
export function mix(a, b, t) {
    const f = (s)=>Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t);
    return f(16) << 16 | f(8) << 8 | f(0);
}
export const KINDS = [
    'oak',
    'cherry',
    'maple',
    'pine',
    'sunflower',
    'cactus'
];
const LEAF = {
    oak: [
        0x1f5a3d,
        0x2f7d43,
        0x4b9f49,
        0x7cc355,
        0xb6e071
    ],
    cherry: [
        0xa8447a,
        0xd4659a,
        0xf08fb8,
        0xfbb9d2,
        0xffe3ec
    ],
    maple: [
        0x8f2b2c,
        0xc2452d,
        0xe56b34,
        0xf79a45,
        0xffcb6b
    ],
    pine: [
        0x17453f,
        0x1f5f4d,
        0x2f7d5b,
        0x4f9f6a,
        0x86c98a
    ],
    sunflower: [
        0x2a6b35,
        0x3f8a3d,
        0x5cab47,
        0x86c957,
        0xb9e57a
    ],
    cactus: [
        0x1f6650,
        0x2c8560,
        0x41a46d,
        0x6cc685,
        0xa9e5a5
    ]
};
const DRY = [
    0x6b4a2a,
    0x93672f,
    0xb98a3d,
    0xd6ae58,
    0xe9cf86
];
const DEAD = [
    0x4b352b,
    0x65483a,
    0x806049,
    0x9d7c5f,
    0xb9997a
];
const BARK = [
    0x4a2c25,
    0x6b4130,
    0x8b5a3c,
    0xaf7b50,
    0xcf9f6c
];
const faded = (r, wilt)=>r.map((c, i)=>wilt === 0 ? c : wilt === 1 ? mix(c, DRY[i], 0.34) : wilt === 2 ? mix(c, DRY[i], 0.82) : DEAD[i]);
export const growth = (days)=>1 - Math.exp(-(Math.max(1, days) - 1) / 11);
export const PLANT = {
    w: 72,
    h: 84,
    x: 36,
    y: 76
};
function mound(p, x, y, wet, seed) {
    const r = wet ? [
        0x3c2620,
        0x4f3126,
        0x66402e,
        0x7d5239,
        0x95664a
    ] : [
        0x5a3a28,
        0x7a5034,
        0x966743,
        0xb28157,
        0xcb9d70
    ];
    p.oval(x, y + 1, 12, 5.4, r[0]);
    p.oval(x, y, 11, 4.6, (dx, dy)=>{
        const l = -dx * 0.5 - dy * 1.1 + (grain(dx * 11 + 40, dy * 9 + 40, seed) - 0.5) * 0.9;
        return r[l > 0.75 ? 4 : l > 0.2 ? 3 : l > -0.45 ? 2 : 1];
    });
}
function leaf(p, x, y, dir, size, r, droop) {
    for(let i = 0; i < size; i++){
        const t = i / Math.max(1, size - 1), yy = y - Math.round(i * (droop ? -0.7 : 0.45)), fat = size > 4 ? t > 0.15 && t < 0.85 ? 3 : 2 : t > 0 && t < 1 ? 2 : 1;
        for(let k = 0; k < fat; k++)p.set(x + dir * (i + 1), yy + k, r[k === 0 ? 4 : k === 1 ? 3 : 2]);
    }
}
function crown(p, clumps, ramp, seed) {
    const cy = clumps.reduce((n, c)=>n + c.y, 0) / clumps.length, reach = Math.max(6, ...clumps.map((c)=>Math.abs(c.y - cy) + c.r));
    for (const [i, c] of [
        ...clumps
    ].sort((a, b)=>a.y - b.y).entries()){
        for(let y = Math.floor(c.y - c.r - 1); y <= c.y + c.r + 1; y++)for(let x = Math.floor(c.x - c.r - 1); x <= c.x + c.r + 1; x++){
            const dx = (x - c.x) / c.r, dy = (y - c.y) / c.r, far = Math.hypot(dx, dy), lump = blobs(x + i * 17, y, 2.4, seed & 1023);
            if (far > 0.8 + lump * 0.34) continue;
            let l = -dx * 0.42 - dy * 0.72 - (y - cy) / reach * 0.42 + (lump - 0.5) * 0.95;
            if (far > 0.78 && dy > 0.1) l -= 0.55;
            p.set(x, y, ramp[l > 0.78 ? 4 : l > 0.3 ? 3 : l > -0.18 ? 2 : l > -0.62 ? 1 : 0]);
        }
    }
}
function trunk(p, x, y, h, w, lean, r) {
    for(let i = 0; i <= h; i++){
        const t = i / Math.max(1, h), flare = w > 2 && i < 3 ? 3 - i : 0, half = Math.max(1, Math.round(w * (1 - t * 0.45))) + flare, cx = x + Math.sin(t * 2.4) * lean;
        for(let k = 0; k < half; k++){
            const s = half === 1 ? 2 : k / (half - 1);
            p.set(Math.round(cx - half / 2) + k, y - i, r[half === 1 ? 1 : s < 0.25 ? 3 : s < 0.65 ? 2 : 1]);
        }
    }
    return {
        x: x + Math.sin(2.4) * lean,
        y: y - h
    };
}
function broadleaf(p, kind, seed, days, wilt, x, y) {
    const roll = dice(seed), g = growth(days), ramp = faded(LEAF[kind], wilt), bark = wilt === 3 ? BARK.map((c)=>mix(c, 0x6f6660, 0.4)) : BARK, lean = (roll() - 0.5) * 4;
    const tall = 11 + 50 * g;
    if (days <= 3) {
        const h = 9 + days * 4, bend = wilt ? 2 + wilt * 1.5 : lean * 0.4, green = faded(kind === 'cherry' ? LEAF.oak : LEAF[kind], wilt);
        const stem = (t)=>({
                x: x + bend * t * t,
                y: y - h * t + (wilt ? wilt * 1.4 * t * t : 0)
            });
        for(let i = 0; i <= h; i++){
            const s = stem(i / h);
            p.set(s.x, s.y, bark[i % 3 === 1 ? 3 : 2]);
            if (i < 3) p.set(s.x + 1, s.y, bark[1]);
        }
        for(let d = 0; d < days + (wilt === 3 ? -1 : 0); d++){
            const s = stem(0.95 - d * (days === 3 ? 0.3 : 0.38));
            const size = d === 0 ? 5 : 6 - d % 2;
            leaf(p, s.x, s.y + d % 2, -1, size, green, wilt);
            leaf(p, s.x, s.y - 1 + d % 2, 1, size - d % 2, green, wilt);
        }
        const tip = stem(1);
        p.set(tip.x, tip.y - 1, kind === 'cherry' ? faded(LEAF.cherry, wilt)[3] : green[4]);
        return;
    }
    const top = trunk(p, x, y, tall * 0.5, 1 + Math.round(6 * g), lean, bark), R = 3 + 15 * g, cx = top.x, cy = y - tall * 0.68;
    const count = Math.min(4 + Math.floor(days * 0.7), 15), clumps = [
        {
            x: cx,
            y: cy,
            r: R * 0.62
        }
    ];
    for(let i = 1; i < count; i++){
        const a = i * 2.399 + roll() * 0.7, d = Math.sqrt((i + 0.4) / 15) * (0.85 + roll() * 0.3);
        clumps.push({
            x: cx + Math.cos(a) * R * 1.12 * d,
            y: cy + Math.sin(a) * R * 0.84 * d + (wilt > 1 ? 2 : 0),
            r: Math.max(2.1, R * (0.36 + roll() * 0.16))
        });
    }
    for (const c of clumps)p.line(top.x, top.y + tall * 0.1, c.x, c.y, bark[1], g > 0.5 ? 2 : 1);
    const left = wilt === 3 ? clumps.filter((_, i)=>i % 3 === 1).map((c)=>({
            ...c,
            r: c.r * 0.72
        })) : wilt === 2 ? clumps.filter((_, i)=>i % 4 !== 3) : clumps;
    if (left.length) crown(p, left, ramp, seed);
    if (wilt < 2 && days >= 7) {
        const dot = kind === 'cherry' ? [
            0xffffff,
            0xfff0a8
        ] : kind === 'maple' ? [
            0xffe08a,
            0xffe08a
        ] : [
            0xffffff,
            0xffe27a
        ];
        for(let i = 0; i < Math.min(days, 26); i++){
            const c = clumps[i % clumps.length], px = Math.round(c.x + (roll() - 0.5) * c.r * 1.5), py = Math.round(c.y + (roll() - 0.6) * c.r * 1.3);
            if (p.get(px, py)) {
                p.set(px, py, dot[0]);
                if (i % 3 === 0 && p.get(px + 1, py)) p.set(px + 1, py, dot[1]);
            }
        }
    }
}
function pine(p, seed, days, wilt, x, y) {
    const roll = dice(seed), g = growth(days), ramp = faded(LEAF.pine, wilt), bark = BARK, tall = 11 + 53 * g, tiers = Math.min(2 + Math.floor(days / 2), 7), wide = 4 + 15 * g;
    trunk(p, x, y, tall * 0.5, 1 + Math.round(4 * g), 0, bark);
    for(let t = 0; t < tiers; t++){
        const f = t / tiers, base = y - tall * (0.16 + f * 0.64), high = tall * 0.84 / tiers + 4 + g * 4, half = wide * (1 - f * 0.78) * (0.92 + roll() * 0.16);
        if (wilt === 3 && t % 2) {
            p.line(x - half * 0.7, base, x, base - high * 0.5, bark[1]).line(x + half * 0.7, base, x, base - high * 0.5, bark[1]);
            continue;
        }
        for(let i = 0; i <= high; i++){
            const w = half * (1 - i / high), yy = Math.round(base - i);
            for(let dx = -Math.ceil(w); dx <= Math.ceil(w); dx++){
                const sag = Math.round(Math.abs(dx) / Math.max(1, half) * (wilt > 1 ? 4 : 2)), n = grain(dx + 50, t * 9 + i, seed & 255);
                if (Math.abs(dx) > w - n * 1.4) continue;
                const l = -dx / (half + 1) * 0.7 + i / high - 0.35 + (n - 0.5) * 0.8;
                p.set(x + dx, yy + sag, ramp[i < 2 ? n > 0.5 ? 0 : 1 : l > 0.75 ? 4 : l > 0.35 ? 3 : l > -0.1 ? 2 : 1]);
            }
        }
    }
    if (days >= 7 && wilt < 2) for(let i = 0; i < Math.min(days, 18); i++){
        const px = Math.round(x + (roll() - 0.5) * wide * 1.5), py = Math.round(y - tall * (0.25 + roll() * 0.5));
        if (p.get(px, py)) p.set(px, py, [
            0xff6b57,
            0xffd35c,
            0xffffff
        ][i % 3]);
    }
}
function sunflower(p, seed, days, wilt, x, y) {
    const roll = dice(seed), g = growth(days), ramp = faded(LEAF.sunflower, wilt), gold = faded([
        0xb5651d,
        0xe08a1e,
        0xf7b32b,
        0xffd23f,
        0xfff0a0
    ], wilt), stalks = days >= 18 ? 3 : days >= 9 ? 2 : 1;
    for(let s = stalks - 1; s >= 0; s--){
        const dir = s === 1 ? -1 : 1, h = (10 + 45 * g) * (s ? 0.66 + roll() * 0.1 : 1), off = s ? dir * (7 + roll() * 3) : 0, droop = wilt * (2 + g * 2.5), R = Math.min(9, 1.5 + days * 0.72) * (s ? 0.72 : 1);
        const at = (t)=>({
                x: x + off * Math.min(1, t * 1.6) + (wilt ? dir * droop * t * t * t : 0),
                y: y - h * t + (wilt ? droop * t * t * t : 0)
            });
        for(let i = 0; i <= h; i++){
            const q = at(i / h);
            p.set(q.x, q.y, ramp[2]);
            p.set(q.x + 1, q.y, ramp[i % 4 === 0 ? 1 : 0]);
        }
        for(let i = 0; i < Math.min(1 + Math.floor(days / 2), 5); i++){
            const q = at(0.16 + i * 0.15);
            leaf(p, q.x + (i % 2 ? 1 : 0), q.y, i % 2 ? 1 : -1, 3 + Math.round(g * 5), ramp, wilt);
        }
        const top = at(1);
        if (days < 4) {
            leaf(p, top.x, top.y, -1, 3, ramp, wilt);
            leaf(p, top.x + 1, top.y, 1, 3, ramp, wilt);
            continue;
        }
        for(let i = 0; i < 16; i++){
            const a = i / 16 * Math.PI * 2, r = R * (i % 2 ? 1 : 0.86);
            if (wilt === 3 && i % 3) continue;
            p.line(top.x, top.y, top.x + Math.cos(a) * r, top.y + Math.sin(a) * r, gold[i % 2 ? 3 : 2], R > 5 ? 2 : 1);
        }
        p.oval(top.x, top.y, Math.max(1, R * 0.52), Math.max(1, R * 0.52), (dx, dy)=>dx + dy < -0.5 ? 0x9a5a2c : grain(dx * 9 + 9, dy * 9 + 9) > 0.6 ? 0x5a2f1b : 0x74401f);
    }
}
function cactus(p, seed, days, wilt, x, y) {
    const roll = dice(seed), g = growth(days), ramp = faded(LEAF.cactus, wilt), side = roll() > 0.5 ? 1 : -1, h = 8 + 36 * g, w = 2.2 + 4.6 * g;
    const pipe = (x0, y0, y1, r)=>{
        for(let yy = y0; yy >= y1 - r; yy--){
            const cap = yy < y1 ? Math.sqrt(Math.max(0, 1 - ((y1 - yy) / r) ** 2)) : 1, half = Math.round(r * cap), sag = wilt > 1 ? Math.round(Math.sin(yy * 0.5) * 0.8) : 0;
            for(let dx = -half; dx <= half; dx++){
                const t = dx / (r + 0.01), rib = Math.round(dx + 20) % 3 === 0;
                p.set(x0 + dx + sag, yy, ramp[t < -0.55 ? 3 : t > 0.6 ? 0 : t > 0.25 ? 1 : rib ? 3 : 2]);
                if (rib && Math.round(yy) % 4 === 0 && half > 1) p.set(x0 + dx + sag, yy, ramp[4]);
            }
        }
    };
    const arm = (dir, from, up, out)=>{
        const r = Math.max(1, w * 0.58), ax = x + dir * (w + out);
        for(let i = 0; i <= w + out; i++)for(let k = -r; k <= r; k++)p.set(x + dir * i, y - from + k, ramp[k > r * 0.3 ? 1 : k < -r * 0.4 ? 3 : 2]);
        pipe(ax, y - from + 1, y - from - up, r);
    };
    if (days >= 5) arm(side, h * 0.42, h * 0.3 * Math.min(1, (days - 3) / 8), 2 + g * 4);
    if (days >= 9) arm(-side, h * 0.58, h * 0.22 * Math.min(1, (days - 7) / 8), 2 + g * 3);
    pipe(x, y, y - h, w);
    if (days === 1 || days >= 6 && wilt < 2) {
        const bloom = (bx, by)=>{
            for (const [dx, dy, c] of [
                [
                    0,
                    0,
                    0xffe27a
                ],
                [
                    -1,
                    0,
                    0xff6f9f
                ],
                [
                    1,
                    0,
                    0xff6f9f
                ],
                [
                    0,
                    -1,
                    0xff9fc0
                ],
                [
                    -1,
                    -1,
                    0xff9fc0
                ],
                [
                    1,
                    -1,
                    0xe5487f
                ]
            ])p.set(bx + dx, by + dy, c);
        };
        bloom(x, y - h - w);
        if (days >= 14) bloom(x + side * (w + 2 + g * 4), y - h * 0.72 - w);
    }
}
const EDGES = {
    oak: 0x12352c,
    cherry: 0x5c2450,
    maple: 0x521b24,
    pine: 0x0e2d2e,
    sunflower: 0x17402a,
    cactus: 0x123f37
};
export function plant(kind, seed, days, wilt, wet = wilt === 0) {
    const body = new Px(PLANT.w, PLANT.h), { x, y } = PLANT;
    if (kind === 'pine') pine(body, seed, days, wilt, x, y - 2);
    else if (kind === 'sunflower') sunflower(body, seed, days, wilt, x, y - 2);
    else if (kind === 'cactus') cactus(body, seed, days, wilt, x, y - 2);
    else broadleaf(body, kind, seed, days, wilt, x, y - 2);
    body.edge(wilt === 3 ? 0x33231f : mix(EDGES[kind], 0x4a3018, wilt * 0.3));
    const out = new Px(PLANT.w, PLANT.h);
    mound(out, x, y, wet, seed & 255);
    return out.stamp(body, 0, 0);
}
const ROCK = [
    [
        0x4b4a63,
        0x77758f,
        0xa3a0b8,
        0xc6c4d6,
        0xe9e8f2
    ],
    [
        0x564e52,
        0x857a7c,
        0xada2a0,
        0xcfc6c0,
        0xefe9e2
    ],
    [
        0x3f5263,
        0x66808f,
        0x93abb6,
        0xbad0d6,
        0xe2f0f1
    ]
];
function inside(shape, x, y, tall) {
    const c = Math.abs(x - 0.5) * 2;
    if (shape === 0) return y * tall > 0.5 - Math.sqrt(Math.max(0, 1 - c * c)) * 0.5;
    if (shape === 1) return y * tall > 0.62 * c ** 1.7;
    if (shape === 2) return c < 0.66 ? y * tall > 0.33 - Math.sqrt(Math.max(0, 1 - (c / 0.66) ** 2)) * 0.33 : y * tall > 0.3;
    return y * tall > (c > 0.72 ? 0.2 - (c - 0.72) * 0.2 : 0);
}
export function stone(seed, w = 22, h = 27, look = {}) {
    const p = new Px(w + 8, h + 8), shape = seed % 4, r = ROCK[(seed >>> 3) % 3], deep = Math.max(2, Math.round(w / 11)), k = seed & 255, tall = h / w, ox = 2, oy = 2, big = w > 30;
    const on = (x, y)=>x >= 0 && y >= 0 && x < w && y < h && inside(shape, (x + 0.5) / w, (y + 0.5) / h, tall);
    for(let y = 0; y < h; y++)for(let x = 0; x < w; x++)if (on(x, y)) for(let d = deep; d > 0; d--)p.set(ox + x + d, oy + y, r[y % 7 === 3 && d === 1 ? 0 : 1]);
    for(let y = 0; y < h; y++)for(let x = 0; x < w; x++){
        if (!on(x, y)) continue;
        const n = blobs(x, y, big ? 5 : 3, k), lit = !on(x - 1, y) || !on(x, y - 1), dark = !on(x + 1, y);
        p.set(ox + x, oy + y, r[lit ? 4 : dark ? 1 : n > (big ? 0.9 : 0.72) ? 3 : n < (big ? 0.08 : 0.2) ? 1 : n < 0.3 && !big ? 2 : big ? 3 - +(n < 0.3) : 2]);
    }
    if (!look.plain) {
        const mid = ox + w / 2, top = oy + h * 0.36;
        if (look.carved) for(let i = 0; i < 4; i++){
            const half = [
                0.28,
                0.18,
                0.3,
                0.22
            ][i] * w;
            for(let x = -half; x < half; x++)if (grain(x + 30, i, k) > 0.18) p.set(mid + x, top + i * 3, r[0]);
        }
        else {
            p.line(mid, top - 2, mid, top + 7, r[1]).line(mid - 3, top + 1, mid + 3, top + 1, r[1]);
        }
    }
    const moss = big ? look.old ? 0.3 : 0.05 : look.old ? 0.27 : 0.06;
    for(let y = 0; y < h; y++)for(let x = 0; x < w; x++)if (on(x, y) && (!big || y > h * 0.7) && blobs(x + 90, y, 4, k) * (0.45 + y / h * 0.75) > 0.86 - moss) p.set(ox + x, oy + y, grain(x, y, k) > 0.45 ? 0x4f9550 : 0x3a7746);
    if (look.old) {
        let cx = ox + w * (0.3 + k % 40 / 100);
        for(let y = 0; y < h * 0.42; y++){
            if (p.get(cx, oy + y)) p.set(cx, oy + y, r[0]);
            cx += grain(y, k) > 0.5 ? 1 : -0.6;
        }
    }
    return p.edge(0x252438);
}
export const GRAVE = {
    w: 40,
    h: 46,
    x: 20,
    y: 38
};
export function grave(seed, look = {}) {
    const p = new Px(GRAVE.w, GRAVE.h), s = stone(seed, 20, 25, look), r = look.fresh ? [
        0x3c2620,
        0x5b3a2a,
        0x74492f
    ] : [
        0x49402c,
        0x66583a,
        0x7b6a45
    ];
    p.oval(GRAVE.x, 40, 15, 5, r[0]).oval(GRAVE.x, 39, 14, 4, (dx, dy)=>grain(dx * 14 + 20, dy * 9 + 20, seed & 255) > 0.5 - dy * 0.3 ? r[2] : r[1]);
    p.stamp(s, GRAVE.x - 13, 9);
    for (const [x, c] of [
        [
            7,
            0x3f8f4a
        ],
        [
            9,
            0x62b356
        ],
        [
            29,
            0x3f8f4a
        ],
        [
            31,
            0x62b356
        ],
        [
            32,
            0x3f8f4a
        ]
    ])p.line(x, 41, x + (x < 20 ? -1 : 1), 37, c);
    if (look.carved && !look.old) {
        const c = [
            0xff7b9c,
            0xffd35c,
            0xffffff,
            0xff8a4c
        ][seed % 4];
        for (const x of [
            13,
            17,
            24
        ]){
            p.set(x, 39, 0x3f8f4a);
            p.set(x, 38, 0xffe9a0);
            p.set(x - 1, 37, c);
            p.set(x + 1, 37, c);
            p.set(x, 36, c);
        }
    }
    return p;
}
function picture(rows, colours) {
    const p = new Px(rows[0].length, rows.length);
    rows.forEach((row, y)=>[
            ...row
        ].forEach((ch, x)=>{
            if (ch !== '.') p.set(x, y, colours[ch]);
        }));
    return p;
}
const HAT = [
    '................',
    '.....######.....',
    '....#HHHHHH#....',
    '....#HHHHHh#....',
    '....#bbbbbb#....',
    '..##HHHHHHHH##..',
    '.#HHHHHHHHHHHH#.',
    '..#hhhhhhhhhh#..'
];
const FRONT = [
    ...HAT,
    '...#ssssssss#...',
    '...#sesssses#...',
    '...#sssssssS#...',
    '....#ssssSS#....',
    '...#ttottott#...',
    '..#ttoooooott#..',
    '..#stooooootS#..',
    '...#oooooooO#...',
    '...#ooo##ooO#...',
    '...#ooO##ooO#...',
    '...#kk#..#kk#...',
    '...###....###...'
];
const BACK = [
    ...HAT,
    '...#rrrrrrrr#...',
    '...#rrrrrrrr#...',
    '...#srrrrrrS#...',
    '....#ssssSS#....',
    '...#ttottott#...',
    '..#tttoootttt#..'.slice(0, 16),
    '..#stooooootS#..',
    '...#oooooooO#...',
    '...#ooo##ooO#...',
    '...#ooO##ooO#...',
    '...#kk#..#kk#...',
    '...###....###...'
];
const SIDE = [
    '................',
    '....######......',
    '...#HHHHHH#.....',
    '...#HHHHHh#.....',
    '...#bbbbbb#.....',
    '.##HHHHHHHH##...',
    '#HHHHHHHHHHHH#..',
    '.#hhhhhhhhhh#...',
    '...#rrssss#.....',
    '...#rrsses#.....',
    '...#rsssss#.....',
    '....#sssS#......',
    '....#otto#......',
    '...#oottto#.....',
    '...#ootsso#.....',
    '....#oooO#......'
];
const STAND = [
    '....#oooO#......',
    '....#ooOO#......',
    '....#kkkk#......',
    '....######......'
], STRIDE = [
    '....#oooO#......',
    '...#oo##oO#.....',
    '..#kk#..#kk#....',
    '..###...####....'
];
const COATS = [
    [
        0x3f6fb5,
        0x2c5190
    ],
    [
        0x7a4fa3,
        0x59377f
    ],
    [
        0x2f8a78,
        0x216658
    ],
    [
        0xb5483f,
        0x8a322f
    ]
], SKINS = [
    [
        0xf2c094,
        0xd79a6c
    ],
    [
        0xc98a5b,
        0xa66b42
    ],
    [
        0x8d5a3b,
        0x6b412a
    ],
    [
        0xffd9b5,
        0xe5b08a
    ]
];
export function gardener(seed, facing, frame) {
    const [o, O] = COATS[seed % 4], [s, S] = SKINS[(seed >>> 4) % 4];
    const colours = {
        '#': 0x2a1d2b,
        H: 0xf3cf74,
        h: 0xc99742,
        b: 0xd5321d,
        s,
        S,
        e: 0x2a1d2b,
        r: [
            0x5a3422,
            0x2b2330,
            0xa8552a,
            0x7b7480
        ][(seed >>> 7) % 4],
        t: 0xfff2dc,
        o,
        O,
        k: 0x5a3b2c
    };
    if (facing === 'side') return picture([
        ...SIDE,
        ...frame ? STRIDE : STAND
    ], colours);
    const rows = facing === 'up' ? BACK : FRONT, p = new Px(16, 20), still = picture(rows.map((r)=>r.padEnd(16, '.')), colours);
    for(let y = 0; y < 20; y++)for(let x = 0; x < 16; x++){
        const up = frame && y >= 16 && (frame === 1 ? x < 8 : x >= 8), c = still.get(x, up ? y + 1 : y);
        if (c) p.set(x, y, c);
    }
    return p;
}
export const can = ()=>picture([
        '....###.....',
        '...#...#....',
        '.######.#..#',
        '#ccccCC#.#c#',
        '#ccccCC##c#.',
        '#ccccCCcc#..',
        '#cccCCC##...',
        '.######.....'
    ], {
        '#': 0x2a1d2b,
        c: 0x8fc3d6,
        C: 0x5b93ab
    });
export const crow = (peck)=>picture(peck ? [
        '..........',
        '..........',
        '...####...',
        '..#kkkk#..',
        '.#kkkKkk#.',
        '#kk#kkkk#.',
        '##.##ekk#.',
        '....y##k#.',
        '...y..y#..'
    ] : [
        '......###.',
        '.....#kek#',
        '.....#kkyy',
        '..####kk#.',
        '.#kkKkkk#.',
        '#kkKkkk#..',
        '##.####...',
        '....y.y...',
        '....y.y...'
    ], {
        '#': 0x17131f,
        k: 0x2e2a3d,
        K: 0x4b4763,
        e: 0xffffff,
        y: 0xf0a63a
    });
export const butterfly = (open, c)=>picture(open ? [
        'ww.ww',
        'wwkww',
        '.wkw.',
        '.w.w.'
    ] : [
        '..w..',
        '..ww.',
        '..kw.',
        '..w..'
    ], {
        w: c,
        k: 0x2a1d2b
    });
export const ghost = (blink)=>picture([
        '....######....',
        '..##wwwwww##..',
        '.#wwwwwwwwww#.',
        '.#wwwwwwwwww#.',
        blink ? '#wwwwwwwwwwwg#' : '#wwkkwwwkkwwg#',
        '#wwkkwwwkkwwg#',
        '#wwwwwwwwwwwg#',
        '#wpwwwkkwwwpg#',
        '#wwwwwwwwwwwg#',
        '#wwwwwwwwwwwg#',
        '#wwwwwwwwwwgg#',
        '#wwgwwwgwwwgg#',
        '#wg#wwg#wwg#g#',
        '.#..#g#..#g.#.'
    ], {
        '#': 0x6f78a8,
        w: 0xf6f8ff,
        g: 0xcdd5f2,
        k: 0x3b3f63,
        p: 0xffb3c6
    });
const FONT = {
    '0': [
        7,
        5,
        5,
        5,
        7
    ],
    '1': [
        2,
        6,
        2,
        2,
        7
    ],
    '2': [
        7,
        1,
        7,
        4,
        7
    ],
    '3': [
        7,
        1,
        7,
        1,
        7
    ],
    '4': [
        5,
        5,
        7,
        1,
        1
    ],
    '5': [
        7,
        4,
        7,
        1,
        7
    ],
    '6': [
        7,
        4,
        7,
        5,
        7
    ],
    '7': [
        7,
        1,
        1,
        2,
        2
    ],
    '8': [
        7,
        5,
        7,
        5,
        7
    ],
    '9': [
        7,
        5,
        7,
        1,
        7
    ],
    A: [
        7,
        5,
        7,
        5,
        5
    ],
    D: [
        6,
        5,
        5,
        5,
        6
    ],
    E: [
        7,
        4,
        6,
        4,
        7
    ],
    I: [
        7,
        2,
        2,
        2,
        7
    ],
    L: [
        4,
        4,
        4,
        4,
        7
    ],
    V: [
        5,
        5,
        5,
        5,
        2
    ],
    ' ': [
        0,
        0,
        0,
        0,
        0
    ]
};
export function write(p, s, x, y, c) {
    for (const ch of s){
        (FONT[ch] ?? FONT[' ']).forEach((bits, j)=>{
            for(let i = 0; i < 3; i++)if (bits & 4 >> i) p.set(x + i, y + j, c);
        });
        x += 4;
    }
    return p;
}
export const wordWidth = (s)=>s.length * 4 - 1;
const WOOD = [
    0x4a2c25,
    0x6b4130,
    0x8b5a3c,
    0xaf7b50
];
export function sign(lines) {
    const w = Math.max(...lines.map(wordWidth)) + 10, h = lines.length * 8 + 5, p = new Px(w + 2, h + 11);
    p.rect(5, h, 3, 9, WOOD[1]).rect(w - 7, h, 3, 9, WOOD[1]);
    p.rect(1, 1, w, h, WOOD[2]).rect(1, 1, w, 1, WOOD[3]).rect(1, h, w, 1, WOOD[1]);
    for(let y = 3; y < h; y += 4)for(let x = 1; x < w; x++)if (grain(x / 5, y, 4) > 0.55) p.set(x, y, 0x7d4f35);
    lines.forEach((s, i)=>write(p, s, 1 + Math.round((w - wordWidth(s)) / 2), 4 + i * 8, 0xfff2dc));
    return p.edge(0x2a1d2b);
}
export const star = ()=>picture([
        '.....#.....',
        '....#w#....',
        '....#y#....',
        '.####y####.',
        '#wyyyyyyyo#',
        '.#wyyyyyo#.',
        '..#yyyyy#..',
        '..#yy#yo#..',
        '.#yy#.#oo#.',
        '.###.b.###.',
        '....#b#....',
        '....#b#....',
        '....#b#....',
        '....#b#....'
    ], {
        '#': 0x2a1d2b,
        y: 0xffd35c,
        w: 0xfff6cf,
        o: 0xe09a2b,
        b: 0x8b5a3c
    });
export function board(w, h) {
    const p = new Px(w + 2, h + 11);
    p.rect(6, h, 3, 9, WOOD[1]).rect(w - 8, h, 3, 9, WOOD[1]).rect(1, 1, w, h, WOOD[2]).rect(1, 1, w, 1, WOOD[3]).rect(1, h, w, 1, WOOD[1]);
    for(let y = 3; y < h; y += 4)for(let x = 1; x < w; x++)if (grain(x / 5, y, 4) > 0.55) p.set(x, y, 0x7d4f35);
    return p.edge(0x2a1d2b);
}
export function lamp() {
    const p = new Px(13, 36);
    p.rect(5, 12, 3, 20, 0x37354b).rect(5, 12, 1, 20, 0x5b5876).rect(3, 31, 7, 3, 0x37354b).rect(3, 31, 7, 1, 0x5b5876);
    p.rect(3, 4, 7, 7, 0xffd977).rect(5, 5, 3, 4, 0xfff6cf).rect(2, 2, 9, 2, 0x37354b).rect(5, 1, 3, 1, 0x37354b).rect(3, 11, 7, 1, 0x37354b);
    return p.edge(0x1f1c2e);
}
export function bench() {
    const p = new Px(28, 17);
    p.rect(2, 2, 24, 3, WOOD[3]).rect(2, 6, 24, 2, WOOD[2]).rect(1, 9, 26, 3, WOOD[3]).rect(1, 11, 26, 1, WOOD[1]).rect(4, 12, 3, 4, WOOD[0]).rect(21, 12, 3, 4, WOOD[0]).rect(4, 5, 2, 4, WOOD[1]).rect(22, 5, 2, 4, WOOD[1]);
    return p.edge(0x2a1d2b);
}
export function bush(seed, flowers = true) {
    const p = new Px(34, 26), roll = dice(seed);
    crown(p, Array.from({
        length: 6
    }, (_, i)=>({
            x: 8 + i * 3.6,
            y: 14 + i % 2 * 3 - (i === 2 || i === 3 ? 3 : 0),
            r: 5 + roll() * 2
        })), LEAF.oak, seed);
    if (flowers) for(let i = 0; i < 7; i++){
        const x = Math.round(5 + roll() * 23), y = Math.round(8 + roll() * 11);
        if (p.get(x, y)) {
            const c = [
                0xff8fb5,
                0xffffff,
                0xffd35c
            ][seed % 3];
            p.set(x, y, c);
            p.set(x + 1, y, c);
            p.set(x, y + 1, mix(c, 0x8a2b55, 0.25));
        }
    }
    return p.edge(EDGES.oak);
}
export function fence() {
    const p = new Px(16, 24);
    p.rect(0, 8, 16, 2, 0x3a3850).rect(0, 18, 16, 2, 0x3a3850);
    for (const x of [
        1,
        5,
        9,
        13
    ])p.rect(x, 4, 2, 19, 0x3a3850).rect(x, 4, 1, 19, 0x68658a).rect(x, 2, 2, 2, 0xd9b45a).set(x, 1, 0xf6dd94);
    return p;
}
export function pillar() {
    const p = new Px(18, 42), r = ROCK[0];
    for(let y = 9; y < 40; y++)for(let x = 3; x < 15; x++){
        const row = Math.floor((y - 9) / 6), joint = (y - 9) % 6 === 5 || (x + row * 3) % 6 === 0;
        p.set(x, y, joint ? r[1] : x < 5 ? r[4] : x > 12 ? r[1] : grain(x, y, 9) > 0.8 ? r[3] : r[2]);
    }
    p.rect(1, 7, 16, 3, r[3]).rect(1, 7, 16, 1, r[4]).oval(9, 4, 4, 3.6, (dx, dy)=>r[dx + dy < -0.4 ? 4 : dx + dy < 0.5 ? 3 : 1]);
    return p.edge(0x252438);
}
export function hut() {
    const p = new Px(84, 82), wall = ROCK[1];
    for(let y = 40; y < 78; y++)for(let x = 11; x < 73; x++){
        const row = Math.floor((y - 40) / 6), joint = (y - 40) % 6 === 5 || (x + row % 2 * 6) % 12 === 0;
        p.set(x, y, joint ? wall[1] : x < 14 ? wall[4] : x > 68 ? wall[1] : blobs(x, y, 5, 3) > 0.6 ? wall[3] : wall[2]);
    }
    const roof = [
        0x5b2640,
        0x7f3350,
        0xa4485f,
        0xc76a72
    ];
    for(let y = 10; y < 45; y++){
        const half = 20 + (y - 10) / 35 * 20;
        for(let x = 42 - half; x <= 42 + half; x++){
            const row = Math.floor((y - 10) / 5), t = (Math.round(x) + row % 2 * 4) % 8;
            p.set(x, y, (y - 10) % 5 === 4 ? roof[0] : t === 0 ? roof[1] : (y - 10) % 5 === 0 ? roof[3] : x > 42 + half * 0.55 ? roof[1] : roof[2]);
        }
    }
    p.rect(21, 8, 43, 3, roof[1]).rect(21, 8, 43, 1, roof[3]);
    p.rect(56, 1, 9, 15, wall[2]).rect(56, 1, 2, 15, wall[4]).rect(63, 1, 2, 15, wall[1]).rect(55, 0, 11, 3, wall[3]);
    p.rect(34, 52, 16, 26, WOOD[0]).rect(36, 54, 12, 24, WOOD[2]).rect(40, 54, 1, 24, WOOD[1]).rect(44, 54, 1, 24, WOOD[1]).rect(45, 66, 2, 2, 0xffd35c).rect(32, 77, 20, 3, wall[3]);
    for (const x of [
        18,
        56
    ])p.rect(x - 1, 53, 12, 13, WOOD[0]).rect(x, 54, 10, 10, 0xffd977).rect(x + 1, 55, 4, 4, 0xfff2bd).rect(x + 4, 54, 2, 10, WOOD[1]).rect(x, 58, 10, 1, WOOD[1]).rect(x - 2, 65, 14, 2, WOOD[3]);
    return p.edge(0x2a1d2b);
}
export function well() {
    const p = new Px(40, 44), r = ROCK[0];
    p.rect(7, 12, 3, 22, WOOD[2]).rect(30, 12, 3, 22, WOOD[1]).rect(9, 17, 22, 2, WOOD[3]).line(20, 19, 20, 27, 0xe9dcc0);
    for(let y = 0; y < 11; y++){
        const half = 6 + y * 1.25;
        for(let x = -half; x <= half; x++)p.set(20 + x, 3 + y, y % 4 === 3 ? 0x5b2640 : x > half * 0.5 ? 0x7f3350 : 0xa4485f);
    }
    p.oval(20, 30, 15, 5, r[3]).oval(20, 30, 12, 3.4, 0x28405e).rect(16, 29, 6, 1, 0x6fb4d4);
    for(let y = 31; y < 42; y++)for(let x = 5; x <= 35; x++){
        const dx = (x - 20) / 15;
        if (y < 30 + 5 * Math.sqrt(Math.max(0, 1 - dx * dx)) || y > 37 + 5 * Math.sqrt(Math.max(0, 1 - dx * dx))) continue;
        p.set(x, y, y % 5 === 0 || (x + Math.floor(y / 5) % 2 * 4) % 8 === 0 ? r[1] : dx < -0.5 ? r[4] : dx > 0.55 ? r[1] : r[2]);
    }
    return p.edge(0x252438);
}
export function lily(seed) {
    const p = new Px(13, 9);
    p.oval(6, 5, 5, 3, (dx, dy)=>dx > 0.2 && Math.abs(dy) < 0.28 ? -1 : dy < -0.2 ? 0x7cc96a : 0x4fa457);
    if (seed % 2) {
        p.set(5, 3, 0xff9fc0);
        p.set(7, 3, 0xff9fc0);
        p.set(6, 2, 0xffffff);
        p.set(6, 3, 0xffe27a);
    }
    return p;
}
