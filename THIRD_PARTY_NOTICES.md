# Helix Atlas licensing and attribution

The original Helix Atlas application code, research algorithms, training and preparation scripts, and original documentation are licensed under the Apache License, Version 2.0. The license text accompanies the source in `LICENSE`. The following materials carry their own terms. [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0)

## Protein sequences

The canonical human carbonic anhydrase I and II sequences come from the UniProt Consortium. Helix Atlas converts the two FASTA records into compact JavaScript data, aligns the sequences with human homologs and generates comparative models. UniProt licenses copyrightable portions of the database under CC BY 4.0 and disclaims warranties regarding the data. [P00915](https://www.uniprot.org/uniprotkb/P00915/entry) · [P00918](https://www.uniprot.org/uniprotkb/P00918/entry) · [UniProt license and disclaimer](https://rest.uniprot.org/help/license) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## Experimental structures and chemical components

The Worldwide Protein Data Bank distributes PDB archive data under CC0 1.0. The entry records identify the depositors and primary structure publications. Helix Atlas extracts coordinates, atom identities, displacement factors and experimental metadata. It calculates contacts, dynamics and other derived values from those selections. [wwPDB usage policy](https://www.wwpdb.org/about/usage-policies) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

| Source records | Material used |
| --- | --- |
| [1UBQ](https://doi.org/10.2210/pdb1UBQ/pdb) | Human ubiquitin Cα coordinates, residue identities, secondary structure assignments and crystallographic displacement factors. |
| [1TUP](https://doi.org/10.2210/pdb1TUP/pdb), [1URN](https://doi.org/10.2210/pdb1URN/pdb) | Selected protein–DNA and protein–RNA traces and heavy-atom interfaces. |
| [3D0N](https://doi.org/10.2210/pdb3D0N/pdb), [3MDZ](https://doi.org/10.2210/pdb3MDZ/pdb) | Human carbonic anhydrase XIII and VII, independent templates for comparative modeling. The Helix Atlas residue-flexibility regression trains on their chain A Cα displacement factors and uses 1AZM and 3HS4 for held-out evaluation. |
| [1AZM](https://doi.org/10.2210/pdb1AZM/pdb), [3HS4](https://doi.org/10.2210/pdb3HS4/pdb), [4M2R](https://doi.org/10.2210/pdb4M2R/pdb) | Human enzyme structures for geometry comparisons and docking. The Helix Atlas pose-error network was fit to generated displacements of the deposited 3HS4 ligand; the training script and reference are included. |
| [AZM](https://www.rcsb.org/ligand/AZM), [BZ1](https://www.rcsb.org/ligand/BZ1) | Ideal isolated ligand coordinates, atom identities and bonds from the wwPDB Chemical Component Dictionary. [Dictionary documentation](https://www.wwpdb.org/data/ccd) |

## AlphaFold structure prediction

Helix Atlas uses the archived human hemoglobin subunit alpha model AF-P69905-F1, file version 6, from the AlphaFold Protein Structure Database, operated by EMBL-EBI and Google DeepMind. The deposited file carries the notice “AlphaFold Data, Copyright (2021) DeepMind Technologies Limited.” The current database attribution page credits DeepMind Technologies Limited for its 2022 AlphaFold data. The data is available under CC BY 4.0. Helix Atlas selects the Cα coordinates and per-residue pLDDT values, converts them to JavaScript, and computes confidence summaries. This theoretical model is supplied as is. [Model record](https://alphafold.ebi.ac.uk/entry/P69905) · [Source PDB file](https://alphafold.ebi.ac.uk/files/AF-P69905-F1-model_v6.pdb) · [Database license, attribution and disclaimer](https://alphafold.ebi.ac.uk/download) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

Please cite Jumper et al., *Highly accurate protein structure prediction with AlphaFold*, Nature (2021), and Fleming et al., *AlphaFold Protein Structure Database and 3D-Beacons: New Data and Capabilities*, Journal of Molecular Biology (2025). [AlphaFold methods paper](https://doi.org/10.1038/s41586-021-03819-2) · [Database paper](https://doi.org/10.1016/j.jmb.2025.168967)

## Normal boiling temperatures

The property model uses the ten normal boiling temperatures at one atmosphere reported by the U.S. Coast Guard in section 9.3 of the June 1999 *Chemical Hazards Response Information System (CHRIS), Hazardous Chemical Data*. NOAA CAMEO Chemicals hosts the Coast Guard sheets. Helix Atlas transcribes one temperature per compound in kelvins. The underlying federal work is in the public domain in the United States. [Handbook record](https://hero.epa.gov/reference/5208492/) · [Federal documentation](https://www.govinfo.gov/content/pkg/GOVPUB-EP-PURL-gpo245982/pdf/GOVPUB-EP-PURL-gpo245982.pdf#page=23) · [17 U.S.C. § 105](https://www.copyright.gov/title17/92chap1.html#105)

The source sheets, in order of increasing carbon count, cover methanol, ethanol, 1-propanol, 1-butanol, 1-pentanol, 1-hexanol, 1-heptanol, 1-octanol, 1-nonanol and 1-decanol. [MAL](https://cameochemicals.noaa.gov/chris/MAL.pdf) · [EAL](https://cameochemicals.noaa.gov/chris/EAL.pdf) · [PAL](https://cameochemicals.noaa.gov/chris/PAL.pdf) · [BAN](https://cameochemicals.noaa.gov/chris/BAN.pdf) · [AAN](https://cameochemicals.noaa.gov/chris/AAN.pdf) · [HXN](https://cameochemicals.noaa.gov/chris/HXN.pdf) · [HTN](https://cameochemicals.noaa.gov/chris/HTN.pdf) · [OTA](https://cameochemicals.noaa.gov/chris/OTA.pdf) · [NNN](https://cameochemicals.noaa.gov/chris/NNN.pdf) · [DAN](https://cameochemicals.noaa.gov/chris/DAN.pdf)

## Fonts


Inter is copyright 2020 The Inter Project Authors. Instrument Serif is copyright 2022 The Instrument Serif Project Authors. Both typefaces are distributed under the SIL Open Font License, Version 1.1. The two font files in `src/fonts/` are embedded as WOFF2 data in the standalone HTML. The full corresponding copyright and license notices accompany them in `src/fonts/inter-license.txt` and `src/fonts/instrument-serif-license.txt` and in the HTML's font stylesheet. [Inter](https://github.com/rsms/inter) · [Instrument Serif](https://github.com/Instrument/instrument-serif) · [SIL Open Font License](https://openfontlicense.org/open-font-license-official-text/)

## Build and reproduction tools

The build uses esbuild 0.25.12, copyright (c) 2020 Evan Wallace, under the MIT License. The text is included in `licenses/esbuild-MIT.txt`. The optional neural-network refit script imports NumPy from the runner's Python environment. NumPy is distributed separately under its own license. [esbuild license at v0.25.12](https://github.com/evanw/esbuild/blob/v0.25.12/LICENSE.md) · [NumPy licensing](https://numpy.org/doc/stable/license.html)
