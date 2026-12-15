r"""Check the photo folder against signers.csv: which listed images are missing from the folder.

  python tests\check_dataset.py --data <all_images> --signers <signers.csv>
"""
import argparse
import csv
from collections import Counter
from pathlib import Path

EXT = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True)
    ap.add_argument("--signers", required=True)
    a = ap.parse_args()

    root = Path(a.data)
    rows = list(csv.DictReader(open(a.signers, newline="", encoding="utf-8-sig")))
    on_disk = {(d.name, f.name) for d in root.iterdir() if d.is_dir()
               for f in d.iterdir() if f.suffix.lower() in EXT}
    listed = {(r["class"], r["filename"]): r["signer_id"] for r in rows}

    missing = [k for k in listed if k not in on_disk]
    extra = sorted(on_disk - set(listed))
    print(f"CSV rows {len(listed)}   files in folder {len(on_disk)}   "
          f"listed but missing {len(missing)}   in folder but not listed {len(extra)}")

    tot, miss = Counter(listed.values()), Counter(listed[k] for k in missing)
    print("\nMissing by signer (missing / listed):")
    for s in sorted(tot):
        print(f"  {s}: {miss[s]:>3} / {tot[s]}")
    cls_tot, cls_miss = Counter(k[0] for k in listed), Counter(k[0] for k in missing)
    print("\nMissing by class (missing / listed):")
    for c in sorted(cls_tot):
        print(f"  {c:<12} {cls_miss[c]:>3} / {cls_tot[c]}")
    if extra:
        print("\nIn the folder but not in the CSV (first 15):")
        for k in extra[:15]:
            print("  ", k)


if __name__ == "__main__":
    main()