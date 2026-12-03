# Same-dataset label audit and revision

## Applied changes

- Applied the 50 suggestions from label_audit_candidates.csv to a derived copy: data/final_dataset_revised.csv.
- Preserved all 1,018 rows and all non-label fields, except one split adjustment to group an exact duplicate.
- Left data/final_dataset.csv unchanged.
- Wrote annotation/label_changes_applied.csv as the row-by-row change log.
- The labels are AI-assisted suggestions based on guideline v2, not independent human adjudication. Teammates should review them before treating the derived copy as research ground truth.

## Split and duplicate handling

- Moved R005 from test to train to keep its exact normalized duplicate R409 in the same split. Revised split counts are 669 train, 118 validation, and 231 test.
- R175 and R461 are also exact duplicates, and both remain in train.
- The original test split was examined during prior model iterations. Do not describe its new score as an untouched final holdout. Use grouped/nested cross-validation for any new performance claim.

## Why the labels were reviewed

Guideline v2 limits App_Experience to technical/usability issues and directs general app/company opinions to Overall. The prior labels often used App_Experience for generic app praise/complaint or unrelated delivery, product, price, payment, offer, or refund issues. The revision routes those cases to the aspect supported by the text and removes unsupported App_Experience labels.

The original label candidates and rationales remain in annotation/label_audit_candidates.csv. Every one is marked for human adjudication.

## Training

Notebook 06_final_experiments.ipynb now loads data/final_dataset_revised.csv and writes runs to a new Drive folder, hinglish_absa_runs_revised_v1, so results from the old labels are not silently reused. Colab must upload the revised CSV under the filename final_dataset_revised.csv.

The earlier per-aspect sampling experiment scored lower than the old global method, so the current production checkpoint should stay in place until the revised-label run is complete and reviewed.
