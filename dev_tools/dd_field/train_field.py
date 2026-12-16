"""Train DD Global 7 locally on cropped BGR tiles. No network calls."""
import json
from pathlib import Path

import numpy as np
import onnx
import torch
from torch import nn

ROOT = Path(__file__).resolve().parent


def load(part):
    with np.load(ROOT / (part + ".npz"), allow_pickle=False) as data:
        images = torch.tensor(data["tiles"]).permute(0, 3, 1, 2).float() / 255
        return images, torch.tensor(data["targets"], dtype=torch.long), data["names"].tolist()


def train():
    torch.set_num_threads(3)
    torch.manual_seed(71)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(torch.cuda.get_device_name() if device == "cuda" else "CPU", flush=True)
    x, y, names = load("train-extra" if (ROOT/"train-extra.npz").exists() else "train")
    x, y = x.to(device), y.to(device)
    net = nn.Sequential(
        nn.Conv2d(3, 16, 5, 2, 2), nn.BatchNorm2d(16), nn.ReLU(), nn.MaxPool2d(2),
        nn.Conv2d(16, 32, 3, 1, 1), nn.BatchNorm2d(32), nn.ReLU(), nn.MaxPool2d(2),
        nn.Conv2d(32, 48, 3, 1, 1), nn.BatchNorm2d(48), nn.ReLU(), nn.MaxPool2d(2),
        nn.Flatten(), nn.Dropout(.25), nn.Linear(576, len(names))
    ).to(device)
    opt = torch.optim.AdamW(net.parameters(), lr=.003)
    for epoch in range(28):
        if epoch == 20:
            opt.param_groups[0]["lr"] = .0007
        for ix in torch.randperm(len(x), device=device).split(96):
            batch = x[ix].roll(torch.randint(-4, 5, (2,)).tolist(), (2, 3))
            background = (torch.rand(len(ix), 3, 1, 1, device=device)-.5)*.20
            jitter = .8 + torch.rand(len(ix), 1, 1, 1, device=device) * .4
            batch = (background + batch * jitter + torch.randn_like(batch) * .015).clamp(0, 1)
            opt.zero_grad()
            loss = nn.functional.cross_entropy(net(batch), y[ix])
            loss.backward()
            opt.step()
        print(f"Epoch {epoch+1}/28 · loss {loss.item():.4f}", flush=True)
    net.eval().cpu()
    test, target, test_names = load("validation")
    assert test_names == names
    with torch.no_grad():
        score, label = torch.cat([net(b) for b in test.split(96)]).softmax(1).max(1)
        kept = (score >= .97) & (label > 0)
        print("Matched, emitted, labeled, total", int((kept & (label == target)).sum()),
              int(kept.sum()), int((target > 0).sum()), len(target))
    path = ROOT / "dd_field.onnx"
    torch.onnx.export(net, test[:1], str(path), input_names=["tiles"], output_names=["logits"],
                      dynamic_axes={"tiles": {0: "count"}, "logits": {0: "count"}}, opset_version=15)
    model = onnx.load(str(path))
    model.metadata_props.add(key="names", value=json.dumps(names))
    onnx.checker.check_model(model)
    onnx.save(model, str(path))


if __name__ == "__main__":
    train()
