"""Write cases (landmarks, expected features, expected probs) from the Python side for the JS test."""
import json, sys
import numpy as np
from features import frame_features

model = json.load(open(sys.argv[1]))
d = np.load(sys.argv[2])
cases = []
for i in range(0, len(d["labels"]), max(1, len(d["labels"]) // 12)):
    raw = [d["hands"][i][j] for j in range(int(d["n_hands"][i]))]
    sides = [str(d["handed"][i][j]) for j in range(len(raw))]
    f = frame_features(raw, sides)
    x = (f - np.array(model["mean"])) / np.array(model["scale"])
    for li, L in enumerate(model["layers"]):
        x = np.array(L["W"]) @ x + np.array(L["b"])
        if li < len(model["layers"]) - 1:
            x = np.maximum(0, x)
    e = np.exp(x - x.max()); p = e / e.sum()
    cases.append({"hands": [[{"x": float(a), "y": float(b), "z": float(c)} for a, b, c in h] for h in raw],
                  "sides": sides, "features": f.tolist(), "probs": p.tolist()})
json.dump({"cases": cases}, open(sys.argv[3], "w"))
print(len(cases), "cases")