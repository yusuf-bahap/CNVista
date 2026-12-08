# CNVista manual · version 0.4.0

CNVista compares CNV calls from any number of callers and shows the coverage evidence behind each
event, in one HTML file that runs entirely in the browser. The [README](../README.md) is the short
introduction.

> [!WARNING]
> **For research use only.** A review tool for trained users, not a medical device. Confirm every finding with an orthogonal
> method (MLPA, qPCR, microarray) before reporting.

[Loading files](#loading-files) · [Call sets](#call-sets) · [Coverage tracks](#coverage-tracks) · [Variants (BAF)](#variants-baf) ·
[Cohort, genes and ClinGen](#cohort-genes-and-clingen) · [Batch occurrence](#batch-occurrence) · [How events are built](#how-events-are-built) ·
[Views](#views) · [Parental evidence](#parental-evidence) · [Privacy](#privacy) ·
[Troubleshooting](#troubleshooting)

## Loading files

Drop files or a whole folder on the dashed area, or click it to choose files (**choose a folder** for a
folder). Folders are read recursively. Alignment and index files (`.bam`, `.cram`, `.bai`, `.crai`),
hidden files and files larger than 400 MB are ignored. Gzip-compressed text (`.gz`) is decompressed
in the browser.

Each file is placed in one of seven groups. Drop a file onto a group to force it there, or use the
group menu on the file's row. **Clear** removes all files. **Build** switches the ideogram between
GRCh38 and GRCh37.

A file is grouped by these rules, in this order:

| Rule | Group |
|---|---|
| VCF (`#CHROM` header or `.vcf` name) whose records are mostly SNVs/indels | Variants (BAF) |
| Any other VCF (`<DEL>`/`<DUP>`/`<CNV>` alleles, `SVTYPE` or `CN`) | Call set |
| Name ends with `.seg`, or the header starts with `ID<tab>chrom` | Cohort |
| Name contains `clusters`, `kumeler`, `ts_genes` or `clingen_ts` | Not used |
| Name contains `bedgraph` or ends with `.bg`, or a `track type=bedGraph` line | Coverage track |
| Name ends with `.cnr`, or a `log2_copy_ratio` column | Coverage track |
| A `median_svdzrpkm`, `reads_ratio`, `bf`, `copy_number` or `acmg` column | Call set |
| Name ends with `.cns` or `.xcnv`, or `interval` and `cnv` columns | Call set |
| A chromosome column with a `type`, `svtype`, `cnv`, `cnv_type`, `call`, `state`, `cn` or `event` column | Call set |
| Name contains `hi_genes`, `clingen`, `_hi` or `dosage`, or a 5th column of 0–3/30/40 | ClinGen dosage |
| Headerless BED with DEL/DUP in columns 4–8 | Call set |
| A call set file with `batch` in its name | Batch occurrence |
| Name contains `gene`, `refseq`, `gencode` or `ensembl` | Gene annotation |

## Call sets

**Caller name.** Taken from the file header (`##source=DRAGEN`, GATK gCNV command lines), from
characteristic columns (`median_svdzrpkm` → CoNIFER, `reads_ratio` → ExomeDepth, `Q_SOME` → XHMM) or
from the file name (dragen, exomedepth, conifer, gcnv/gatk, cnvkit, xhmm, canoes, clamms, canvas,
manta). Otherwise the file name is used. Edit the name in the box on the file's row; files with the
same name form one call set. Known callers keep a fixed colour.

**Sample.** If a file holds several samples (a `sample`, `sample_id`, `sampleid` or `sample_name`
column, or several VCF sample columns), a menu selects the one to show. A sample whose ID contains
patient, proband, hasta or index is selected first.

**Columns.** Names are matched without regard to case.

| Field | Accepted column names |
|---|---|
| Chromosome | chromosome, chrom, chr, contig, chr_name, seqnames |
| Start / end | start, begin, start.p, start_pos, chromstart, pos / end, stop, end.p, end_pos, chromend |
| Interval (instead of chrom/start/end) | interval, region, locus, coordinates (`chr1:100-200`) |
| Type | type, svtype, cnv, cnv_type, call, state, event, sv_type, variant_type (DEL/LOSS/deletion, DUP/GAIN/AMP/duplication) |
| Copy number | copy_number, cn, mlcn, copynumber |
| Evidence | bf, reads_ratio / ratio, log2 / log2_copy_ratio / mean_log2, median_svdzrpkm, q_some / qs / quality / qual / score |
| Targets | n_targets, num.mark, num_targ, num_targets, probes, nexons, n_exons |
| Cohort | cohort_z / kohort_z, cohort_specific / kohort_ozgun (yes/true/1/evet) |
| Other | genes / gene / gene_symbol, acmg / acmg_class / classification, filter, sample |

Without a type column, the type comes from copy number (below or above 2 on autosomes) or, for
CNVkit segments without CN, from log2 (≤ −0.25 deletion, > 0.2 duplication). Neutral segments are
skipped. In VCF files the type comes from the genotype's ALT allele (so `<DEL>,<DUP>` multi-allelic
records work), from a single ALT, from SVTYPE or from FORMAT CN; reference genotypes are skipped.

**PASS calls only** (on by default) hides calls whose FILTER is not PASS or `.`.

## Coverage tracks

One value per target: bedGraph (`chrom start end value`), CNVkit `.cnr` (the `log2` column) or GATK
denoised copy ratios (`LOG2_COPY_RATIO`).

**Role** comes from the file name: mother/maternal/anne/mom, father/paternal/baba/dad,
sibling/brother/sister/kardes, control/kontrol/ctrl (with a number: `control2`); anything else is the
proband. **Value type** is z-score when the name or header mentions conifer, zrpkm, svd or zscore,
otherwise log2 ratio. Both can be changed on the file's row.

Panels are drawn grouped by value type (all log2 panels, then all z-score panels), each as proband,
mother, father, sibling and controls. Plots show the role, never the file name.

## Variants (BAF)

A small-variant VCF (`.vcf` or `.vcf.gz`, single-sample or a joint trio VCF) adds B-allele frequency
panels to the region view, as in reconCNV. Only biallelic SNVs with a read depth of at least 10 are used.
The B-allele frequency is read from FORMAT `AD` (alt / total), or from `RO`/`AO` (freebayes), or from
FORMAT `AF`/`VAF`; a sites-only VCF uses INFO `AF` and `DP`.

Each sample in the file has a menu: Proband, Mother, Father, Sibling, Control or Not shown. A sample is
assigned from its name (mother, father, anne, baba …) or because it matches the sample of a call file;
in a multi-sample VCF the first sample is otherwise the proband and the others are not shown until a
role is chosen.

How to read the panel: with two copies, heterozygous SNVs sit around 0.5. With three copies they move to
about 0.33 and 0.67 (dashed lines). In a deletion only one allele is left, so heterozygous SNVs disappear
and BAF is 0 or 1 only (loss of heterozygosity). The event details list, for each BAF sample, how many
SNVs in the event are heterozygous (BAF 0.1–0.9). With **targets equally spaced**, only variants within
150 bp of a target are drawn; switch to genomic coordinates to see off-target variants.

## Cohort, genes and ClinGen

**Cohort SEG**: one row per sample segment (`ID chrom loc.start loc.end num.mark seg.mean`); with
per-target segments the heat map aligns with the coverage tracks. Sample IDs are shown as
*Sample n* unless **show cohort sample IDs** is ticked. The proband row (the sample selected in the
call sets, or an ID containing patient/proband/hasta/index) is labelled *Proband* and outlined.

**Gene BED** (`chrom start end gene`): gene track, gene names of each event and search by symbol.
MIR, LOC, LINC and SNOR loci are hidden.

**ClinGen dosage BED** (`chrom start end gene score`): genes with haploinsufficiency score 3 are
highlighted in the gene track and listed for each event.

## Batch occurrence

For each event, CNVista counts how many **other** samples of the same sequencing batch carry the same event. Events
seen in many samples are usually polymorphic CNVs or recurrent artefacts of the kit or pipeline; a rare event stands
out.

**Files.** Multi-sample call tables of the run, one per caller: ExomeDepth `cnv_calls.tsv` and CoNIFER
`conifer_calls.tsv` (`sample_id`, `chromosome`, `start`, `end`, `type` = deletion/duplication), multi-sample VCF
(DRAGEN and others), or any table that the call set reader accepts and that has a `sample`, `sample_id`, `sampleid`
or `sample_name` column. Files with `batch` in the name (`8_batch_exomedepth.tsv`) are placed in the group
automatically; any call file can be moved there with its menu. The caller name comes from the file name or content as
for call sets and can be edited; files with the same caller name are pooled. Batch files are used only for the count:
they are not events and do not enter the Venn diagram or the caller combinations.

**Matching.** A batch call counts for an event when it has the same type (DEL or DUP) and overlaps the event by at
least 50 % of the length of both (reciprocal overlap). The menu offers 30, 70 and 90 % and *any overlap*. A sample
is counted once, however many of its calls match.

**Proband and the same person.** The proband is not counted. It is the sample of the patient's own call file (in a
multi-sample call file, the selected sample). If the call files have no sample column, a batch sample ID that appears
in a file or folder name (for example a patient folder named after the sample) is taken. Other runs of the same person
are not counted either: by default, samples whose ID has the same part before the first `_` (`KD114_dataset_36_37`
and `KD114_dataset_55_58`). The menu switches this rule to the part before the first `-`, or to identical IDs only.

**Denominator.** N is the number of distinct sample IDs in the batch file (the sample columns of a VCF), minus the
proband and the other runs of the same person: 93 samples give N = 92. A table lists only samples with at least one
call, so a sample without calls is not in N.

**Where it is shown.**

- *Event table*: a **Batch occurrence** column per caller, e.g. `ED 4/92 · CoN 1/92`, highest percentage first;
  sorting uses the highest percentage. Rows above the chosen percentage are faded.
- *Filter*: **Hide events seen in more than X % of the batch** (off by default; X = 5).
- *Region view*: one track per batch caller under the proband tracks. Each bar is a call of another sample (DEL and
  DUP colours), stacked without sample labels; calls that are not counted for the selected event (other type or
  overlap below the threshold) are pale. The label gives how many samples have a call in the window.
- *Event details*: count, percentage and the size range of the matching calls per caller.
- *Summary tiles*: N per batch caller. The file row shows the number of samples and calls, whether the proband was
  found and how many other runs of the same person were excluded.

**Cautions.**

- Put only samples sequenced with the **same capture kit, pipeline and genome build** in one batch. Calls from another
  kit or build do not line up and give wrong counts.
- If batch coordinates lie beyond the chromosome ends of the selected **Build**, CNVista warns that the file may be
  from another build (hg19/hg38). Set the Build to match the files (GRCh37 for hg19).
- If the proband is not found in a batch file, the status line warns and all samples are counted.
- A high batch frequency does not make an event benign, and a low one does not make it pathogenic: a recurrent
  pathogenic CNV can occur in several patients of a diagnostic batch. Use the count as a screen together with the
  coverage, population databases and the clinical picture.
- Sample IDs of batch files are kept in memory only for the matching and are never shown: not in the table, the
  region view, the tooltips, the file list or the exported SVG.

## How events are built

Calls are grouped by chromosome and type, sorted by start and merged by single-linkage overlap: a call
joins the current event when it starts at or before the event's end. Each event records the call sets
that support it, its genes, its first available copy number, cohort z-score and ACMG class. An event
is cohort-specific only when every caller that reports this flag agrees.

On opening, CNVista shows the best-supported event: most callers first, then the callers' ACMG class
(pathogenic, likely pathogenic, uncertain, benign), then a haploinsufficient gene, then cohort-specific or
not-seen-in-parents events, then the highest Bayes factor.

A status line under the file groups says how many files and calls were read, how many calls are hidden
by the PASS filter or the sample selection, and what is missing (for example coverage tracks for the
region view). Read errors are shown there instead of failing silently.

## Views

- **Summary tiles**: calls per call set, events, events with ≥ 2 callers and with all callers, events
  not seen in parents.
- **Caller combinations**: a Venn diagram for 2–3 call sets and one bar per combination for any number.
  Click a bar to filter the genome view and the table.
- **Genome view**: every event on the ideogram; taller marks are supported by ≥ 2 callers.
- **Event table**: click a column header to sort, a row to open it. Filters: combination, type,
  ≥ 2 callers, cohort-specific, PASS only, parental status, gene, and batch occurrence above X %.
- **Region view**: call bars, coverage panels, batch occurrence tracks, cohort heat map and gene track. Reference lines at
  log2 −1 (one copy) and +0.58 (three copies) or z ±1.5. The x-axis shows targets equally spaced
  (default) or genomic coordinates; the flank is 50–400 % of the event. Type `chr2:110000000-110300000`
  or a gene symbol and press **Go**. **Download SVG** saves the view as a vector figure.
- **Presentation font** and **Light / dark** are for case conferences.

## Parental evidence

When mother and/or father tracks are loaded, CNVista averages each parent's values over the event
(log2 if available, otherwise z-score) and calls the event present in that parent when the mean is
below −0.4 for deletions or above 0.3 for duplications (z-score: −1.5 / +1.5). The event is labelled
*maternal*, *paternal*, *both*, *not seen in parents* (both parents tested) or *not seen in tested
parent*. The label is a coverage-based screen: batch effects shared by a family, low coverage and
thresholds near the parent's mean can mislabel events. Confirm inheritance independently.

## Privacy

The page makes no network requests and loads no external code or fonts. Files are read with the File
API and kept in memory; closing the tab discards them. CNVista works from a local disk without a
connection. Sample IDs of batch occurrence files are never displayed.

## Troubleshooting

| Problem | Cause and fix |
|---|---|
| Dragging files does nothing | Click the drop area to choose files, or use **choose a folder**; check the status line for a message |
| A file lands in the wrong group | Use the group menu on its row, or drop it onto the right group |
| A call set shows 0 calls | Check the type/CN column and the sample selector; FILTER values other than PASS are hidden while **PASS calls only** is on |
| The region view is empty | No coverage track overlaps the region; check that tracks and calls use the same chromosome naming and build |
| Every track is labelled Proband | Rename the files (`mother.log2.bedgraph`) or set the role on each row |
| Loading a large SEG file is slow | 150-MB files take several seconds; keep only the samples or regions you need |
| A batch file says “proband not found” | Load the patient's own call file (with its sample column) or drop the whole patient folder named after the sample; otherwise all samples are counted |
| Batch calls “beyond the chromosome ends” | The batch file is from another genome build than the Build setting; set GRCh37 for hg19 files, and do not mix builds in a batch |
| Batch occurrence is 0 everywhere | Check the chromosome naming, the Build, and that the batch file has a sample column |
| `.gz` files are not read | Old browsers lack DecompressionStream; decompress the file first |
