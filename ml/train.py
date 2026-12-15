"""Train the gesture classifier on landmarks.npz and export a JSON model for the browser.

Evaluation modes (pick one):
  --loso                      leave-one-signer-out, the same protocol as the paper. Prints per-signer
                              accuracy, mean and std over signers, and pooled accuracy.
  --holdout-signers S03,S07   one split, test on those signers only
  --test-frac 0.2             random stratified split (optimistic: the same person is in train and test)

Models (--model):
  mlp      small neural network (128, 64)
  svm      linear SVM, the paper's best model
  logreg   multinomial logistic regression (linear, gives proper probabilities)

The exported browser model is always trained on every sample, after the evaluation has run.
Use --aug 0 to match the paper (it trained on the original photos only).
"""
import argparse
import json
from pathlib import Path

import numpy as np
from scipy.optimize import minimize_scalar
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.svm import LinearSVC

from features import FEATURE_DIM, augment, frame_features


def build(hands, counts, labels, handed, rng, copies):
    """handed: (N, 2) MediaPipe Left/Right labels per hand, or None for old files without them."""
    X, y = [], []
    for idx, (h, n, lab) in enumerate(zip(hands, counts, labels)):
        raw = [h[i] for i in range(int(n))]
        sides = None if handed is None else [str(handed[idx][i]) for i in range(int(n))]
        X.append(frame_features(raw, sides)); y.append(lab)
        for _ in range(copies):
            ah, asides = augment(raw, rng, sides)
            X.append(frame_features(ah, asides)); y.append(lab)
    return np.array(X, dtype=np.float32), np.array(y)


def make_model(kind, seed):
    if kind == "mlp":
        return MLPClassifier(hidden_layer_sizes=(128, 64), alpha=1e-3, early_stopping=True,
                             n_iter_no_change=15, max_iter=400, random_state=seed)
    if kind == "svm":
        return LinearSVC(C=1.0, max_iter=20000, random_state=seed)
    if kind == "logreg":
        return LogisticRegression(C=1.0, max_iter=3000)
    raise SystemExit(f"Unknown model {kind}")


def scores(clf, kind, X):
    """Higher is better, one column per class the model was trained on."""
    return clf.decision_function(X) if kind == "svm" else clf.predict_proba(X)


def fit_eval(kind, seed, Xtr, ytr, Xte):
    scaler = StandardScaler().fit(Xtr)
    clf = make_model(kind, seed)
    clf.fit(scaler.transform(Xtr), ytr)
    sc = scores(clf, kind, scaler.transform(Xte))
    return clf, scaler, clf.classes_[sc.argmax(1)]


def fit_temperature(dec, y_idx):
    """Scale for linear-SVM scores so softmax(T * score) is a reasonable probability."""
    def nll(t):
        z = dec * t
        z = z - z.max(1, keepdims=True)
        logp = z - np.log(np.exp(z).sum(1, keepdims=True))
        return -logp[np.arange(len(y_idx)), y_idx].mean()
    return float(minimize_scalar(nll, bounds=(0.1, 100), method="bounded").x)


def export(path, clf, scaler, classes, kind, Xtr_scaled, ytr):
    n_cls, dim = len(classes), FEATURE_DIM
    if kind == "mlp":
        layers = [{"W": w.T.astype(float).tolist(), "b": b.astype(float).tolist()}
                  for w, b in zip(clf.coefs_, clf.intercepts_)]
    else:
        # One linear layer, softmax applied in the browser. Fill rows by class id so every class has a row.
        W = np.full((n_cls, dim), 0.0)
        b = np.full(n_cls, -50.0)  # a class never seen in training can never win
        coef, icpt = clf.coef_, clf.intercept_
        if len(clf.classes_) == 2:  # binary case, not expected here
            coef, icpt = np.vstack([-coef, coef]), np.array([-icpt[0], icpt[0]])
        for row, c in enumerate(clf.classes_):
            W[c], b[c] = coef[row], icpt[row]
        if kind == "svm":
            dec = clf.decision_function(Xtr_scaled)
            t = fit_temperature(dec, np.searchsorted(clf.classes_, ytr))
            print(f"SVM score temperature: {t:.2f}")
            W, b = W * t, np.where(b == -50.0, -50.0, b * t)
        layers = [{"W": W.tolist(), "b": b.tolist()}]
    model = {"version": 1, "kind": kind, "featureDim": dim, "labels": list(classes),
             "mean": scaler.mean_.tolist(), "scale": scaler.scale_.tolist(), "layers": layers}
    Path(path).write_text(json.dumps(model, separators=(",", ":")))


def run_loso(a, hands, counts, labels, handed, signers, rng):
    ids = sorted(set(signers))
    accs, ns, correct = {}, {}, 0
    for s in ids:
        te = signers == s
        Xtr, ytr = build(hands[~te], counts[~te], labels[~te], None if handed is None else handed[~te], rng, a.aug)
        Xte, yte = build(hands[te], counts[te], labels[te], None if handed is None else handed[te], rng, 0)
        _, _, pred = fit_eval(a.model, a.seed, Xtr, ytr, Xte)
        k = int((pred == yte).sum())
        accs[s], ns[s] = 100.0 * k / len(yte), len(yte)
        correct += k
        print(f"  held out {s}: {len(yte):>4} images  accuracy {accs[s]:6.2f}")
    v = np.array(list(accs.values()))
    total = sum(ns.values())
    print(f"\nLOSO {a.model}: mean over signers {v.mean():.2f}  std {v.std():.2f}  "
          f"min {v.min():.2f}  max {v.max():.2f}  pooled {100.0 * correct / total:.2f}  (n={total})")
    return {"per_signer": accs, "mean": float(v.mean()), "std": float(v.std()), "pooled": 100.0 * correct / total}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default="landmarks.npz")
    ap.add_argument("--out", default="../client/public/models/isl-model.json")
    ap.add_argument("--model", choices=["mlp", "svm", "logreg"], default="mlp")
    ap.add_argument("--loso", action="store_true")
    ap.add_argument("--no-export", action="store_true", help="evaluate only, do not write the browser model")
    ap.add_argument("--holdout-signers", default="")
    ap.add_argument("--test-frac", type=float, default=0.2)
    ap.add_argument("--aug", type=int, default=8, help="augmented copies per training sample")
    ap.add_argument("--seed", type=int, default=7)
    a = ap.parse_args()

    d = np.load(a.data, allow_pickle=False)
    hands, counts, labels, signers, classes = d["hands"], d["n_hands"], d["labels"], d["signers"], list(d["classes"])
    handed = d["handed"] if "handed" in d.files else None
    if handed is None:
        print("Note: landmarks.npz has no Left/Right labels (old extract.py). Hands are ordered by wrist x.")
    rng = np.random.default_rng(a.seed)
    metrics = {"model": a.model, "aug": a.aug, "classes": classes}

    if a.loso:
        print(f"Leave-one-signer-out, model {a.model}, aug {a.aug}")
        metrics["loso"] = run_loso(a, hands, counts, labels, handed, signers, rng)
    else:
        idx = np.arange(len(labels))
        if a.holdout_signers:
            hold = {s.strip().upper() for s in a.holdout_signers.split(",")}
            te = np.array([s in hold for s in signers])
            tr_idx, te_idx = idx[~te], idx[te]
            if len(te_idx) == 0:
                raise SystemExit("No samples belong to the held-out signers")
            print(f"Signer-independent split. Test signers: {sorted(hold)}")
        else:
            tr_idx, te_idx = train_test_split(idx, test_size=a.test_frac, stratify=labels, random_state=a.seed)
            print("Random split (not signer-independent)")
        hd = lambda ix: None if handed is None else handed[ix]
        Xtr, ytr = build(hands[tr_idx], counts[tr_idx], labels[tr_idx], hd(tr_idx), rng, a.aug)
        Xte, yte = build(hands[te_idx], counts[te_idx], labels[te_idx], hd(te_idx), rng, 0)
        _, _, pred = fit_eval(a.model, a.seed, Xtr, ytr, Xte)
        acc, f1 = accuracy_score(yte, pred), f1_score(yte, pred, average="macro")
        print(f"\nTrain {len(Xtr)} (with aug)  Test {len(Xte)}  accuracy {acc:.3f}  macro-F1 {f1:.3f}")
        present = sorted(set(yte) | set(pred))
        print(classification_report(yte, pred, labels=present,
                                    target_names=[classes[i] for i in present], zero_division=0))
        cm = confusion_matrix(yte, pred, labels=present)
        pairs = [(cm[i, j], classes[present[i]], classes[present[j]])
                 for i in range(len(present)) for j in range(len(present)) if i != j and cm[i, j] > 0]
        print("Most confused (count, true, predicted):")
        for c, t, p in sorted(pairs, reverse=True)[:8]:
            print(f"  {c:>3}  {t} -> {p}")
        metrics.update({"accuracy": acc, "macro_f1": f1, "holdout_signers": a.holdout_signers or None})

    if not a.no_export:
        Xall, yall = build(hands, counts, labels, handed, rng, a.aug)
        scaler = StandardScaler().fit(Xall)
        clf = make_model(a.model, a.seed)
        Xs = scaler.transform(Xall)
        clf.fit(Xs, yall)
        Path(a.out).parent.mkdir(parents=True, exist_ok=True)
        export(a.out, clf, scaler, classes, a.model, Xs, yall)
        Path(a.out).with_suffix(".metrics.json").write_text(json.dumps(metrics, indent=2))
        print(f"\nExported {a.model} model (trained on all {len(Xall)} samples) to {a.out}")


if __name__ == "__main__":
    main()