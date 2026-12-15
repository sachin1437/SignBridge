"""Turn a folder of gesture images into hand landmarks.

Layout:  dataset/<class_name>/<file>.jpg
Signer ids come from a CSV (columns: filename,class,signer_id) passed with --signers. File names repeat
across class folders (img1.jpg), so the lookup key is (class, filename). Without --signers, the id is read
from a file name prefix like S01_xxx.jpg, otherwise 'unknown'.
Writes landmarks.npz with: hands (N,2,21,3), n_hands (N,), labels (N,), signers (N,), classes, files (N,).
"""
import argparse
import csv
import re
from pathlib import Path

import cv2
import numpy as np
import mediapipe as mp
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import vision

EXT = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True, help="dataset folder, one sub-folder per class")
    ap.add_argument("--model", default="hand_landmarker.task")
    ap.add_argument("--out", default="landmarks.npz")
    ap.add_argument("--min-conf", type=float, default=0.3)
    ap.add_argument("--signers", help="CSV with columns filename,class,signer_id")
    a = ap.parse_args()

    lookup = {}
    if a.signers:
        with open(a.signers, newline="", encoding="utf-8-sig") as fh:
            for row in csv.DictReader(fh):
                lookup[(row["class"], row["filename"])] = row["signer_id"].strip().upper()
        print(f"Loaded {len(lookup)} signer rows from {a.signers}")
    used = set()

    root = Path(a.data)
    classes = sorted(p.name for p in root.iterdir() if p.is_dir())
    if not classes:
        raise SystemExit(f"No class folders found in {root}")

    opts = vision.HandLandmarkerOptions(
        base_options=mp_python.BaseOptions(model_asset_path=a.model),
        running_mode=vision.RunningMode.IMAGE,
        num_hands=2,
        min_hand_detection_confidence=a.min_conf,
    )
    det = vision.HandLandmarker.create_from_options(opts)

    hands, counts, labels, signers, files_kept, handed, skipped = [], [], [], [], [], [], {}
    for ci, cname in enumerate(classes):
        files = sorted(f for f in (root / cname).iterdir() if f.suffix.lower() in EXT)
        miss = 0
        for f in files:
            img = cv2.imread(str(f))  # applies the phone's EXIF rotation
            if img is None:
                miss += 1
                continue
            rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
            res = det.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb))
            if not res.hand_landmarks:
                miss += 1
                continue
            buf = np.zeros((2, 21, 3), dtype=np.float32)
            n = min(2, len(res.hand_landmarks))
            side = ["", ""]
            for i in range(n):
                buf[i] = [[p.x, p.y, p.z] for p in res.hand_landmarks[i]]
                if i < len(res.handedness) and res.handedness[i]:
                    side[i] = res.handedness[i][0].category_name
            if a.signers:
                sid = lookup.get((cname, f.name), "unknown")
                used.add((cname, f.name))
            else:
                m = re.match(r"^(S\d+)_", f.name, re.I)
                sid = m.group(1).upper() if m else "unknown"
            hands.append(buf)
            counts.append(n)
            labels.append(ci)
            signers.append(sid)
            files_kept.append(f"{cname}/{f.name}")
            handed.append(side)
        skipped[cname] = (miss, len(files))
        print(f"{cname:<20} kept {len(files) - miss:>5} / {len(files):<5} no hand: {miss}")

    np.savez_compressed(
        a.out,
        hands=np.array(hands), n_hands=np.array(counts), labels=np.array(labels),
        signers=np.array(signers), classes=np.array(classes), files=np.array(files_kept), handed=np.array(handed),
    )
    print(f"Saved {len(hands)} samples to {a.out}")
    if a.signers:
        unknown = sum(1 for x in signers if x == "unknown")
        print(f"Samples with no signer row: {unknown}")
        unused = sorted(set(lookup) - used)
        print(f"CSV rows with no kept image (missing file or no hand found): {len(unused)}")
        for k in unused[:20]:
            print("   ", k)


if __name__ == "__main__":
    main()