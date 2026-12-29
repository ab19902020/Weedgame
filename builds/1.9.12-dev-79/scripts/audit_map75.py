#!/usr/bin/env python3
"""
Full-map quantitative audit of Run the County (network.bin + all 6,035 world/tiles/*.bin):
1. Road / footpath / bridge network topology (unjoined footpath dead-ends, height jumps, water crossings).
2. Tile-by-tile scan of:
   - paveC / pathC / plazaC / roadC polygon counts & height/level transitions to grass & roads
   - Footpaths crossing water (lc === 4) WITH vs WITHOUT bridges or auto-footbridges (especially narrow streams < 8m!)
   - Riverbank railings (narrow wtP) intersecting footpaths / pavements / bridges!
   - OSM walls/fences (wlC/wlM) crossing footpaths or trapping paths along rivers!
   - Bridge decks (brM/brP) & auto-footbridges elevation gaps at ends.
"""
import array
import json
import math
import os
import struct
import zlib
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor

WWW = "/home/antigravity/work/dev72_work/extracted/assets/www"


def load_gct(path):
    raw = zlib.decompress(open(path, "rb").read())
    assert raw[:4] == b"GCT1"
    jlen = struct.unpack_from("<I", raw, 4)[0]
    hdr = json.loads(raw[8 : 8 + jlen].decode())
    base = (8 + jlen + 3) & ~3
    tc_map = {"f4": "f", "i4": "i", "u4": "I", "u2": "H", "i2": "h", "u1": "B", "i1": "b"}
    arrs = {}
    for k, (t, off, cnt) in hdr["arrays"].items():
        a = array.array(tc_map[t])
        sz = a.itemsize * cnt
        a.frombytes(raw[base + off : base + off + sz])
        arrs[k] = a
    return hdr, arrs


def audit_network():
    hdr, A = load_gct(os.path.join(WWW, "world/network.bin"))
    classes = hdr["classes"]
    cls, flags, pav, width = A["cls"], A["flags"], A["pav"], A["width"]
    ea, eb, pstart, pcount, pts, nodes = A["ea"], A["eb"], A["pstart"], A["pcount"], A["pts"], A["nodes"]
    n_edges = len(cls)
    n_nodes = len(nodes) // 3
    walk_names = {"footway", "path", "pedestrian", "steps", "cycleway", "bridleway", "track", "corridor"}
    foot_names = {"footway", "path", "pedestrian", "steps", "cycleway", "bridleway", "corridor"}
    walk_cls = {i for i, c in enumerate(classes) if c in walk_names}
    foot_cls = {i for i, c in enumerate(classes) if c in foot_names}

    print(f"=== NETWORK.BIN AUDIT: {n_edges:,} edges, {n_nodes:,} nodes ===")
    by_cls = Counter()
    by_cls_br = Counter()
    by_cls_pav = Counter()
    for e in range(n_edges):
        c = classes[cls[e]]
        by_cls[c] += 1
        if flags[e] & 4:
            by_cls_br[c] += 1
        if pav[e]:
            by_cls_pav[c] += 1
    for c, cnt in by_cls.most_common():
        print(f"  {c:16s}: {cnt:6d} | bridges={by_cls_br[c]:4d} | pav={by_cls_pav[c]:6d}")

    # Degree & dead-end unjoined check
    deg_w = [0] * n_nodes
    deg_f = [0] * n_nodes
    deg_d = [0] * n_nodes
    for e in range(n_edges):
        is_f = cls[e] in foot_cls
        is_w = (cls[e] in walk_cls) or (pav[e] and not (flags[e] & 8))
        is_d = bool(flags[e] & 16)
        a, b = ea[e], eb[e]
        if is_w:
            deg_w[a] += 1
            deg_w[b] += 1
        if is_f:
            deg_f[a] += 1
            deg_f[b] += 1
        if is_d:
            deg_d[a] += 1
            deg_d[b] += 1

    # Spatial grid of all walkable nodes + walkable segments
    ngrid = defaultdict(list)
    for n in range(n_nodes):
        if deg_w[n] > 0:
            gx = math.floor(nodes[n * 3] / 16)
            gz = math.floor(nodes[n * 3 + 2] / 16)
            ngrid[(gx, gz)].append(n)

    foot_dead = [n for n in range(n_nodes) if deg_f[n] == 1 and deg_w[n] == 1]
    near_2m = near_6m = near_12m = y_jump_30 = y_jump_100 = 0
    for n in foot_dead:
        x, y, z = nodes[n * 3], nodes[n * 3 + 1], nodes[n * 3 + 2]
        gx, gz = math.floor(x / 16), math.floor(z / 16)
        best = 99.0
        by = 0.0
        for ox in (-1, 0, 1):
            for oz in (-1, 0, 1):
                for m in ngrid.get((gx + ox, gz + oz), ()):
                    if m == n:
                        continue
                    d = math.hypot(nodes[m * 3] - x, nodes[m * 3 + 2] - z)
                    if 0.05 < d < best:
                        best = d
                        by = abs(nodes[m * 3 + 1] - y)
        if best < 2.0:
            near_2m += 1
        if best < 6.0:
            near_6m += 1
            if by > 0.3:
                y_jump_30 += 1
            if by > 1.0:
                y_jump_100 += 1
        if best < 12.0:
            near_12m += 1
    print(f"\nFootpath dead-ends (deg_w==1): {len(foot_dead):,}")
    print(f"  Unjoined within <2m of another walkable node : {near_2m:,}")
    print(f"  Unjoined within <6m of another walkable node : {near_6m:,} (|dy|>0.3m: {y_jump_30:,}, |dy|>1.0m: {y_jump_100:,})")
    print(f"  Unjoined within <12m of another walkable node: {near_12m:,}")

    # Build per-tile footpath edge index for tile scan
    tile_foot = defaultdict(list)
    for e in range(n_edges):
        if (flags[e] & 12) or (flags[e] & 16):
            continue
        if cls[e] not in foot_cls:
            continue
        ps, pc = pstart[e], pcount[e]
        if pc < 2:
            continue
        tiles_seen = set()
        segs = []
        for i in range(pc - 1):
            o0, o1 = (ps + i) * 3, (ps + i + 1) * 3
            x0, y0, z0 = pts[o0], pts[o0 + 1], pts[o0 + 2]
            x1, y1, z1 = pts[o1], pts[o1 + 1], pts[o1 + 2]
            segs.append((x0, y0, z0, x1, y1, z1))
            t0 = (math.floor(x0 / 256), math.floor(z0 / 256))
            t1 = (math.floor(x1 / 256), math.floor(z1 / 256))
            tiles_seen.add(t0)
            tiles_seen.add(t1)
        for tk in tiles_seen:
            tile_foot[tk].append((e, width[e], segs))

    # Also check bridge endpoints vs connecting ground edges!
    br_y_jumps = []
    node_ground_y = defaultdict(list)
    node_br_y = defaultdict(list)
    for e in range(n_edges):
        ps, pc = pstart[e], pcount[e]
        if pc < 2:
            continue
        ya, yb = pts[ps * 3 + 1], pts[(ps + pc - 1) * 3 + 1]
        if flags[e] & 4:
            node_br_y[ea[e]].append((e, ya, classes[cls[e]]))
            node_br_y[eb[e]].append((e, yb, classes[cls[e]]))
        elif not (flags[e] & 8):
            node_ground_y[ea[e]].append(ya)
            node_ground_y[eb[e]].append(yb)
    for n, brs in node_br_y.items():
        gs = node_ground_y.get(n)
        if not gs:
            continue
        g_med = sorted(gs)[len(gs) // 2]
        for e, by, c in brs:
            dy = abs(by - g_med)
            if dy > 0.2:
                br_y_jumps.append((dy, c, e))
    br_y_jumps.sort(reverse=True)
    print(f"\nBridge-to-ground endpoint height mismatches (>0.2m): {len(br_y_jumps):,}")
    if br_y_jumps:
        print(f"  >0.5m: {sum(x[0]>0.5 for x in br_y_jumps)}, >1.0m: {sum(x[0]>1.0 for x in br_y_jumps)}, max={br_y_jumps[0]}")

    return tile_foot


def scan_tile(args):
    path, foot_edges = args
    hdr, A = load_gct(path)
    ix, iz = hdr["ix"], hdr["iz"]
    ox, oz, hmin = ix * 256.0, iz * 256.0, hdr["hmin"]
    lc = A["lc"]
    h = A["h"]
    wl = A.get("wl")

    def get_lc(lx, lz):
        cx = max(0, min(127, int(lx) >> 1))
        cz = max(0, min(127, int(lz) >> 1))
        return lc[cz * 128 + cx]

    def get_h(lx, lz):
        gx = max(0.0, min(63.999, lx / 4.0))
        gz = max(0.0, min(63.999, lz / 4.0))
        x0, z0 = int(gx), int(gz)
        return hmin + h[z0 * 65 + x0] / 100.0

    res = {
        "pave_polys": len(A.get("paveP", ())),
        "path_polys": len(A.get("pathP", ())),
        "road_polys": len(A.get("roadP", ())),
        "water_polys": len(A.get("wtP", ())),
        "walls": len(A.get("wlM", ())) // 3,
        "bridges": len(A.get("brM", ())) // 4,
        "foot_water_runs": 0,
        "foot_water_no_auto_narrow": 0,  # stream < 8m wide -> auto-footbridge SKIPS it!
        "foot_water_no_auto_short": 0,   # < 3m -> skipped!
        "foot_water_no_auto_edge": 0,    # crosses tile edge -> skipped!
        "foot_along_water": 0,           # footpath running within 4m of river/stream (exposed to rail72!)
        "pave_grass_edges": 0,           # pavement polygon edges bordering grass (gets 17cm vertical kerb!)
        "pave_path_edges": 0,            # pavement polygon edges bordering path (gets 10cm kerb cliff!)
        "pave_road_edges": 0,            # pavement polygon edges bordering road
        "wl_cross_foot": 0,              # OSM wall/fence segments crossing a footpath/lc=10
        "tile": f"{ix}_{iz}",
    }

    # 1. Check pavement polygon edges bordering grass vs road vs path
    pC, pR, pP = A.get("paveC", ()), A.get("paveR", ()), A.get("paveP", ())
    ci = ri = 0
    for nrings in pP:
        for _ in range(nrings):
            npts = pR[ri]; ri += 1
            ring = [(pC[(ci + k) * 2] / 10.0, pC[(ci + k) * 2 + 1] / 10.0) for k in range(npts)]
            ci += npts
            for k in range(npts):
                ax, az = ring[k]
                bx, bz = ring[(k + 1) % npts]
                L = math.hypot(bx - ax, bz - az)
                if L < 1.0:
                    continue
                mx, mz = (ax + bx) * 0.5, (az + bz) * 0.5
                nx, nz = -(bz - az) / L, (bx - ax) / L
                c1 = get_lc(mx + nx * 1.2, mz + nz * 1.2)
                c2 = get_lc(mx - nx * 1.2, mz - nz * 1.2)
                outside = c1 if c2 in (2, 12) else c2
                if outside in (0, 6, 7, 8, 11, 13, 14, 15):
                    res["pave_grass_edges"] += 1
                elif outside == 10:
                    res["pave_path_edges"] += 1
                elif outside == 1:
                    res["pave_road_edges"] += 1

    # 2. Check footpaths crossing water & running alongside water (rivers/streams)
    has_water = len(A.get("wtP", ())) > 0
    if has_water and foot_edges:
        for e, w, segs in foot_edges:
            # Resample at 1m just like worker.js auto-footbridge logic
            T = []
            for x0, y0, z0, x1, y1, z1 in segs:
                lx0, lz0, lx1, lz1 = x0 - ox, z0 - oz, x1 - ox, z1 - oz
                U = math.hypot(lx1 - lx0, lz1 - lz0)
                if U < 0.01:
                    continue
                Z = max(1, math.ceil(U))
                ux, uz = (lx1 - lx0) / U, (lz1 - lz0) / U
                for j in range(Z):
                    st = j / Z
                    T.append((lx0 + (lx1 - lx0) * st, lz0 + (lz1 - lz0) * st, ux, uz))
            if not T:
                continue
            # Check river-adjacent footpaths (within 3m of lc===4)
            along = 0
            for px, pz, ux, uz in T[::2]:
                if 2 <= px <= 254 and 2 <= pz <= 254 and get_lc(px, pz) != 4:
                    if get_lc(px - uz * 2.5, pz + ux * 2.5) == 4 or get_lc(px + uz * 2.5, pz - ux * 2.5) == 4:
                        along += 1
            if along >= 2:
                res["foot_along_water"] += 1

            # Check water crossings
            i = 0
            while i < len(T):
                px, pz, ux, uz = T[i]
                if not (0 <= px < 256 and 0 <= pz < 256 and get_lc(px, pz) == 4):
                    i += 1
                    continue
                j = i
                while j + 1 < len(T) and 0 <= T[j + 1][0] < 256 and 0 <= T[j + 1][1] < 256 and get_lc(T[j + 1][0], T[j + 1][1]) == 4:
                    j += 1
                B = max(0, i - 2)
                X = min(len(T) - 1, j + 2)
                W = X - B
                mid = T[(i + j) >> 1]
                res["foot_water_runs"] += 1
                if W < 3:
                    res["foot_water_no_auto_short"] += 1
                elif mid[0] < 4 or mid[1] < 4 or mid[0] >= 252 or mid[1] >= 252 or B == 0 or X == len(T) - 1:
                    res["foot_water_no_auto_edge"] += 1
                else:
                    # Does worker.js [2.5, 4] perpendicular water check reject it?
                    ok_wide = True
                    for side in (1, -1):
                        for V in (2.5, 4.0):
                            tx = mid[0] - mid[3] * V * side
                            tz = mid[1] + mid[2] * V * side
                            if tx < 0 or tz < 0 or tx >= 256 or tz >= 256 or get_lc(tx, tz) != 4:
                                ok_wide = False
                    if not ok_wide:
                        res["foot_water_no_auto_narrow"] += 1
                i = j + 1

    # 3. Check OSM walls/fences on lc===10 (footpath) or lc===2 (pavement)
    wlC, wlM = A.get("wlC", ()), A.get("wlM", ())
    di = 0
    for r in range(0, len(wlM), 3):
        cnt, typ, ht = int(wlM[r]), int(wlM[r + 1]), wlM[r + 2]
        if typ != 6:
            for k in range(cnt):
                px = wlC[(di + k) * 2] / 10.0
                pz = wlC[(di + k) * 2 + 1] / 10.0
                if 0 <= px < 256 and 0 <= pz < 256 and get_lc(px, pz) == 10:
                    res["wl_cross_foot"] += 1
                    break
        di += cnt

    return res


def main():
    tile_foot = audit_network()
    tdir = os.path.join(WWW, "world/tiles")
    files = sorted(os.listdir(tdir))
    jobs = []
    for f in files:
        if not f.endswith(".bin"):
            continue
        ix, iz = map(int, f[:-4].split("_"))
        jobs.append((os.path.join(tdir, f), tile_foot.get((ix, iz), [])))

    print(f"\n=== SCANNING ALL {len(jobs):,} WORLD TILES ===")
    totals = Counter()
    tiles_with_water = 0
    tiles_with_foot_along_water = 0
    tiles_with_unbridged_stream = 0
    worst_river_tiles = []

    with ProcessPoolExecutor(max_workers=os.cpu_count() or 4) as ex:
        for r in ex.map(scan_tile, jobs, chunksize=64):
            for k, v in r.items():
                if k != "tile":
                    totals[k] += v
            if r["water_polys"]:
                tiles_with_water += 1
            if r["foot_along_water"]:
                tiles_with_foot_along_water += 1
                worst_river_tiles.append((r["foot_along_water"], r["foot_water_runs"], r["tile"]))
            if r["foot_water_no_auto_narrow"] or r["foot_water_no_auto_short"]:
                tiles_with_unbridged_stream += 1

    print(f"Tiles with water polygons        : {tiles_with_water:,} / {len(jobs):,}")
    print(f"Tiles with footpaths along water : {tiles_with_foot_along_water:,}")
    print(f"Tiles with unbridged stream paths: {tiles_with_unbridged_stream:,}")
    for k in [
        "road_polys", "pave_polys", "path_polys", "water_polys", "walls", "bridges",
        "pave_road_edges", "pave_grass_edges", "pave_path_edges",
        "foot_along_water", "foot_water_runs", "foot_water_no_auto_narrow",
        "foot_water_no_auto_short", "foot_water_no_auto_edge", "wl_cross_foot"
    ]:
        print(f"  {k:28s}: {totals[k]:,}")
    worst_river_tiles.sort(reverse=True)
    print("\nTop 15 riverbank-footpath hotspot tiles (along, crossings, tile):")
    for item in worst_river_tiles[:15]:
        print(" ", item)


if __name__ == "__main__":
    main()
