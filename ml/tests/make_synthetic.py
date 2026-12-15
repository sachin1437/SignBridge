"""Fake landmarks for 5 classes x 3 signers, only to test the pipeline end to end (no real hands)."""
import sys
import numpy as np

rng = np.random.default_rng(0)
K, SIGNERS, PER = 5, ["S01", "S02", "S03"], 40
protos = rng.normal(0, 1, (K, 2, 21, 3))
hands, counts, labels, signers, handed = [], [], [], [], []
for k in range(K):
    for s in SIGNERS:
        bias = rng.normal(0, 0.15, (2, 21, 3))
        for _ in range(PER):
            h = 0.5 + 0.12 * (protos[k] + bias) + rng.normal(0, 0.01, (2, 21, 3))
            h[:, 0, :] = [0.5, 0.6, 0]
            hands.append(h.astype(np.float32)); counts.append(2 if k % 2 else 1)
            labels.append(k); signers.append(s)
            a = ['Left', 'Right'][rng.integers(2)]
            handed.append([a, 'Right' if a == 'Left' else 'Left'] if k % 2 else [a, ''])
np.savez_compressed(sys.argv[1], hands=np.array(hands), n_hands=np.array(counts), labels=np.array(labels),
                    signers=np.array(signers), handed=np.array(handed), classes=np.array([f"Gesture_{i}" for i in range(K)]))