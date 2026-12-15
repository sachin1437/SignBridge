r"""Compare landmarks.npz (from extract.py) with the study's features.csv, image by image.

Run from the ml folder:
  python tests\compare_study.py --npz landmarks.npz --features <study>\features.csv [--failures <study>\failures.csv]

It reports which images each pipeline kept, how the hand counts line up, and then tries to explain any
mismatch: whether the study's hands are flipped or rotated relative to mine (image orientation), which of
the two feature slots a single hand goes into, and how two hands are ordered.
"""
import argparse
import csv
import sys
from collections import Counter
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from features import FEATURE_DIM, HAND_DIM, frame_features, hand_vector  # noqa: E402

# The 8 ways an image can be flipped or rotated, as maps on (x, y).
TRANSFORMS = {
    "identity": lambda x, y: (x, y),
    "mirror x": lambda x, y: (-x, y),
    "mirror y": lambda x, y: (x, -y),
    "rotate 180": lambda x, y: (-x, -y),
    "transpose": lambda x, y: (y, x),
    "rotate 90 cw": lambda x, y: (-y, x),
    "rotate 90 ccw": lambda x, y: (y, -x),
    "anti-transpose": lambda x, y: (-y, -x),
}


def apply(name, h):
    """h: (21, 3) wrist-relative hand. Returns the transformed copy."""
    x, y = TRANSFORMS[name](h[:, 0], h[:, 1])
    return np.stack([x, y, h[:, 2]], axis=1)


def hv(h):
    v = hand_vector(h)
    return None if v is None else v.reshape(21, 3)


def study_hands(x):
    """Split a 126-vector into (slot, (21,3)) for each non-empty slot."""
    out = []
    for slot in range(2):
        part = x[slot * HAND_DIM:(slot + 1) * HAND_DIM].reshape(21, 3)
        if np.abs(part).sum() > 0:
            out.append((slot, part))
    return out


def mae(a, b):
    return float(np.abs(a - b).mean())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--npz", default="landmarks.npz")
    ap.add_argument("--features", required=True)
    ap.add_argument("--failures")
    ap.add_argument("--good", type=float, default=0.15, help="mean abs error below this counts as a match")
    a = ap.parse_args()

    d = np.load(a.npz, allow_pickle=False)
    has_side = "handed" in d.files
    mine = {str(f): i for i, f in enumerate(d["files"])}
    study = {}
    with open(a.features, newline="", encoding="utf-8-sig") as fh:
        for row in csv.DictReader(fh):
            x = np.array([float(row[f"f{k}"]) for k in range(FEATURE_DIM)])
            study[f"{row['class']}/{row['filename']}"] = (int(row["n_hands"]), x)

    both = sorted(set(mine) & set(study))
    print(f"Study kept {len(study)} images, mine kept {len(mine)}, both kept {len(both)}")
    print(f"Only the study found a hand: {len(set(study) - set(mine))}   "
          f"only my run found one: {len(set(mine) - set(study))}")

    cross = Counter((int(d["n_hands"][mine[k]]), study[k][0]) for k in both)
    print("\nNumber of hands, (mine, study): count")
    for key in sorted(cross):
        print(f"  {key}: {cross[key]}")

    # ---- single hand in both: find a global flip/rotation and the slot rule ----
    errs = {t: [] for t in TRANSFORMS}
    best_t, slot_hist, side_vs_slot = Counter(), Counter(), Counter()
    for k in both:
        i = mine[k]
        n_s, xs = study[k]
        if n_s != 1 or int(d["n_hands"][i]) != 1:
            continue
        sh = study_hands(xs)
        m = hv(d["hands"][i][0])
        if len(sh) != 1 or m is None:
            continue
        slot, s = sh[0]
        slot_hist[slot] += 1
        e = {t: mae(apply(t, m), s) for t in TRANSFORMS}
        for t in TRANSFORMS:
            errs[t].append(e[t])
        best_t[min(e, key=e.get)] += 1
        if has_side:
            side_vs_slot[(str(d["handed"][i][0]), slot)] += 1
    n1 = sum(slot_hist.values())
    print(f"\nSingle-hand images in both runs: {n1}")
    if n1:
        print("Mean abs error per hand transform (median over images, and how many images it wins):")
        for t in TRANSFORMS:
            print(f"  {t:<15} median {np.median(errs[t]):7.4f}   best for {best_t[t]:>4}")
        print(f"Slot the study puts a single hand in: {dict(slot_hist)}")
        if has_side:
            print("MediaPipe label in my run vs slot in the study (label, slot): count")
            for key in sorted(side_vs_slot):
                print(f"  {key}: {side_vs_slot[key]}")
        global_t = min(TRANSFORMS, key=lambda t: np.median(errs[t]))
        good = sum(1 for e in errs[global_t] if e < a.good)
        print(f"Best overall transform: {global_t}. {good} of {n1} images match within {a.good}.")
    else:
        global_t = "identity"

    # ---- two hands in both: how are the slots assigned? ----
    rules = Counter()
    pairs = 0
    for k in both:
        i = mine[k]
        n_s, xs = study[k]
        if n_s != 2 or int(d["n_hands"][i]) != 2:
            continue
        hs = [hv(d["hands"][i][j]) for j in range(2)]
        if any(h is None for h in hs):
            continue
        sh = dict(study_hands(xs))
        if set(sh) != {0, 1}:
            continue
        pairs += 1
        err = {}
        for perm in ((0, 1), (1, 0)):
            err[perm] = mae(apply(global_t, hs[perm[0]]), sh[0]) + mae(apply(global_t, hs[perm[1]]), sh[1])
        perm = min(err, key=err.get)
        if err[perm] / 2 > a.good:
            rules["no clear match"] += 1
            continue
        raw_x = [float(d["hands"][i][j][0][0]) for j in range(2)]
        rules["slot 0 = hand found first"] += int(perm == (0, 1))
        rules["slot 0 = hand found second"] += int(perm == (1, 0))
        rules["slot 0 = smaller wrist x (my image)"] += int(raw_x[perm[0]] < raw_x[perm[1]])
        rules["slot 0 = larger wrist x (my image)"] += int(raw_x[perm[0]] > raw_x[perm[1]])
        if has_side:
            lab = [str(d["handed"][i][j]) for j in range(2)]
            if lab[0] != lab[1]:
                rules["slot 0 = label Left"] += int(lab[perm[0]] == "Left")
                rules["slot 0 = label Right"] += int(lab[perm[0]] == "Right")
    print(f"\nTwo-hand images in both runs: {pairs}. How the study assigns slots (images agreeing with each rule):")
    for key, v in sorted(rules.items()):
        print(f"  {key}: {v}")

    # ---- end to end: the exact feature vector training will use, against the study's row ----
    e2e, by_group = [], {}
    for k in both:
        i = mine[k]
        n_s, xs = study[k]
        n_m = int(d["n_hands"][i])
        if n_s != n_m:
            continue
        raw = [d["hands"][i][j] for j in range(n_m)]
        sides = [str(d["handed"][i][j]) for j in range(n_m)] if has_side else None
        err = mae(frame_features(raw, sides), xs)
        e2e.append(err)
        group = f"{n_m} hand" + ("s" if n_m == 2 else "")
        if n_m == 2 and has_side and len({str(d["handed"][i][j]) for j in range(2)}) == 1:
            group += ", same label"
        by_group.setdefault(group, []).append(err)
    if e2e:
        e2e = np.array(e2e)
        print(f"\nEnd to end, final feature vectors, images with the same hand count ({len(e2e)}):")
        print(f"  mean abs error: median {np.median(e2e):.4f}   90th percentile {np.percentile(e2e, 90):.4f}")
        print(f"  within 0.05: {(e2e < 0.05).sum()}   within 0.15: {(e2e < a.good).sum()}   of {len(e2e)}")
        for g, v in sorted(by_group.items()):
            v = np.array(v)
            print(f"    {g:<22} n={len(v):>4}   median {np.median(v):.4f}   within {a.good}: {(v < a.good).sum()}")

    if a.failures:
        with open(a.failures, newline="", encoding="utf-8-sig") as fh:
            fails = {f"{r['class']}/{r['filename']}" for r in csv.DictReader(fh)}
        print(f"\nStudy failure list has {len(fails)} images. My run also found no hand in "
              f"{len(fails - set(mine))} of them and found one in {len(fails & set(mine))}.")


if __name__ == "__main__":
    main()