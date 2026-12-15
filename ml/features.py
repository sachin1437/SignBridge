"""Landmark to feature-vector spec. client/src/ai/features.js must match this file exactly."""
import numpy as np

N_LM = 21
HAND_DIM = N_LM * 3
FEATURE_DIM = 2 * HAND_DIM


def hand_vector(lm):
    """One hand, shape (21, 3) in image-normalised coords.

    Wrist-relative, then divided by the 3D wrist to middle-finger-base (landmark 9) distance.
    This is the study's scaling: in its features.csv that distance is exactly 1.0.
    """
    lm = np.asarray(lm, dtype=np.float64)
    rel = lm - lm[0]
    scale = np.linalg.norm(rel[9])
    if scale < 1e-6:
        return None
    return (rel / scale).ravel()


SLOT_OF_SIDE = {"Right": 0, "Left": 1}


def assign_slots(hands, sides=None):
    """Pick the feature slot (0 or 1) for each of at most two hands.

    The study put the hand MediaPipe labels Right in slot 0 and the hand labelled Left in slot 1, for single
    hands and for pairs. When two hands carry the same label, or a label is missing, they are ordered
    left to right by wrist x instead.
    """
    n = min(len(hands), 2)
    hs = list(hands)[:n]
    sd = (list(sides) if sides is not None else [])[:n]
    sd += [""] * (n - len(sd))
    pref = [SLOT_OF_SIDE.get(x) for x in sd]
    if n == 1:
        return [(pref[0] if pref[0] is not None else 0, hs[0])]
    if n == 2 and None not in pref and pref[0] != pref[1]:
        return [(pref[0], hs[0]), (pref[1], hs[1])]
    order = sorted(range(n), key=lambda i: hs[i][0][0])
    return [(slot, hs[i]) for slot, i in enumerate(order)]


def frame_features(hands, sides=None):
    """hands: list of (21, 3) arrays, 0 to 2 items. sides: matching MediaPipe labels ("Left" or "Right")."""
    out = np.zeros(FEATURE_DIM, dtype=np.float32)
    for slot, h in assign_slots(hands, sides):
        v = hand_vector(h)
        if v is not None:
            out[slot * HAND_DIM:(slot + 1) * HAND_DIM] = v
    return out


def augment(hands, rng, sides=None, flip_p=0.5, max_rot_deg=12.0, scale_jitter=0.08, noise=0.004):
    """Random flip, small rotation, scale and jitter on raw landmarks. Mimics different phones and signers.

    Returns (hands, sides). A mirrored hand swaps its Left/Right label.
    """
    flip = rng.random() < flip_p
    ang = np.deg2rad(rng.uniform(-max_rot_deg, max_rot_deg))
    c, s = np.cos(ang), np.sin(ang)
    sc = 1.0 + rng.uniform(-scale_jitter, scale_jitter)
    out = []
    for h in hands:
        h = np.array(h, dtype=np.float64)
        if flip:
            h[:, 0] = 1.0 - h[:, 0]
        origin = h[0, :2].copy()
        xy = h[:, :2] - origin
        xy = np.stack([xy[:, 0] * c - xy[:, 1] * s, xy[:, 0] * s + xy[:, 1] * c], axis=1) * sc
        h[:, :2] = xy + origin
        h += rng.normal(0, noise, h.shape)
        out.append(h)
    swap = {"Left": "Right", "Right": "Left"}
    new_sides = None if sides is None else [swap.get(x, x) if flip else x for x in sides]
    return out, new_sides