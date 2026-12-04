import os


def select_device(requested=None):
    import torch
    name = requested or os.getenv("HIRIFY_ML_DEVICE", "cpu")
    if name not in {"cpu", "mps"}:
        raise ValueError("Device must be cpu or mps")
    if name == "mps" and not torch.backends.mps.is_available():
        raise RuntimeError("MPS requested but unavailable; choose cpu explicitly")
    return torch.device(name)
