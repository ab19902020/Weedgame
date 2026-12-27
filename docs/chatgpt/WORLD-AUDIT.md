# World and stadium handover

Based on main c7f244bb, Run the County 1.8.97 dev-64. Review the branch, merge the source and rebuild before testing or packaging. The generated files in game/www are deliberately unchanged in Git.

```sh
game/build.sh
node game/tools/world-audit.cjs
```

## Terrain

The initial scan identified nine exposed foundations and one wall top reaching terrain in Bristol. The ten exceptions in edges67.js use tile, first vertex and class to match the footprint. They extend walls below the downhill edge or raise the roof line while retaining the entrance threshold. Stair sides now sample the pavement at all four corners of each step. Handles on paired doors follow raised thresholds.

The repeat scan covered 6,035 tiles and 191,269 records, including 21,411 across tile boundaries. It found zero flags in each region.

| Region | Records | Cross-tile |
| --- | ---: | ---: |
| County | 87,032 | 8,461 |
| London | 35,593 | 5,455 |
| Manchester | 20,206 | 2,263 |
| Liverpool | 16,519 | 1,820 |
| Bristol | 31,919 | 3,412 |

The tool instruments the built worker in memory at near detail with packaged roads and interior sites. It samples the outside ring at intervals of at most one metre. It flags wall bottoms over 5 cm above the lowest sample or wall tops within 20 cm of, or below, the highest sample. This permits normal cut-in on hills. It does not inspect every window, internal courtyard, dynamic road overlay, collision or distant silhouette. Recheck the exceptions after regenerating tiles.

## Visual review route

1. Old Trafford, centre x -5246.45, z -13761.79. Orbit both south corners from the railway and pitch. Check the new facade returns, roof panels and braces, then the northern stair towers and cantilever seams. Try the shop entrance and tunnel.
2. Manchester bowl and Liverpool dock stadium. Check rear seating closures, leading roof lattice and ribs. At Anfield check the stand edges, gantries and lamps. At Reading check the plinth and entrance canopies.
3. Check Manchester tower fins, London stonework and towers, Liverpool dock warehouses and Bristol bonded warehouses. Inspect the bronze figures from street level. Details use the existing mesh batches.
4. Check Bristol tile -57_-21 and the other nine tiles in edges67.js from both sides of each street. Test entry and destruction on a slope.

## Verification and limits

Build and syntax checks passed. A separate temporary test ran the building mesh stage for the ten affected tiles. A CPU geometry check exercised 230 landmark groups, 987 volume sets and 1,155 supported street objects using placeholder shaders and signs. Three bowl records share a mesh and the two Tower Bridge towers use the bridge builder. An overhead geometry projection was inspected for Old Trafford.

No on-device drive-through, multiplayer, Android performance or live lighting test was performed. The scan cannot certify visual completeness of every model. Check frame times at stadiums and on busy streets before release. No APK or deployment is included.
