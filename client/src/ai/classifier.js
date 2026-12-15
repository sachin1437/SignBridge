// Small MLP forward pass for the model exported by ml/train.py. No ML runtime needed.
export class IslClassifier {
  constructor(model) {
    this.labels = model.labels;
    this.mean = model.mean;
    this.scale = model.scale;
    this.layers = model.layers;
    this.featureDim = model.featureDim;
  }

  /** @param {Float32Array} features  @returns {{label: string, confidence: number, probs: number[]}} */
  predict(features) {
    let x = Array.from(features, (v, i) => (v - this.mean[i]) / this.scale[i]);
    this.layers.forEach(({ W, b }, li) => {
      const last = li === this.layers.length - 1;
      const y = new Array(W.length);
      for (let r = 0; r < W.length; r++) {
        let s = b[r];
        const row = W[r];
        for (let c = 0; c < row.length; c++) s += row[c] * x[c];
        y[r] = last ? s : Math.max(0, s);
      }
      x = y;
    });
    const m = Math.max(...x);
    const e = x.map((v) => Math.exp(v - m));
    const sum = e.reduce((a, b) => a + b, 0);
    const probs = e.map((v) => v / sum);
    let best = 0;
    for (let i = 1; i < probs.length; i++) if (probs[i] > probs[best]) best = i;
    return { label: this.labels[best], confidence: probs[best], probs };
  }
}