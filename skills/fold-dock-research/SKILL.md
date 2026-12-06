---
name: fold-dock-research
description: Use Helix Atlas to predict comparative folds of human carbonic anhydrase I or II, dock acetazolamide or brinzolamide, inspect binding poses, or reproduce and compare runs.
---

# Fold and dock in Helix Atlas

Use `list_fold_dock_inputs` with `{}` for the current protein, template, receptor and ligand choices. Open the interactive workspace with `open_laboratory` and `{"view":"discovery"}` when the user wants to inspect structures, save a run or export its coordinates.

1. Call `predict_protein_fold` with a `target` of `CA1` or `CA2` and a `mode` of `consensus` or `single`. Report the template IDs, modeled coverage, and Cα RMSD in ångströms against the held-out X-ray structure.
2. Call `dock_candidate` using the same `target` and `mode`, `receptor` set to `computed-fold`, and a catalog `ligand`. Match the fold's coordinate signature to the docking result. Use `experimental` for a requested deposited-receptor comparison. Either tool accepts `detail` set to `summary` or `coordinates`.
3. For a candidate or receptor comparison, pass two to four configurations to `compare_docking_runs` in its `runs` array. A reproducible two-candidate comparison uses this input.

```json
{"runs":[{"target":"CA2","mode":"consensus","receptor":"computed-fold","ligand":"acetazolamide","seed":17,"samples":400,"limit":5},{"target":"CA2","mode":"consensus","receptor":"computed-fold","ligand":"brinzolamide","seed":17,"samples":400,"limit":5}]}
```

Record the model version, coordinate signature, target, mode, receptor, ligand, random seed, initial trial count and retained pose limit. A lower score indicates a lower geometric penalty in arbitrary units. Report zinc distances and available crystal-pose RMSDs in ångströms. Use the returned ranking for a shared receptor and present different receptors side by side. Binding affinity and selectivity require independent measurements.

## Related analyses

For a residue-level mobility proxy, call `predict_protein_flexibility` for CA I or CA II. Use `detail:"profile"` to inspect residue estimates alongside available held-out crystallographic B-factor measurements. Include the baseline error, model error, and crystal structure used for comparison.

For a physicochemical structure search, call `explore_molecular_candidates` with `mode:"branched"`, a target molar mass, a target carbon branch count, a branch weight and a search budget. Inspect the returned neutral alcohol graphs and objective components. For the ten measured linear alcohols, use `predict_compound_property` to estimate boiling temperature and report the leave-one-compound-out error.
